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

const URGENCY_RANK: Record<UrgencyLevel, number> = {
  LOW: 1,
  MODERATE: 2,
  HIGH: 3,
  CRITICAL: 4,
};

interface SafetyRule {
  id: string;
  domain: DomainCategory;
  minUrgency: UrgencyLevel;
  pattern: RegExp;
  reason: string;
  mandatoryActions: Omit<ActionStep, "id" | "verifiedByRule">[];
  mandatoryDoNotDo: string[];
  helplineKeys: HelplineKey[];
}

type HelplineKey = "erss" | "ambulance" | "fire" | "police" | "ndma" | "poison" | "women" | "child";

const VERIFIED_HELPLINES: Record<HelplineKey, HelplineContact> = {
  erss: {
    name: "National Emergency Response (ERSS)",
    number: "112",
    description: "Unified Police, Fire, and Medical emergency dispatch across India",
    region: "India (All States)",
  },
  ambulance: {
    name: "Emergency Ambulance",
    number: "108",
    description: "24x7 medical & trauma ambulance dispatch",
    region: "India",
  },
  fire: {
    name: "Fire & Rescue Services",
    number: "101",
    description: "Fire, gas leak, and structural rescue",
    region: "India",
  },
  police: {
    name: "Police Emergency",
    number: "100",
    description: "Immediate law enforcement & traffic hazard assistance",
    region: "India",
  },
  ndma: {
    name: "Disaster Management Helpline (NDMA)",
    number: "1078",
    description: "Floods, landslides, cyclone & disaster relief coordination",
    region: "India",
  },
  poison: {
    name: "National Poisons Information Centre (AIIMS)",
    number: "1800-11-6117",
    description: "24x7 poisoning, overdose, and toxic chemical exposure guidance",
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

const SAFETY_RULES: SafetyRule[] = [
  {
    id: "MED_CARDIAC_RESPIRATORY",
    domain: "medical",
    minUrgency: "CRITICAL",
    pattern:
      /\b(chest pain|heart attack|can'?t breathe|difficulty breathing|shortness of breath|breathless|unconscious|unresponsive|stroke|slurred speech|face droop|seizure|choking|severe bleeding|spitting blood|spo2\s*(?:below|<|under)?\s*[678]\d)\b/i,
    reason: "Detected life-threatening cardiac, respiratory, neurological, or bleeding indicator.",
    mandatoryActions: [
      {
        title: "Call Emergency Ambulance Immediately",
        detail:
          "Dial 108 or 112 right now. State exact location, patient age, and primary symptom (e.g., chest pain / breathing distress).",
        timeframe: "Now (0-2 min)",
        priority: 1,
      },
      {
        title: "Keep Airway Clear & Monitor Responsiveness",
        detail:
          "Loosen tight clothing. Keep the person seated upright if breathless, or in the recovery position if unconscious and breathing.",
        timeframe: "Immediate",
        priority: 2,
      },
    ],
    mandatoryDoNotDo: [
      "Do NOT give food, water, or unprescribed medication if the person is drowsy, choking, or having chest pain.",
      "Do NOT let the patient walk or drive themselves to the hospital.",
    ],
    helplineKeys: ["ambulance", "erss"],
  },
  {
    id: "MED_OVERDOSE_POISON",
    domain: "medical",
    minUrgency: "CRITICAL",
    pattern:
      /\b(overdose|poison|swallowed bleach|chemical burn|snake\s*bite|anaphylaxis|throat swelling|allergic reaction)\b/i,
    reason: "Detected potential poisoning, envenomation, overdose, or airway-threatening allergy.",
    mandatoryActions: [
      {
        title: "Contact Emergency & Poison Control",
        detail:
          "Call 108 / 112 and keep the medicine bottle, chemical label, or wrapper ready to read to clinicians.",
        timeframe: "Now (0-2 min)",
        priority: 1,
      },
    ],
    mandatoryDoNotDo: [
      "Do NOT induce vomiting unless explicitly instructed by a poison control doctor.",
      "Do NOT apply tourniquets, cuts, or ice to a snakebite.",
    ],
    helplineKeys: ["ambulance", "poison", "erss"],
  },
  {
    id: "DISASTER_FLOOD_ELECTROCUTION",
    domain: "disaster",
    minUrgency: "CRITICAL",
    pattern:
      /\b(flash flood|water\s*rising|flood\s*water|submerged|drowning|trapped|building collapse|landslide|electrocution|live wire|short circuit in water|gas leak|lpg smell|fire)\b/i,
    reason: "Detected acute environmental hazard (flooding, electrocution, gas leak, fire, or collapse).",
    mandatoryActions: [
      {
        title: "Move to Higher Ground / Safe Evacuation Zone",
        detail:
          "Evacuate ground-level rooms if water is rising, or exit upwind immediately if gas/smoke is present. Switch off main electrical breaker only if dry and safe to reach.",
        timeframe: "Now (0-3 min)",
        priority: 1,
      },
      {
        title: "Share Exact Location with Disaster & Rescue Dispatch",
        detail:
          "Call 112 or 1078 (NDMA) and send the structured SOS Dispatch Card with headcount and floor/landmark details.",
        timeframe: "Immediate",
        priority: 2,
      },
    ],
    mandatoryDoNotDo: [
      "Do NOT walk, swim, or drive through moving floodwater or touch metal poles near standing water.",
      "Do NOT flip electrical switches or light matches if a gas leak is suspected.",
    ],
    helplineKeys: ["erss", "ndma", "fire"],
  },
  {
    id: "MED_PRESCRIPTION_INTERACTION",
    domain: "medical",
    minUrgency: "HIGH",
    pattern:
      /\b(prescription|dosage|mg|metformin|insulin|warfarin|aspirin|blood pressure|bp\s*\d{2,3}\/\d{2,3}|sugar\s*(?:low|high|\d{3})|hypoglycemia|confusion|dizziness|fever\s*(?:103|104|105))\b/i,
    reason: "Detected medication complexity, abnormal vital reading, or acute symptom requiring clinical review.",
    mandatoryActions: [
      {
        title: "Verify Active Medications & Vital Signs",
        detail:
          "Gather all current medicine strips/prescriptions together and check blood sugar/BP if a home meter is safely available.",
        timeframe: "Within 10 min",
        priority: 2,
      },
    ],
    mandatoryDoNotDo: [
      "Do NOT double-dose missed medications or mix overlapping painkillers/sedatives without clinician confirmation.",
    ],
    helplineKeys: ["ambulance", "erss"],
  },
  {
    id: "CIVIC_TRAFFIC_HEAT_WEATHER",
    domain: "civic_transit",
    minUrgency: "HIGH",
    pattern:
      /\b(heatwave|heat\s*stroke|waterlogging|road\s*closed|highway\s*blocked|bridge\s*closed|cyclone|red\s*alert|storm\s*warning|stranded|traffic\s*jam)\b/i,
    reason: "Detected severe weather or transit disruption affecting safe movement.",
    mandatoryActions: [
      {
        title: "Avoid Hazardous Route & Confirm Safe Shelter",
        detail:
          "Pause non-essential travel through blocked/waterlogged corridors; verify alternate transit or shaded cooling shelter.",
        timeframe: "Immediate",
        priority: 2,
      },
    ],
    mandatoryDoNotDo: [
      "Do NOT rely on unverified social media shortcuts through flooded underpasses or active hazard zones.",
    ],
    helplineKeys: ["erss", "police", "ndma"],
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
  const loc = req.location?.trim() || "Location NOT PROVIDED — confirm landmarks/GPS";
  const vuln =
    req.vulnerabilities.length > 0 ? req.vulnerabilities.join(", ") : "None specified";
  const attachmentNote =
    req.attachments.length > 0
      ? `${req.attachments.length} attachment(s): ${req.attachments.map((a) => a.name).join(", ")}`
      : "No attachments";

  return [
    `[SOS TRIAGE: ${urgency} | ${domain.toUpperCase()}]`,
    `Location: ${loc}`,
    `Vulnerable individuals: ${vuln}`,
    `Situation: ${summary}`,
    `Evidence attached: ${attachmentNote}`,
    `Action requested: Immediate dispatch / clinical guidance required.`,
  ].join("\n");
}

/**
 * Deterministic verification & safety guardrail layer.
 * Ensures critical red flags cannot be down-ranked by LLM variance and injects verified helplines.
 */
export function applyVerificationEngine(
  request: AnalyzeRequest,
  llmOutput: GeminiRawOutput,
  engineMode: "gemini-live" | "local-fallback",
  modelUsed: string
): VerifiedActionPlan {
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
      triggeredRuleIds.push(rule.id);
      escalationReasons.push(rule.reason);

      if (URGENCY_RANK[rule.minUrgency] > URGENCY_RANK[finalUrgency]) {
        finalUrgency = rule.minUrgency;
        escalatedByRules = true;
      }

      for (const act of rule.mandatoryActions) {
        ruleActions.push({
          ...act,
          id: `rule-${rule.id}-${act.priority}`,
          verifiedByRule: true,
        });
      }
      ruleDoNotDo.push(...rule.mandatoryDoNotDo);
      for (const key of rule.helplineKeys) {
        helplineKeySet.add(key);
      }
    }
  }

  // Vulnerability multiplier: elevate MODERATE -> HIGH if high-risk dependents are present
  const highRiskDependents = request.vulnerabilities.some((v) =>
    ["elderly", "infant_child", "pregnant", "chronic_illness", "mobility_impaired"].includes(v)
  );
  if (highRiskDependents && finalUrgency === "MODERATE") {
    finalUrgency = "HIGH";
    escalatedByRules = true;
    triggeredRuleIds.push("VULNERABILITY_ESCALATION");
    escalationReasons.push(
      "Elevated priority because elderly, infant/child, pregnant, chronic-illness, or mobility-impaired individuals are affected."
    );
  }

  if (request.vulnerabilities.includes("infant_child")) {
    helplineKeySet.add("child");
  }

  // Merge AI actions with rule-verified actions, placing rule-verified critical actions first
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
    missingContext.unshift("Exact street address, GPS coordinates, or nearby landmark is missing.");
  }

  const helplines = Array.from(helplineKeySet).map((k) => VERIFIED_HELPLINES[k]);

  const urgencyReason =
    escalationReasons.length > 0
      ? `${llmOutput.urgencyReason} [Rule Audit: ${escalationReasons[0]}]`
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
    immediateActions: mergedActions.slice(0, 8),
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
      safetyDisclaimer:
        "AegisBridge provides decision-support triage and verified emergency routing. It does not replace licensed clinicians or official emergency dispatchers. In any life-threatening emergency, call 112 / 108 (or your local emergency number) immediately.",
    },
  };
}

/**
 * Deterministic local fallback analyzer used when GEMINI_API_KEY is not configured
 * or when upstream API is temporarily unreachable. Ensures graceful degradation.
 */
export function buildDeterministicFallbackOutput(request: AnalyzeRequest): GeminiRawOutput {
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
      `User input provided (${text.trim().length} chars): "${text.trim().slice(0, 180)}${text.trim().length > 180 ? "..." : ""}"`
    );
  }
  if (request.attachments.length > 0) {
    observedFacts.push(
      `${request.attachments.length} attachment(s) submitted (${request.attachments.map((a) => `${a.name} [${a.mimeType}]`).join(", ")}) — multimodal visual/audio inspection requires a live Gemini API key.`
    );
  }
  if (request.location) {
    observedFacts.push(`Reported location: ${request.location}`);
  }

  const inferredRisks: string[] =
    matchedRules.length > 0
      ? matchedRules.map((r) => r.reason)
      : ["Unstructured input may omit critical timing, vitals, or environmental hazards."];

  const immediateActions: GeminiRawOutput["immediateActions"] = [
    {
      title: "Confirm Immediate Physical Safety & Location",
      detail:
        "Ensure all individuals are in a safe, accessible spot and confirm your exact street address or landmark before dispatching help.",
      timeframe: "Now (0-2 min)",
      priority: 1,
    },
    {
      title: "Prepare Key Context for Responders",
      detail:
        "Note age, known allergies/medications, and how long symptoms or hazards have been active.",
      timeframe: "Within 5 min",
      priority: 3,
    },
  ];

  if (request.attachments.length > 0) {
    immediateActions.push({
      title: "Enable Live Gemini Key for Image/Audio Parsing",
      detail:
        "Local deterministic mode processed your text rules. Add GEMINI_API_KEY in .env to extract handwriting, prescriptions, or audio recordings via Gemini.",
      timeframe: "Setup step",
      priority: 5,
    });
  }

  return {
    domain,
    urgency,
    urgencyReason:
      matchedRules.length > 0
        ? matchedRules.map((r) => r.reason).join(" ")
        : "Evaluated via deterministic safety rule engine (live Gemini key not configured).",
    situationSummary:
      matchedRules.length > 0
        ? `Local Safety Engine flagged ${matchedRules.length} risk rule(s) in your report requiring prompt verified action.`
        : "Report received in local verification mode. Review structured safety checklist and add any missing location or symptom details.",
    observedFacts,
    inferredRisks,
    missingContext: [
      ...(request.location ? [] : ["Exact location/landmark not provided"]),
      "Onset time and current trend (improving vs worsening)",
      ...(request.attachments.length > 0
        ? ["Attachment contents not OCR/vision-parsed in offline fallback mode"]
        : []),
    ],
    immediateActions,
    doNotDo: [
      "Do NOT ignore worsening symptoms, rising water, or unverified forwarded remedies.",
    ],
    clarifyingQuestions: [
      "Is anyone unconscious, having trouble breathing, or unable to move safely?",
      "What is your exact city, neighborhood, and nearest landmark?",
      "Are there prescription names, dosages, or timestamps you can type or clarify?",
    ],
  };
}
