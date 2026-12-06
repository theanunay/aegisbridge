import type { HelplineContact } from "../../shared/types.js";

export type HelplineKey =
  | "erss"
  | "ambulance"
  | "fire"
  | "police"
  | "ndma"
  | "poison"
  | "women"
  | "child";

/**
 * Verified national emergency helpline directory (India ERSS & specialized services).
 */
export const VERIFIED_HELPLINES: Record<HelplineKey, HelplineContact> = {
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
