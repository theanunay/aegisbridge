import type { DomainCategory, UrgencyLevel } from "../../shared/types.js";
import type { HelplineKey } from "./helplines.js";

export interface SafetyRuleSpec {
  id: string;
  domain: DomainCategory;
  minUrgency: UrgencyLevel;
  pattern: RegExp;
  helplineKeys: HelplineKey[];
}

/**
 * Deterministic red-flag rules that enforce safe minimum urgency and verified helplines.
 */
export const SAFETY_RULES: SafetyRuleSpec[] = [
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
