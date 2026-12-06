import type { AllowedMimeType, InputAttachment } from "../../shared/types";

const IMAGE_MIME_TYPES = new Set<AllowedMimeType>([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const ALLOWED_SET = new Set<string>([
  "image/jpeg",
  "image/png",
  "image/webp",
  "audio/webm",
  "audio/mp3",
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "application/pdf",
]);

export function isAllowedMimeType(mime: string): mime is AllowedMimeType {
  return ALLOWED_SET.has(mime);
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      if (commaIdx === -1) {
        reject(new Error("Failed to encode file to base64."));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(blob);
  });
}

/**
 * Compresses large images on the client before upload to minimize bandwidth and token latency.
 */
async function compressImageIfNeeded(file: File): Promise<{ mimeType: AllowedMimeType; base64: string }> {
  const bitmap = await createImageBitmap(file);
  const maxDimension = 1280;
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return {
      mimeType: file.type as AllowedMimeType,
      base64: await blobToBase64(file),
    };
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const compressedBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.82)
  );

  if (!compressedBlob) {
    return {
      mimeType: file.type as AllowedMimeType,
      base64: await blobToBase64(file),
    };
  }

  return {
    mimeType: "image/jpeg",
    base64: await blobToBase64(compressedBlob),
  };
}

export async function prepareAttachment(file: File): Promise<InputAttachment> {
  const normalizedMime = file.type || (file.name.endsWith(".pdf") ? "application/pdf" : "");
  if (!isAllowedMimeType(normalizedMime)) {
    throw new Error(
      `Unsupported file format (${normalizedMime || "unknown"}). Use JPG, PNG, WebP, MP3, WAV, WebM, OGG, or PDF.`
    );
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error(`"${file.name}" exceeds 10 MB raw limit.`);
  }

  if (IMAGE_MIME_TYPES.has(normalizedMime)) {
    const compressed = await compressImageIfNeeded(file);
    return {
      name: file.name,
      mimeType: compressed.mimeType,
      dataBase64: compressed.base64,
    };
  }

  const base64 = await blobToBase64(file);
  if (base64.length > 4_200_000) {
    throw new Error(`"${file.name}" exceeds 3 MB encoded limit for audio/PDF.`);
  }

  return {
    name: file.name,
    mimeType: normalizedMime,
    dataBase64: base64,
  };
}

export async function blobToAudioAttachment(
  blob: Blob,
  name = "voice-note.webm"
): Promise<InputAttachment> {
  const mimeType: AllowedMimeType = isAllowedMimeType(blob.type) ? blob.type : "audio/webm";
  const dataBase64 = await blobToBase64(blob);
  return { name, mimeType, dataBase64 };
}
