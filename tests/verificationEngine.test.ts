import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyVerificationEngine,
  buildDeterministicFallbackOutput,
  SAFETY_RULES,
} from "../server/engine/verificationEngine.js";
import { LANGUAGE_PACKS } from "../server/engine/i18nRules.js";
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
    expectInvalid(parsed.success);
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
    expectInvalid(parsed.success);
  });

  it("rejects more than 4 attachments", () => {
    const att = {
      name: "img.jpg",
      mimeType: "image/jpeg",
      dataBase64: "SGVsbG8gd29ybGQ=",
    };
    const parsed = analyzeRequestSchema.safeParse({
      rawText: "Check",
      vulnerabilities: [],
      attachments: [att, att, att, att, att],
    });
    expectInvalid(parsed.success);
  });
});

function expectInvalid(success: boolean) {
  assert.equal(success, false);
}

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
      inferredRisks: ["Possible heart issue"],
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
      "gemini-3.1-flash-lite"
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
      "gemini-3.1-flash-lite"
    );

    assert.equal(verified.urgency, "HIGH");
    assert.ok(verified.verificationAudit.triggeredRuleIds.includes("VULNERABILITY_ESCALATION"));
  });

  it("triggers every defined safety rule across medical, disaster, transit, and fever inputs", () => {
    const cases: { text: string; expectedRule: string; minUrgency: string }[] = [
      { text: "Severe chest pain", expectedRule: "MED_CARDIAC_RESPIRATORY", minUrgency: "CRITICAL" },
      { text: "Suspected snake bite", expectedRule: "MED_OVERDOSE_POISON", minUrgency: "CRITICAL" },
      { text: "Gas leak and LPG smell", expectedRule: "DISASTER_FLOOD_ELECTROCUTION", minUrgency: "CRITICAL" },
      { text: "High BP 180/110 on metformin", expectedRule: "MED_PRESCRIPTION_INTERACTION", minUrgency: "HIGH" },
      { text: "Highway blocked due to waterlogging", expectedRule: "CIVIC_TRAFFIC_HEAT_WEATHER", minUrgency: "HIGH" },
      { text: "I am having fever and chills", expectedRule: "MED_FEVER_INFECTION", minUrgency: "MODERATE" },
    ];

    for (const c of cases) {
      const req: AnalyzeRequest = { rawText: c.text, vulnerabilities: [], attachments: [] };
      const fallback = buildDeterministicFallbackOutput(req);
      const verified = applyVerificationEngine(req, fallback, "local-fallback", "rules");
      assert.ok(
        verified.verificationAudit.triggeredRuleIds.includes(c.expectedRule),
        `Expected ${c.expectedRule} for "${c.text}"`
      );
      assert.equal(verified.urgency, c.minUrgency);
    }
  });

  it("ensures every language pack defines all safety rules without missing translations", () => {
    for (const [lang, pack] of Object.entries(LANGUAGE_PACKS)) {
      for (const rule of SAFETY_RULES) {
        const copy = pack.rules[rule.id];
        assert.ok(copy, `Missing rule ${rule.id} in language pack ${lang}`);
        assert.ok(copy.reason.length > 0, `Empty reason for ${rule.id} in ${lang}`);
        assert.ok(copy.actions.length > 0, `Empty actions for ${rule.id} in ${lang}`);
        assert.ok(copy.doNotDo.length > 0, `Empty doNotDo for ${rule.id} in ${lang}`);
      }
    }
  });
});
