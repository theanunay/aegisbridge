import type {
  AllowedMimeType,
  SupportedLanguage,
  VulnerabilityFlag,
} from "./constants.js";

export type { AllowedMimeType, SupportedLanguage, VulnerabilityFlag };

export type DomainCategory = "medical" | "disaster" | "civic_transit" | "mixed";

export type UrgencyLevel = "CRITICAL" | "HIGH" | "MODERATE" | "LOW";

export interface InputAttachment {
  name: string;
  mimeType: AllowedMimeType;
  dataBase64: string;
}

export interface AnalyzeRequest {
  rawText: string;
  location?: string;
  vulnerabilities: VulnerabilityFlag[];
  attachments: InputAttachment[];
  preferredLanguage?: SupportedLanguage | string;
}

export interface ActionStep {
  id: string;
  title: string;
  detail: string;
  timeframe: string;
  priority: number;
  verifiedByRule: boolean;
}

export interface HelplineContact {
  name: string;
  number: string;
  description: string;
  region: string;
}

export interface VerificationAudit {
  escalatedByRules: boolean;
  triggeredRuleIds: string[];
  checksPassed: string[];
  safetyDisclaimer: string;
}

export interface VerifiedActionPlan {
  analysisId: string;
  timestamp: string;
  engineMode: "gemini-live" | "local-fallback";
  modelUsed: string;
  domain: DomainCategory;
  urgency: UrgencyLevel;
  urgencyReason: string;
  situationSummary: string;
  observedFacts: string[];
  inferredRisks: string[];
  missingContext: string[];
  immediateActions: ActionStep[];
  doNotDo: string[];
  helplines: HelplineContact[];
  clarifyingQuestions: string[];
  sosDispatchCard: string;
  verificationAudit: VerificationAudit;
}

export interface DemoScenario {
  id: string;
  label: string;
  badge: string;
  location: string;
  vulnerabilities: VulnerabilityFlag[];
  rawText: string;
}
