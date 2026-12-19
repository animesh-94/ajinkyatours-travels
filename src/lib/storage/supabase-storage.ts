import type { FileStorage, StoredFileMeta } from "./file-storage";

export function sanitizeStorageKey(storageKey: string): string {
  const normalized = storageKey.replaceAll("\\", "/").replace(/^\/+/, "");
  const segments = normalized.split("/");
  if (
    !normalized ||
    segments.some((seg) => !seg || seg === "." || seg === "..")
  ) {
    throw new Error("Invalid storage key path");
  }
  return segments.map((s) => encodeURIComponent(s)).join("/");
}

/**
 * Stores Broker KYC documents in a private Supabase Storage bucket via REST API.
 */
export class SupabaseFileStorage implements FileStorage {
  private readonly baseUrl: string;
  private readonly serviceRoleKey: string;
  private readonly bucket: string;

  constructor(
    baseUrl = process.env.SUPABASE_URL ?? "",
    serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    bucket = process.env.SUPABASE_KYC_BUCKET || "kyc-documents",
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.serviceRoleKey = serviceRoleKey;
    this.bucket = bucket;
  }

  private authHeaders(extra?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      apikey: this.serviceRoleKey,
      ...extra,
    };
    // Modern Supabase `sb_secret_*` keys are opaque API keys (not JWTs) and
    // must be sent via `apikey` only; legacy `eyJ*` JWT keys also use Bearer.
    if (!this.serviceRoleKey.startsWith("sb_secret_")) {
      headers.Authorization = `Bearer ${this.serviceRoleKey}`;
    }
    return headers;
  }

  private async ensureBucket(): Promise<void> {
    await fetch(`${this.baseUrl}/storage/v1/bucket`, {
      method: "POST",
      headers: this.authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        id: this.bucket,
        name: this.bucket,
        public: false,
      }),
    }).catch(() => undefined);
  }

  async putObject(
    key: string,
    bytes: Uint8Array,
    mimeType: string,
  ): Promise<StoredFileMeta> {
    const encodedKey = sanitizeStorageKey(key);
    const endpoint = `${this.baseUrl}/storage/v1/object/${encodeURIComponent(this.bucket)}/${encodedKey}`;
    const bodyBytes = Buffer.from(bytes);

    let res = await fetch(endpoint, {
      method: "POST",
      headers: this.authHeaders({
        "Content-Type": mimeType,
        "x-upsert": "true",
      }),
      body: bodyBytes,
    });

    if (res.status === 400 || res.status === 404) {
      await this.ensureBucket();
      res = await fetch(endpoint, {
        method: "POST",
        headers: this.authHeaders({
          "Content-Type": mimeType,
          "x-upsert": "true",
        }),
        body: bodyBytes,
      });
    }

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `Supabase Storage upload failed (${res.status}): ${detail || res.statusText}`,
      );
    }

    return {
      storageKey: key,
      mimeType,
      sizeBytes: bytes.byteLength,
    };
  }

  async getObject(key: string): Promise<Uint8Array | null> {
    const encodedKey = sanitizeStorageKey(key);
    const endpoint = `${this.baseUrl}/storage/v1/object/${encodeURIComponent(this.bucket)}/${encodedKey}`;

    const res = await fetch(endpoint, {
      method: "GET",
      headers: this.authHeaders(),
      cache: "no-store",
    });

    if (res.status === 404) {
      return null;
    }

    if (!res.ok) {
      throw new Error(`Supabase Storage read failed (${res.status})`);
    }

    const arrayBuffer = await res.arrayBuffer();
    return new Uint8Array(arrayBuffer);
  }

  async deleteObject(key: string): Promise<void> {
    const encodedKey = sanitizeStorageKey(key);
    const endpoint = `${this.baseUrl}/storage/v1/object/${encodeURIComponent(this.bucket)}/${encodedKey}`;

    await fetch(endpoint, {
      method: "DELETE",
      headers: this.authHeaders(),
    }).catch(() => undefined);
  }
}

