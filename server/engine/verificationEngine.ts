import crypto from "node:crypto";
import type {
  ActionStep,
  AnalyzeRequest,
  DomainCategory,
  HelplineContact,
  UrgencyLevel,
  VerifiedActionPlan,
} from "../../shared/types.js";
import type { GeminiRawOutput } from "../schemas/triageSchema.js";
import { LANGUAGE_PACKS, normalizeLanguage } from "./i18nRules.js";

const URGENCY_RANK: Record<UrgencyLevel, number> = {
  LOW: 1,
  MODERATE: 2,
  HIGH: 3,
  CRITICAL: 4,
};

type HelplineKey = "erss" | "ambulance" | "fire" | "police" | "ndma" | "poison" | "women" | "child";

interface SafetyRuleSpec {
  id: string;
  domain: DomainCategory;
  minUrgency: UrgencyLevel;
  pattern: RegExp;
  helplineKeys: HelplineKey[];
}

const VERIFIED_HELPLINES: Record<HelplineKey, HelplineContact> = {
  erss: {
    name: "National Emergency (ERSS)",
    number: "112",
    description: "Unified Police, Fire, and Medical emergency dispatch",
    region: "India (All States)",
  },
  ambulance: {
    name: "Ambulance",
    number: "108",
    description: "24x7 medical & trauma ambulance dispatch",
    region: "India",
  },
  fire: {
    name: "Fire & Rescue",
    number: "101",
    description: "Fire, gas leak, and structural rescue",
    region: "India",
  },
  police: {
    name: "Police",
    number: "100",
    description: "Immediate police & traffic hazard assistance",
    region: "India",
  },
  ndma: {
    name: "Disaster Relief (NDMA)",
    number: "1078",
    description: "Floods, landslides, cyclone & disaster relief",
    region: "India",
  },
  poison: {
    name: "Poison Control (AIIMS)",
    number: "1800-11-6117",
    description: "24x7 poisoning, overdose, and chemical exposure guidance",
    region: "India (Toll-Free)",
  },
  women: {
    name: "Women Helpline",
    number: "1091",
    description: "Emergency safety support for women in distress",
    region: "India",
  },
  child: {
    name: "Childline India",
    number: "1098",
    description: "24x7 emergency outreach for children in distress",
    region: "India",
  },
};

const SAFETY_RULES: SafetyRuleSpec[] = [
  {
    id: "MED_CARDIAC_RESPIRATORY",
    domain: "medical",
    minUrgency: "CRITICAL",
    pattern:
      /\b(chest pain|heart attack|can'?t breathe|difficulty breathing|shortness of breath|breathless|unconscious|unresponsive|stroke|slurred speech|face droop|seizure|choking|severe bleeding|spitting blood|spo2\s*(?:below|<|under)?\s*[678]\d)\b/i,
    helplineKeys: ["ambulance", "erss"],
  },
  {
    id: "MED_OVERDOSE_POISON",
    domain: "medical",
    minUrgency: "CRITICAL",
    pattern:
      /\b(overdose|poison|swallowed bleach|chemical burn|snake\s*bite|anaphylaxis|throat swelling|allergic reaction)\b/i,
    helplineKeys: ["ambulance", "poison", "erss"],
  },
  {
    id: "DISASTER_FLOOD_ELECTROCUTION",
    domain: "disaster",
    minUrgency: "CRITICAL",
    pattern:
      /\b(flash flood|water\s*rising|flood\s*water|submerged|drowning|trapped|building collapse|landslide|electrocution|live wire|short circuit in water|gas leak|lpg smell|fire)\b/i,
    helplineKeys: ["erss", "ndma", "fire"],
  },
  {
    id: "MED_PRESCRIPTION_INTERACTION",
    domain: "medical",
    minUrgency: "HIGH",
    pattern:
      /\b(prescription|dosage|mg|metformin|insulin|warfarin|aspirin|blood pressure|bp\s*\d{2,3}\/\d{2,3}|sugar\s*(?:low|high|\d{3})|hypoglycemia|confusion|dizziness|fever\s*(?:103|104|105))\b/i,
    helplineKeys: ["ambulance", "erss"],
  },
  {
    id: "CIVIC_TRAFFIC_HEAT_WEATHER",
    domain: "civic_transit",
    minUrgency: "HIGH",
    pattern:
      /\b(heatwave|heat\s*stroke|waterlogging|road\s*closed|highway\s*blocked|bridge\s*closed|cyclone|red\s*alert|storm\s*warning|stranded|traffic\s*jam)\b/i,
    helplineKeys: ["erss", "police", "ndma"],
  },
  {
    id: "MED_FEVER_INFECTION",
    domain: "medical",
    minUrgency: "MODERATE",
    pattern: /\b(fever|chills|high temp|body ache|cough|cold|vomit|vomiting|diarrhea)\b/i,
    helplineKeys: ["ambulance", "erss"],
  },
];

function maxUrgency(a: UrgencyLevel, b: UrgencyLevel): UrgencyLevel {
  return URGENCY_RANK[a] >= URGENCY_RANK[b] ? a : b;
}

function deduplicateStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

function buildSosDispatchCard(
  req: AnalyzeRequest,
  urgency: UrgencyLevel,
  domain: DomainCategory,
  summary: string
): string {
  const pack = LANGUAGE_PACKS[normalizeLanguage(req.preferredLanguage)];
  const loc = req.location?.trim() || pack.sosLocationMissing;
  const vuln = req.vulnerabilities.length > 0 ? req.vulnerabilities.join(", ") : pack.sosNone;

  return [
    `[${pack.sosHeader}: ${urgency} | ${domain.toUpperCase()}]`,
    `${pack.sosLocationLabel}: ${loc}`,
    `${pack.sosVulnerableLabel}: ${vuln}`,
    `${pack.sosSituationLabel}: ${summary}`,
    `${pack.sosActionLabel}: ${pack.sosActionValue}`,
  ].join("\n");
}

/**
 * Deterministic verification & safety guardrail layer.
 * Ensures critical red flags cannot be down-ranked and keeps all safety messages in the requested language.
 */
export function applyVerificationEngine(
  request: AnalyzeRequest,
  llmOutput: GeminiRawOutput,
  engineMode: "gemini-live" | "local-fallback",
  modelUsed: string
): VerifiedActionPlan {
  const lang = normalizeLanguage(request.preferredLanguage);
  const pack = LANGUAGE_PACKS[lang];

  const combinedCorpus = [
    request.rawText,
    llmOutput.situationSummary,
    llmOutput.urgencyReason,
    ...llmOutput.observedFacts,
  ].join(" ");

  let finalUrgency: UrgencyLevel = llmOutput.urgency;
  let escalatedByRules = false;
  const triggeredRuleIds: string[] = [];
  const escalationReasons: string[] = [];
  const ruleActions: ActionStep[] = [];
  const ruleDoNotDo: string[] = [];
  const helplineKeySet = new Set<HelplineKey>(["erss"]);

  for (const rule of SAFETY_RULES) {
    if (rule.pattern.test(combinedCorpus)) {
      const ruleCopy = pack.rules[rule.id];
      triggeredRuleIds.push(rule.id);
      if (ruleCopy) {
        escalationReasons.push(ruleCopy.reason);
      }

      if (URGENCY_RANK[rule.minUrgency] > URGENCY_RANK[finalUrgency]) {
        finalUrgency = rule.minUrgency;
        escalatedByRules = true;
      }

      if (ruleCopy) {
        ruleCopy.actions.forEach((act, idx) => {
          ruleActions.push({
            id: `rule-${rule.id}-${idx + 1}`,
            title: act.title,
            detail: act.detail,
            timeframe: act.timeframe,
            priority: idx + 1,
            verifiedByRule: true,
          });
        });
        ruleDoNotDo.push(...ruleCopy.doNotDo);
      }

      for (const key of rule.helplineKeys) {
        helplineKeySet.add(key);
      }
    }
  }

  const highRiskDependents = request.vulnerabilities.some((v) =>
    ["elderly", "infant_child", "pregnant", "chronic_illness", "mobility_impaired"].includes(v)
  );
  if (highRiskDependents && finalUrgency === "MODERATE") {
    finalUrgency = "HIGH";
    escalatedByRules = true;
    triggeredRuleIds.push("VULNERABILITY_ESCALATION");
    escalationReasons.push(pack.vulnerabilityReason);
  }

  if (request.vulnerabilities.includes("infant_child")) {
    helplineKeySet.add("child");
  }

  const aiActions: ActionStep[] = llmOutput.immediateActions.map((step, idx) => ({
    id: `ai-step-${idx + 1}`,
    title: step.title,
    detail: step.detail,
    timeframe: step.timeframe,
    priority: step.priority,
    verifiedByRule: false,
  }));

  const mergedActions: ActionStep[] = [];
  const seenTitles = new Set<string>();
  for (const step of [...ruleActions, ...aiActions].sort((a, b) => a.priority - b.priority)) {
    const key = step.title.toLowerCase().trim();
    if (!seenTitles.has(key)) {
      seenTitles.add(key);
      mergedActions.push(step);
    }
  }

  const missingContext = [...llmOutput.missingContext];
  if (!request.location?.trim()) {
    missingContext.unshift(pack.missingLocation);
  }

  const helplines = Array.from(helplineKeySet).map((k) => VERIFIED_HELPLINES[k]);

  const urgencyReason = escalatedByRules
    ? escalationReasons[0] || llmOutput.urgencyReason
    : llmOutput.urgencyReason;

  const checksPassed = [
    "Schema validation passed",
    "Observed facts separated from inferred risks",
    "Verified emergency helpline numbers attached",
    escalatedByRules
      ? `Deterministic safety escalation enforced (${triggeredRuleIds.join(", ")})`
      : "Deterministic red-flag scan completed",
  ];

  return {
    analysisId: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    engineMode,
    modelUsed,
    domain: llmOutput.domain,
    urgency: finalUrgency,
    urgencyReason,
    situationSummary: llmOutput.situationSummary,
    observedFacts: deduplicateStrings(llmOutput.observedFacts),
    inferredRisks: deduplicateStrings(llmOutput.inferredRisks),
    missingContext: deduplicateStrings(missingContext),
    immediateActions: mergedActions.slice(0, 5),
    doNotDo: deduplicateStrings([...ruleDoNotDo, ...llmOutput.doNotDo]),
    helplines,
    clarifyingQuestions: deduplicateStrings(llmOutput.clarifyingQuestions),
    sosDispatchCard: buildSosDispatchCard(
      request,
      finalUrgency,
      llmOutput.domain,
      llmOutput.situationSummary
    ),
    verificationAudit: {
      escalatedByRules,
      triggeredRuleIds,
      checksPassed,
      safetyDisclaimer: pack.disclaimer,
    },
  };
}

/**
 * Deterministic local fallback analyzer used when GEMINI_API_KEY is not configured
 * or when upstream API is temporarily unreachable.
 */
export function buildDeterministicFallbackOutput(request: AnalyzeRequest): GeminiRawOutput {
  const lang = normalizeLanguage(request.preferredLanguage);
  const pack = LANGUAGE_PACKS[lang];
  const text = request.rawText;
  const matchedRules = SAFETY_RULES.filter((r) => r.pattern.test(text));

  let domain: DomainCategory = "mixed";
  if (matchedRules.length > 0) {
    const domains = new Set(matchedRules.map((r) => r.domain));
    domain = domains.size === 1 ? matchedRules[0].domain : "mixed";
  } else if (/\b(medicine|tablet|doctor|fever|pain|prescription|bp|sugar|clinic)\b/i.test(text)) {
    domain = "medical";
  } else if (/\b(flood|storm|rain|earthquake|cyclone|fire|rescue)\b/i.test(text)) {
    domain = "disaster";
  } else if (/\b(traffic|road|bus|train|route|heat|commute|alert)\b/i.test(text)) {
    domain = "civic_transit";
  }

  let urgency: UrgencyLevel = "MODERATE";
  for (const r of matchedRules) {
    urgency = maxUrgency(urgency, r.minUrgency);
  }

  const observedFacts: string[] = [];
  if (text.trim()) {
    observedFacts.push(
      `"${text.trim().slice(0, 160)}${text.trim().length > 160 ? "..." : ""}"`
    );
  }
  if (request.location) {
    observedFacts.push(`${pack.sosLocationLabel}: ${request.location}`);
  }

  const matchedReasons = matchedRules
    .map((r) => pack.rules[r.id]?.reason)
    .filter((r): r is string => Boolean(r));

  return {
    domain,
    urgency,
    urgencyReason: matchedReasons[0] || pack.fallbackReasonGeneral,
    situationSummary:
      matchedRules.length > 0 ? pack.fallbackSummaryFlagged : pack.fallbackSummaryGeneral,
    observedFacts,
    inferredRisks: matchedReasons,
    missingContext: request.location ? [] : [pack.missingLocation],
    immediateActions: pack.fallbackActions.map((a, idx) => ({
      title: a.title,
      detail: a.detail,
      timeframe: a.timeframe,
      priority: idx + 1,
    })),
    doNotDo: pack.fallbackDoNotDo,
    clarifyingQuestions: [],
  };
}
