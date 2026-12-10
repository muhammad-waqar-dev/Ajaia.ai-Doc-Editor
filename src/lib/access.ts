/**
 * Access control for documents. Pure functions so they can be unit tested
 * without a database; every API route resolves access through here.
 */
export type ShareRole = "VIEWER" | "EDITOR";
export type Access = "owner" | "editor" | "viewer";

export type DocForAccess = {
  ownerId: string;
  shares: { userId: string; role: ShareRole }[];
};

export function resolveAccess(userId: string, doc: DocForAccess): Access | null {
  if (doc.ownerId === userId) return "owner";
  const share = doc.shares.find((s) => s.userId === userId);
  if (!share) return null;
  return share.role === "EDITOR" ? "editor" : "viewer";
}

export const canView = (a: Access | null) => a !== null;
export const canEdit = (a: Access | null) => a === "owner" || a === "editor";
export const canRename = canEdit;
export const canShare = (a: Access | null) => a === "owner";
export const canDelete = (a: Access | null) => a === "owner";
