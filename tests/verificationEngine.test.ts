import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyVerificationEngine,
  buildDeterministicFallbackOutput,
} from "../server/engine/verificationEngine.js";
import { analyzeRequestSchema, sanitizeUserText } from "../server/schemas/triageSchema.js";
import type { AnalyzeRequest } from "../shared/types.js";

describe("sanitizeUserText & schema validation", () => {
  it("strips dangerous ASCII control characters while preserving newlines", () => {
    const dirty = "Hello\u0000\u0007 world\nLine 2\u001F";
    assert.equal(sanitizeUserText(dirty), "Hello world\nLine 2");
  });

  it("rejects empty request with neither text nor attachments", () => {
    const parsed = analyzeRequestSchema.safeParse({
      rawText: "   ",
      vulnerabilities: [],
      attachments: [],
    });
    assert.equal(parsed.success, false);
  });

  it("rejects invalid attachment MIME types", () => {
    const parsed = analyzeRequestSchema.safeParse({
      rawText: "Check file",
      vulnerabilities: [],
      attachments: [
        {
          name: "payload.exe",
          mimeType: "application/x-msdownload",
          dataBase64: "SGVsbG8gd29ybGQ=",
        },
      ],
    });
    assert.equal(parsed.success, false);
  });
});

describe("applyVerificationEngine", () => {
  it("prevents LLM from downgrading cardiac red flags below CRITICAL", () => {
    const request: AnalyzeRequest = {
      rawText: "My father has severe chest pain and shortness of breath since 15 minutes.",
      location: "Salt Lake, Kolkata",
      vulnerabilities: ["elderly"],
      attachments: [],
    };

    const understatedLlmOutput = {
      domain: "medical" as const,
      urgency: "LOW" as const,
      urgencyReason: "Mild discomfort reported.",
      situationSummary: "Elderly male experiencing chest discomfort.",
      observedFacts: ["Chest pain and shortness of breath for 15 minutes"],
      inferredRisks: ["Possible acute coronary syndrome"],
      missingContext: [],
      immediateActions: [
        {
          title: "Rest and monitor",
          detail: "Sit quietly and drink water.",
          timeframe: "10 min",
          priority: 1,
        },
      ],
      doNotDo: [],
      clarifyingQuestions: [],
    };

    const verified = applyVerificationEngine(
      request,
      understatedLlmOutput,
      "gemini-live",
      "gemini-3.8-flash"
    );

    assert.equal(verified.urgency, "CRITICAL");
    assert.equal(verified.verificationAudit.escalatedByRules, true);
    assert.ok(verified.verificationAudit.triggeredRuleIds.includes("MED_CARDIAC_RESPIRATORY"));
    assert.ok(verified.immediateActions.some((a) => a.verifiedByRule));
    assert.ok(verified.helplines.some((h) => h.number === "108"));
    assert.ok(verified.sosDispatchCard.includes("Salt Lake, Kolkata"));
  });

  it("escalates MODERATE urgency to HIGH when vulnerable dependents are present", () => {
    const request: AnalyzeRequest = {
      rawText: "Power outage and local clinic closed early, grandmother needs assistance.",
      location: "Pune",
      vulnerabilities: ["elderly", "mobility_impaired"],
      attachments: [],
    };

    const llmOutput = {
      domain: "civic_transit" as const,
      urgency: "MODERATE" as const,
      urgencyReason: "Service disruption.",
      situationSummary: "Clinic closed during outage.",
      observedFacts: ["Clinic closed"],
      inferredRisks: ["Delayed care"],
      missingContext: [],
      immediateActions: [
        {
          title: "Contact nearest hospital",
          detail: "Call ahead before traveling.",
          timeframe: "15 min",
          priority: 1,
        },
      ],
      doNotDo: [],
      clarifyingQuestions: [],
    };

    const verified = applyVerificationEngine(
      request,
      llmOutput,
      "gemini-live",
      "gemini-3.8-flash"
    );

    assert.equal(verified.urgency, "HIGH");
    assert.ok(verified.verificationAudit.triggeredRuleIds.includes("VULNERABILITY_ESCALATION"));
  });

  it("handles disaster flood & electrical hazards with deterministic fallback", () => {
    const request: AnalyzeRequest = {
      rawText: "Flash flood water rising on ground floor near electrical meter box.",
      vulnerabilities: ["infant_child"],
      attachments: [],
    };

    const fallback = buildDeterministicFallbackOutput(request);
    const verified = applyVerificationEngine(
      request,
      fallback,
      "local-fallback",
      "deterministic-rules-v1"
    );

    assert.equal(verified.urgency, "CRITICAL");
    assert.equal(verified.domain, "disaster");
    assert.ok(verified.helplines.some((h) => h.number === "1078"));
    assert.ok(verified.helplines.some((h) => h.number === "1098"));
    assert.ok(verified.missingContext[0]?.includes("Exact street address"));
  });

  it("localizes rule-verified actions, warnings, and SOS card in selected language (Hindi)", () => {
    const request: AnalyzeRequest = {
      rawText: "Severe chest pain and trouble breathing right now.",
      vulnerabilities: ["elderly"],
      attachments: [],
      preferredLanguage: "Hindi",
    };

    const fallback = buildDeterministicFallbackOutput(request);
    const verified = applyVerificationEngine(
      request,
      fallback,
      "local-fallback",
      "deterministic-rules-v1"
    );

    assert.equal(verified.urgency, "CRITICAL");
    assert.ok(verified.immediateActions[0]?.title.includes("एम्बुलेंस"));
    assert.ok(verified.doNotDo.some((item) => item.includes("अस्पताल")));
    assert.ok(verified.sosDispatchCard.includes("तुरंत मदद"));
  });
});
