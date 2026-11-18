import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { brokerKycDocuments } from "@/db/schema";
import { auth } from "@/lib/auth";
import { getFileStorage } from "@/lib/storage/local-storage";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ docId: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { docId } = await context.params;
  const db = getDb();
  const rows = await db
    .select()
    .from(brokerKycDocuments)
    .where(eq(brokerKycDocuments.id, docId))
    .limit(1);

  const doc = rows[0];
  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const isAdmin = session.user.role === "ADMIN";
  const isOwningBroker =
    session.user.role === "BROKER" && session.user.brokerId === doc.brokerId;
  if (!isAdmin && !isOwningBroker) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const storage = getFileStorage();
  const bytes = await storage.getObject(doc.storageKey);
  if (!bytes) {
    return NextResponse.json(
      { error: "Stored file missing on server" },
      { status: 404 },
    );
  }

  const safeName = doc.fileName.replace(/[^A-Za-z0-9._-]/g, "_");
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": `inline; filename="${safeName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}

