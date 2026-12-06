import { z } from "zod";

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "audio/webm",
  "audio/mp3",
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "application/pdf",
] as const;

export const VULNERABILITY_FLAGS = [
  "elderly",
  "infant_child",
  "pregnant",
  "chronic_illness",
  "mobility_impaired",
  "alone",
] as const;

// 3 MB raw binary limit (~4.1 MB base64) per attachment for fast, safe requests
export const MAX_ATTACHMENT_BASE64_LENGTH = 4_200_000;
export const MAX_ATTACHMENTS = 4;
export const MAX_TEXT_LENGTH = 12_000;

/**
 * Strips ASCII control characters (except newlines and tabs) and trims excessive whitespace.
 */
export function sanitizeUserText(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export const attachmentSchema = z.object({
  name: z
    .string()
    .min(1)
    .max(120)
    .transform((v) => sanitizeUserText(v)),
  mimeType: z.enum(ALLOWED_MIME_TYPES),
  dataBase64: z
    .string()
    .min(8, "Attachment payload is empty")
    .max(MAX_ATTACHMENT_BASE64_LENGTH, "Attachment exceeds 3 MB limit")
    .regex(/^[A-Za-z0-9+/=]+$/, "Attachment must be valid base64"),
});

export const analyzeRequestSchema = z
  .object({
    rawText: z
      .string()
      .max(MAX_TEXT_LENGTH, `Input text cannot exceed ${MAX_TEXT_LENGTH} characters`)
      .transform((v) => sanitizeUserText(v))
      .default(""),
    location: z
      .string()
      .max(120)
      .transform((v) => sanitizeUserText(v))
      .optional(),
    vulnerabilities: z.array(z.enum(VULNERABILITY_FLAGS)).max(6).default([]),
    attachments: z.array(attachmentSchema).max(MAX_ATTACHMENTS).default([]),
    preferredLanguage: z
      .string()
      .max(40)
      .transform((v) => sanitizeUserText(v))
      .optional(),
  })
  .refine(
    (data) => data.rawText.length > 0 || data.attachments.length > 0,
    "Provide at least some text, voice transcript, or a photo/audio/PDF attachment."
  );

export const geminiOutputSchema = z.object({
  domain: z.enum(["medical", "disaster", "civic_transit", "mixed"]),
  urgency: z.enum(["CRITICAL", "HIGH", "MODERATE", "LOW"]),
  urgencyReason: z.string().min(1),
  situationSummary: z.string().min(1),
  observedFacts: z.array(z.string()).default([]),
  inferredRisks: z.array(z.string()).default([]),
  missingContext: z.array(z.string()).default([]),
  immediateActions: z
    .array(
      z.object({
        title: z.string().min(1),
        detail: z.string().min(1),
        timeframe: z.string().min(1),
        priority: z.number().int().min(1).max(10),
      })
    )
    .min(1),
  doNotDo: z.array(z.string()).default([]),
  clarifyingQuestions: z.array(z.string()).default([]),
});

export type GeminiRawOutput = z.infer<typeof geminiOutputSchema>;
