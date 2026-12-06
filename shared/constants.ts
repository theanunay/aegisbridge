export const SUPPORTED_LANGUAGES = [
  "English",
  "Hindi",
  "Bengali",
  "Tamil",
  "Telugu",
  "Marathi",
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const VULNERABILITY_FLAGS = [
  "elderly",
  "infant_child",
  "pregnant",
  "chronic_illness",
  "mobility_impaired",
  "alone",
] as const;

export type VulnerabilityFlag = (typeof VULNERABILITY_FLAGS)[number];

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

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export const MAX_ATTACHMENTS = 4;
export const MAX_TEXT_LENGTH = 12_000;
export const MAX_ATTACHMENT_BASE64_LENGTH = 4_200_000;
