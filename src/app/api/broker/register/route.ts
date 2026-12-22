import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  auditLogs,
  brokerKycDocuments,
  brokers,
  users,
} from "@/db/schema";
import { enqueueNotification } from "@/lib/notifications/outbox";
import { generateBrokerCode5Char } from "@/lib/broker/commission";
import { checkRateLimit } from "@/lib/rate-limit";
import { validateKycFile } from "@/lib/storage/file-storage";
import { getFileStorage } from "@/lib/storage/local-storage";
import { brokerRegisterFieldsSchema } from "@/lib/validation/broker";

function generateReferralCode(): string {
  return generateBrokerCode5Char();
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const rl = await checkRateLimit(db, {
    bucket: "broker_register",
    identifier: ip,
    limit: 5,
    windowSeconds: 300,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please wait 5 minutes." },
      { status: 429 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form payload." },
      { status: 400 },
    );
  }

  const parsedFields = brokerRegisterFieldsSchema.safeParse({
    agencyName: formData.get("agencyName"),
    contactPerson: formData.get("contactPerson"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    password: formData.get("password"),
    aadhaarNumber: formData.get("aadhaarNumber"),
    bankAccountHolder: formData.get("bankAccountHolder"),
    bankAccountNumber: formData.get("bankAccountNumber"),
    bankIfsc: formData.get("bankIfsc"),
    address: formData.get("address"),
  });

  if (!parsedFields.success) {
    return NextResponse.json(
      {
        error:
          parsedFields.error.issues[0]?.message ??
          "Check agency, Aadhaar, and bank details.",
      },
      { status: 400 },
    );
  }

  const docEntries = [
    { docType: "AADHAAR_CARD" as const, field: "aadhaarCardFile", required: true },
    { docType: "BANK_PROOF" as const, field: "bankProofFile", required: false },
  ];

  const preparedDocs: {
    docType: "AADHAAR_CARD" | "BANK_PROOF";
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    bytes: Uint8Array;
    ext: string;
  }[] = [];

  for (const entry of docEntries) {
    const raw = formData.get(entry.field);
    if (!(raw instanceof File) || raw.size === 0) {
      if (entry.required) {
        return NextResponse.json(
          { error: "Please upload your Aadhaar Card (PDF, JPEG, or PNG)." },
          { status: 400 },
        );
      }
      continue;
    }
    const bytes = new Uint8Array(await raw.arrayBuffer());
    const validation = validateKycFile(
      { name: raw.name, type: raw.type, size: raw.size },
      bytes,
    );
    if (!validation.ok) {
      return NextResponse.json({ error: validation.message }, { status: 400 });
    }
    preparedDocs.push({
      docType: entry.docType,
      fileName: raw.name,
      mimeType: raw.type,
      sizeBytes: raw.size,
      bytes,
      ext: validation.ext,
    });
  }

  const existingUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, parsedFields.data.email))
    .limit(1);
  if (existingUser.length > 0) {
    return NextResponse.json(
      { error: "An account with this email address already exists." },
      { status: 409 },
    );
  }

  const storage = getFileStorage();
  const brokerId = crypto.randomUUID();
  const storedKeys: string[] = [];

  try {
    const docsToInsert: {
      docType: "AADHAAR_CARD" | "BANK_PROOF";
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      storageKey: string;
    }[] = [];

    for (const doc of preparedDocs) {
      const storageKey = `${brokerId}/${doc.docType.toLowerCase()}-${crypto.randomUUID()}.${doc.ext}`;
      await storage.putObject(storageKey, doc.bytes, doc.mimeType);
      storedKeys.push(storageKey);
      docsToInsert.push({
        docType: doc.docType,
        fileName: doc.fileName,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        storageKey,
      });
    }

    const passwordHash = await bcrypt.hash(parsedFields.data.password, 12);
    const referralCode = generateReferralCode();

    await db.transaction(async (tx) => {
      const insertedUsers = await tx
        .insert(users)
        .values({
          email: parsedFields.data.email,
          passwordHash,
          name: parsedFields.data.contactPerson,
          phone: parsedFields.data.phone,
          role: "BROKER",
          isActive: true,
        })
        .returning({ id: users.id });

      const userId = insertedUsers[0]?.id;
      if (!userId) throw new Error("Failed to create broker user");

      await tx.insert(brokers).values({
        id: brokerId,
        userId,
        referralCode,
        agencyName: parsedFields.data.agencyName,
        contactPerson: parsedFields.data.contactPerson,
        phone: parsedFields.data.phone,
        email: parsedFields.data.email,
        aadhaarNumber: parsedFields.data.aadhaarNumber,
        gstNumber: null,
        panNumber: null,
        bankAccountHolder: parsedFields.data.bankAccountHolder,
        bankAccountNumber: parsedFields.data.bankAccountNumber,
        bankIfsc: parsedFields.data.bankIfsc,
        address: parsedFields.data.address,
        status: "PENDING",
      });

      await tx.insert(brokerKycDocuments).values(
        docsToInsert.map((d) => ({
          brokerId,
          docType: d.docType,
          fileName: d.fileName,
          mimeType: d.mimeType,
          sizeBytes: d.sizeBytes,
          storageKey: d.storageKey,
        })),
      );

      await tx.insert(auditLogs).values({
        actorUserId: userId,
        actorRole: "BROKER",
        entityType: "BROKER",
        entityId: brokerId,
        action: "BROKER_REGISTERED",
        beforeState: null,
        afterState: {
          agencyName: parsedFields.data.agencyName,
          status: "PENDING",
          referralCode,
        },
      });

      await enqueueNotification(tx, {
        eventType: "BROKER_REGISTERED",
        channel: "EMAIL",
        recipient: parsedFields.data.email,
        subject: "Broker Application Received — Ajinkya Tour & Travels",
        payload: {
          brokerName: parsedFields.data.agencyName,
          status: "PENDING",
          reason:
            "Your travel agency application and KYC documents are under review by our operations desk.",
        },
      });
    });

    return NextResponse.json(
      { ok: true, brokerId, status: "PENDING" },
      { status: 201 },
    );
  } catch (err) {
    for (const key of storedKeys) {
      await storage.deleteObject(key).catch(() => undefined);
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Broker registration failed. Please retry.",
      },
      { status: 500 },
    );
  }
}

