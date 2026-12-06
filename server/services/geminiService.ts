import crypto from "node:crypto";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { AnalyzeRequest, VerifiedActionPlan } from "../../shared/types.js";
import { geminiOutputSchema, type GeminiRawOutput } from "../schemas/triageSchema.js";
import { buildSystemInstruction, GEMINI_RESPONSE_SCHEMA } from "../schemas/geminiSchema.js";
import {
  applyVerificationEngine,
  buildDeterministicFallbackOutput,
} from "../engine/verificationEngine.js";

export interface GenerativeAIClient {
  models: {
    generateContent: (params: Record<string, unknown>) => Promise<{ text?: string }>;
  };
}

const CACHE_TTL_MS = 5 * 60_000;
const REQUEST_TIMEOUT_MS = 28_000;
const MAX_CACHE_ENTRIES = 50;

let cachedWorkingModel: string | null = null;
let lastApiIssue: string | null = null;
const responseCache = new Map<string, { plan: VerifiedActionPlan; expiresAt: number }>();

/**
 * Resets in-memory model, issue, and response cache state (used in automated tests).
 */
export function resetGeminiServiceState(): void {
  cachedWorkingModel = null;
  lastApiIssue = null;
  responseCache.clear();
}

/**
 * Returns the latest non-secret upstream API status message if a fallback occurred.
 */
export function getLastGeminiIssue(): string | null {
  return lastApiIssue;
}

/**
 * Checks whether a non-placeholder GEMINI_API_KEY is available in the environment.
 */
export function isGeminiConfigured(apiKey = process.env.GEMINI_API_KEY): boolean {
  if (!apiKey) return false;
  const trimmed = apiKey.trim();
  return trimmed.length > 10 && trimmed !== "your_gemini_api_key_here";
}

function getCandidateModels(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const fastDefaults = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash"];
  const ordered = [
    ...(cachedWorkingModel ? [cachedWorkingModel] : []),
    ...(configured ? [configured] : []),
    ...fastDefaults,
  ];
  return Array.from(new Set(ordered));
}

function getThinkingConfig(model: string) {
  if (model.startsWith("gemini-2.5")) {
    return { thinkingBudget: 0 };
  }
  if (model.includes("3.8") || model.includes("3.7")) {
    return { thinkingLevel: ThinkingLevel.LOW };
  }
  return { thinkingLevel: ThinkingLevel.MINIMAL };
}

function buildRequestCacheKey(request: AnalyzeRequest): string {
  const hash = crypto.createHash("sha256");
  hash.update(request.rawText);
  hash.update("|");
  hash.update(request.location || "");
  hash.update("|");
  hash.update(request.preferredLanguage || "English");
  hash.update("|");
  hash.update([...request.vulnerabilities].sort().join(","));
  for (const att of request.attachments) {
    hash.update("|");
    hash.update(att.mimeType);
    hash.update(":");
    hash.update(att.dataBase64.slice(0, 256));
    hash.update(String(att.dataBase64.length));
  }
  return hash.digest("hex");
}

function buildUserPrompt(request: AnalyzeRequest): string {
  const lang = request.preferredLanguage?.trim() || "English";
  const vuln =
    request.vulnerabilities.length > 0 ? request.vulnerabilities.join(", ") : "None";
  const loc = request.location?.trim() || "Unspecified";

  return [
    `Language: ${lang} (keep JSON keys in English).`,
    `Location: ${loc} | Vulnerable: ${vuln}`,
    `Input:\n"""\n${request.rawText || "(See attached media)"}\n"""`,
  ].join("\n");
}

function isRetryableModelConfigError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes("404") ||
    msg.includes("not found") ||
    msg.includes("is not supported") ||
    msg.includes("deprecated") ||
    msg.includes("thinking level")
  );
}

function classifyApiError(err: unknown): string {
  const errText = err instanceof Error ? err.message : String(err || "");
  if (errText.includes("402") || errText.includes("prepayment") || errText.includes("RESOURCE_EXHAUSTED")) {
    return "Gemini API credits depleted (HTTP 402)";
  }
  if (errText.includes("401") || errText.includes("403") || errText.includes("API_KEY_INVALID")) {
    return "Gemini API key invalid or unauthorized";
  }
  if (errText.includes("429")) {
    return "Gemini API rate limit reached";
  }
  return "Gemini API temporarily unavailable";
}

/**
 * Analyzes messy multimodal input using Gemini structured JSON outputs and applies deterministic verification.
 */
export async function analyzeIntake(
  request: AnalyzeRequest,
  clientOverride?: GenerativeAIClient
): Promise<VerifiedActionPlan> {
  if (!clientOverride && !isGeminiConfigured()) {
    const fallback = buildDeterministicFallbackOutput(request);
    return applyVerificationEngine(request, fallback, "local-fallback", "deterministic-rules-v1");
  }

  const cacheKey = buildRequestCacheKey(request);
  const cached = responseCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return {
      ...cached.plan,
      analysisId: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    };
  }

  const ai: GenerativeAIClient =
    clientOverride ??
    (new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) as unknown as GenerativeAIClient);

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [{ text: buildUserPrompt(request) }];

  for (const att of request.attachments) {
    parts.push({
      inlineData: {
        mimeType: att.mimeType,
        data: att.dataBase64,
      },
    });
  }

  const models = getCandidateModels();
  let lastError: unknown;
  const targetLang = request.preferredLanguage?.trim() || "English";
  const systemInstruction = buildSystemInstruction(targetLang);

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction,
          temperature: 0.1,
          maxOutputTokens: 1024,
          thinkingConfig: getThinkingConfig(model),
          responseMimeType: "application/json",
          responseSchema: GEMINI_RESPONSE_SCHEMA,
          abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        },
      });

      const rawJson = response.text;
      if (!rawJson) {
        throw new Error(`Empty response returned by ${model}`);
      }

      const parsed: GeminiRawOutput = geminiOutputSchema.parse(JSON.parse(rawJson));
      cachedWorkingModel = model;
      lastApiIssue = null;
      const plan = applyVerificationEngine(request, parsed, "gemini-live", model);

      if (responseCache.size >= MAX_CACHE_ENTRIES) {
        const firstKey = responseCache.keys().next().value;
        if (firstKey) responseCache.delete(firstKey);
      }
      responseCache.set(cacheKey, { plan, expiresAt: Date.now() + CACHE_TTL_MS });

      return plan;
    } catch (err) {
      lastError = err;
      if (cachedWorkingModel === model) {
        cachedWorkingModel = null;
      }
      if (isRetryableModelConfigError(err)) {
        continue;
      }
      break;
    }
  }

  lastApiIssue = classifyApiError(lastError);
  console.warn("Gemini call failed, degrading safely to local verification engine:", lastError);
  const fallback = buildDeterministicFallbackOutput(request);
  return applyVerificationEngine(
    request,
    fallback,
    "local-fallback",
    "deterministic-rules-v1 (api-recovery)"
  );
}
