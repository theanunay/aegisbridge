import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  analyzeIntake,
  getLastGeminiIssue,
  resetGeminiServiceState,
  type GenerativeAIClient,
} from "../server/services/geminiService.js";
import type { AnalyzeRequest } from "../shared/types.js";

const VALID_GEMINI_JSON = JSON.stringify({
  domain: "medical",
  urgency: "MODERATE",
  urgencyReason: "Needs rest and fluids.",
  situationSummary: "Person has a mild fever.",
  observedFacts: ["Fever reported"],
  inferredRisks: ["Possible viral infection"],
  missingContext: ["Exact temperature reading"],
  immediateActions: [
    {
      title: "Measure temperature",
      detail: "Use a thermometer and drink water.",
      timeframe: "Now",
      priority: 1,
    },
  ],
  doNotDo: ["Do not skip fluids"],
  clarifyingQuestions: ["How high is the fever?"],
});

describe("geminiService orchestration, fallback, and caching", () => {
  beforeEach(() => {
    resetGeminiServiceState();
  });

  it("returns gemini-live response and caches repeat requests via SHA-256", async () => {
    let callCount = 0;
    const mockClient: GenerativeAIClient = {
      models: {
        generateContent: async () => {
          callCount += 1;
          return { text: VALID_GEMINI_JSON };
        },
      },
    };

    const req: AnalyzeRequest = {
      rawText: "Mild fever since noon",
      location: "Bengaluru",
      vulnerabilities: [],
      attachments: [],
      preferredLanguage: "English",
    };

    const first = await analyzeIntake(req, mockClient);
    const second = await analyzeIntake(req, mockClient);

    assert.equal(first.engineMode, "gemini-live");
    assert.equal(first.modelUsed, "gemini-3.1-flash-lite");
    assert.equal(second.engineMode, "gemini-live");
    assert.equal(callCount, 1);
    assert.equal(getLastGeminiIssue(), null);
  });

  it("falls back across candidate models on 404 or thinking-level errors", async () => {
    const triedModels: string[] = [];
    const mockClient: GenerativeAIClient = {
      models: {
        generateContent: async (params) => {
          const model = String(params.model);
          triedModels.push(model);
          if (model === "gemini-3.1-flash-lite") {
            throw new Error("404 model not found");
          }
          return { text: VALID_GEMINI_JSON };
        },
      },
    };

    const plan = await analyzeIntake(
      {
        rawText: "Mild headache",
        location: "Delhi",
        vulnerabilities: [],
        attachments: [],
        preferredLanguage: "English",
      },
      mockClient
    );

    assert.deepEqual(triedModels, ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"]);
    assert.equal(plan.engineMode, "gemini-live");
    assert.equal(plan.modelUsed, "gemini-3.5-flash-lite");
  });

  it("recovers safely to local-fallback and records issue on HTTP 402 credit depletion", async () => {
    const mockClient: GenerativeAIClient = {
      models: {
        generateContent: async () => {
          throw new Error('402 {"error":{"status":"RESOURCE_EXHAUSTED","message":"prepayment"}}');
        },
      },
    };

    const plan = await analyzeIntake(
      {
        rawText: "Severe chest pain",
        location: "Mumbai",
        vulnerabilities: ["elderly"],
        attachments: [],
        preferredLanguage: "English",
      },
      mockClient
    );

    assert.equal(plan.engineMode, "local-fallback");
    assert.equal(plan.urgency, "CRITICAL");
    assert.equal(getLastGeminiIssue(), "Gemini API credits depleted (HTTP 402)");
  });
});
