import { SITE_CONFIG } from "@/config/site";

export interface StoredFileMeta {
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
}

export interface FileStorage {
  putObject(key: string, bytes: Uint8Array, mimeType: string): Promise<StoredFileMeta>;
  getObject(key: string): Promise<Uint8Array | null>;
  deleteObject(key: string): Promise<void>;
}

const MIME_EXTENSIONS: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export function hasValidMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 4) return false;
  if (mimeType === "application/pdf") {
    return (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    );
  }
  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  return false;
}

export function validateKycFile(
  file: { name: string; type: string; size: number },
  bytes: Uint8Array,
): { ok: true; ext: string } | { ok: false; message: string } {
  const allowed = SITE_CONFIG.kycUpload.allowedMimeTypes as readonly string[];
  if (!allowed.includes(file.type)) {
    return {
      ok: false,
      message: `${file.name}: Only PDF, JPEG, or PNG files are accepted.`,
    };
  }
  if (file.size <= 0 || file.size > SITE_CONFIG.kycUpload.maxSizeBytes) {
    return {
      ok: false,
      message: `${file.name}: File size must be between 1 byte and 5 MB.`,
    };
  }
  if (!hasValidMagicBytes(bytes, file.type)) {
    return {
      ok: false,
      message: `${file.name}: File signature does not match ${file.type}.`,
    };
  }
  return {
    ok: true,
    ext: MIME_EXTENSIONS[file.type] ?? "bin",
  };
}

