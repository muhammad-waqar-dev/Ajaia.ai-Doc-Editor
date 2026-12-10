import { prisma } from "./db";
import { resolveAccess, type Access } from "./access";

/** Loads a document with its shares and resolves the caller's access. */
export async function loadDocumentForUser(id: string, userId: string) {
  const doc = await prisma.document.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      shares: { include: { user: { select: { id: true, name: true, email: true } } } },
    },
  });
  if (!doc) return { doc: null, access: null as Access | null };
  return { doc, access: resolveAccess(userId, doc) };
}
