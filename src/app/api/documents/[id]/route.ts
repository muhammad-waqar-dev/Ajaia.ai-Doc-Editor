import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { canDelete, canEdit, canView } from "@/lib/access";
import { loadDocumentForUser } from "@/lib/documents";
import { firstIssue, updateDocumentSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Not signed in");
  const { id } = await params;
  const { doc, access } = await loadDocumentForUser(id, user.userId);
  // 404 for both "missing" and "no access" so document ids can't be probed.
  if (!doc || !canView(access)) return jsonError(404, "Document not found");
  return NextResponse.json({
    id: doc.id,
    title: doc.title,
    content: doc.content,
    updatedAt: doc.updatedAt,
    owner: doc.owner,
    access,
  });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Not signed in");
  const { id } = await params;
  const { doc, access } = await loadDocumentForUser(id, user.userId);
  if (!doc || !canView(access)) return jsonError(404, "Document not found");
  if (!canEdit(access)) return jsonError(403, "You have view-only access to this document");

  const body = await req.json().catch(() => null);
  const parsed = updateDocumentSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, firstIssue(parsed.error));

  const updated = await prisma.document.update({
    where: { id },
    data: {
      title: parsed.data.title,
      content: parsed.data.content as Prisma.InputJsonValue | undefined,
    },
    select: { id: true, title: true, updatedAt: true },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Not signed in");
  const { id } = await params;
  const { doc, access } = await loadDocumentForUser(id, user.userId);
  if (!doc || !canView(access)) return jsonError(404, "Document not found");
  if (!canDelete(access)) return jsonError(403, "Only the owner can delete this document");
  await prisma.document.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
