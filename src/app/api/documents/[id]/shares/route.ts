import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { canShare, canView } from "@/lib/access";
import { loadDocumentForUser } from "@/lib/documents";
import { firstIssue, shareSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

function serialize(shares: { id: string; role: string; user: { id: string; name: string; email: string } }[]) {
  return shares.map((s) => ({ id: s.id, role: s.role, user: s.user }));
}

export async function GET(_req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Not signed in");
  const { id } = await params;
  const { doc, access } = await loadDocumentForUser(id, user.userId);
  if (!doc || !canView(access)) return jsonError(404, "Document not found");
  return NextResponse.json({ owner: doc.owner, shares: serialize(doc.shares) });
}

/** Grant (or update) access for a user by email. Owner only. */
export async function POST(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Not signed in");
  const { id } = await params;
  const { doc, access } = await loadDocumentForUser(id, user.userId);
  if (!doc || !canView(access)) return jsonError(404, "Document not found");
  if (!canShare(access)) return jsonError(403, "Only the owner can share this document");

  const parsed = shareSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, firstIssue(parsed.error));

  const target = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!target) return jsonError(400, `No user with email ${parsed.data.email}`);
  if (target.id === doc.ownerId) return jsonError(400, "You already own this document");

  await prisma.documentShare.upsert({
    where: { documentId_userId: { documentId: id, userId: target.id } },
    update: { role: parsed.data.role },
    create: { documentId: id, userId: target.id, role: parsed.data.role },
  });
  const shares = await prisma.documentShare.findMany({
    where: { documentId: id },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ shares: serialize(shares) }, { status: 201 });
}

/** Revoke access: DELETE /api/documents/:id/shares?userId=... Owner only. */
export async function DELETE(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Not signed in");
  const { id } = await params;
  const { doc, access } = await loadDocumentForUser(id, user.userId);
  if (!doc || !canView(access)) return jsonError(404, "Document not found");
  if (!canShare(access)) return jsonError(403, "Only the owner can change sharing");

  const userId = new URL(req.url).searchParams.get("userId");
  if (!userId) return jsonError(400, "userId is required");
  await prisma.documentShare.deleteMany({ where: { documentId: id, userId } });
  return NextResponse.json({ ok: true });
}
