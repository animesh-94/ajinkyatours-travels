import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { FileStorage, StoredFileMeta } from "./file-storage";
import { SupabaseFileStorage } from "./supabase-storage";

function resolveSafePath(rootDir: string, storageKey: string): string {
  const root = path.resolve(rootDir);
  const target = path.resolve(root, storageKey);
  if (!target.startsWith(root + path.sep)) {
    throw new Error("Invalid storage key path");
  }
  return target;
}

export class LocalFileStorage implements FileStorage {
  private readonly rootDir: string;

  constructor(
    rootDir = process.env.KYC_STORAGE_DIR ||
      (process.env.VERCEL
        ? path.join(os.tmpdir(), "ajinkya-kyc")
        : "./storage/kyc"),
  ) {
    this.rootDir = rootDir;
  }

  async putObject(
    key: string,
    bytes: Uint8Array,
    mimeType: string,
  ): Promise<StoredFileMeta> {
    const filePath = resolveSafePath(this.rootDir, key);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, bytes);
    return {
      storageKey: key,
      mimeType,
      sizeBytes: bytes.byteLength,
    };
  }

  async getObject(key: string): Promise<Uint8Array | null> {
    const filePath = resolveSafePath(this.rootDir, key);
    try {
      const buf = await fs.readFile(filePath);
      return new Uint8Array(buf);
    } catch {
      return null;
    }
  }

  async deleteObject(key: string): Promise<void> {
    const filePath = resolveSafePath(this.rootDir, key);
    await fs.rm(filePath, { force: true });
  }
}

export function getFileStorage(): FileStorage {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (supabaseUrl && serviceRoleKey) {
    return new SupabaseFileStorage(
      supabaseUrl,
      serviceRoleKey,
      process.env.SUPABASE_KYC_BUCKET || "kyc-documents",
    );
  }
  return new LocalFileStorage();
}

