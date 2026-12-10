import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { createDocumentSchema, EMPTY_DOC, firstIssue } from "@/lib/validation";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Not signed in");

  const [owned, shared] = await Promise.all([
    prisma.document.findMany({
      where: { ownerId: user.userId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, updatedAt: true, _count: { select: { shares: true } } },
    }),
    prisma.documentShare.findMany({
      where: { userId: user.userId },
      orderBy: { document: { updatedAt: "desc" } },
      select: {
        role: true,
        document: {
          select: { id: true, title: true, updatedAt: true, owner: { select: { name: true, email: true } } },
        },
      },
    }),
  ]);

  return NextResponse.json({
    owned: owned.map((d) => ({ id: d.id, title: d.title, updatedAt: d.updatedAt, shareCount: d._count.shares })),
    shared: shared.map((s) => ({ ...s.document, role: s.role })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Not signed in");
  const body = await req.json().catch(() => ({}));
  const parsed = createDocumentSchema.safeParse(body ?? {});
  if (!parsed.success) return jsonError(400, firstIssue(parsed.error));

  const doc = await prisma.document.create({
    data: { title: parsed.data.title ?? "Untitled document", content: EMPTY_DOC, ownerId: user.userId },
    select: { id: true, title: true },
  });
  return NextResponse.json(doc, { status: 201 });
}
