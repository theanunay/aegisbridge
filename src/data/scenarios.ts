import type { DemoScenario } from "../../shared/types.js";

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "medical-mess",
    label: "Messy Medical History + Chest Tightness",
    badge: "Medical SOS",
    location: "Salt Lake Sector V, Kolkata",
    vulnerabilities: ["elderly", "chronic_illness"],
    rawText:
      "Dad 68 yrs old, diabetic on Metformin 500mg + Telmisartan 40mg. Since 20 mins he is sweating heavily, feeling dizzy, complaining of chest pain radiating to left arm and shortness of breath. Family WhatsApp group says give him aspirin and cold water, another relative says walk him to clinic 1km away. BP machine shows 165/98, sugar earlier was 110.",
  },
  {
    id: "disaster-flood",
    label: "Flash Flood + Blocked Road + Voice Note",
    badge: "Disaster & Transit",
    location: "Andheri West, Mumbai",
    vulnerabilities: ["elderly", "mobility_impaired"],
    rawText:
      "IMD red alert heavy rain since morning. Water rising fast on ground floor lane outside our building, already knee deep and touching the meter box. Link Road underpass is submerged and traffic completely blocked. My grandmother uses a wheelchair and power just flickered off. Neighbors saying wade through the lane to main road.",
  },
  {
    id: "civic-heatwave",
    label: "Heatwave Advisory + Confused Commuter",
    badge: "Civic & Weather",
    location: "Dwarka Sector 12, New Delhi",
    vulnerabilities: ["alone"],
    rawText:
      "Temp 46C today, local news says heatwave alert till 5pm. Metro feeder bus stopped due to breakdown, I walked 25 mins in sun, now headache, muscle cramps, feeling nauseous and confused, stopped sweating. Should I keep walking 2km to office or take ORS/water?",
  },
];
