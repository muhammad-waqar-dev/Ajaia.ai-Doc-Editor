import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Route-level authorization test: exercises the real PATCH/DELETE handlers and share route
 * with the database and session mocked, to prove the API (not just the UI) enforces roles.
 */
const state = vi.hoisted(() => ({ currentUser: null as null | { userId: string; email: string; name: string } }));

const doc = {
  id: "doc1",
  title: "Plan",
  content: { type: "doc", content: [] },
  ownerId: "alice",
  owner: { id: "alice", name: "Alice", email: "alice@ajaia.dev" },
  shares: [
    { id: "s1", userId: "bob", role: "EDITOR", user: { id: "bob", name: "Bob", email: "bob@ajaia.dev" } },
    { id: "s2", userId: "carol", role: "VIEWER", user: { id: "carol", name: "Carol", email: "carol@ajaia.dev" } },
  ],
};

const prismaMock = vi.hoisted(() => ({
  document: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
  documentShare: { upsert: vi.fn(), findMany: vi.fn(), deleteMany: vi.fn() },
  user: { findUnique: vi.fn() },
}));

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: async () => state.currentUser }));

import { DELETE, GET, PATCH } from "@/app/api/documents/[id]/route";
import { POST as SHARE } from "@/app/api/documents/[id]/shares/route";

const ctx = { params: Promise.resolve({ id: "doc1" }) };
const as = (userId: string | null) =>
  (state.currentUser = userId ? { userId, email: `${userId}@ajaia.dev`, name: userId } : null);
const patch = (body: unknown) =>
  PATCH(new Request("http://x/api/documents/doc1", { method: "PATCH", body: JSON.stringify(body) }), ctx);

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.document.findUnique.mockResolvedValue(doc);
  prismaMock.document.update.mockResolvedValue({ id: "doc1", title: "New", updatedAt: new Date() });
});

describe("document API authorization", () => {
  it("401s when signed out", async () => {
    as(null);
    expect((await GET(new Request("http://x"), ctx)).status).toBe(401);
  });

  it("404s (not 403) for users without access, so ids cannot be probed", async () => {
    as("mallory");
    expect((await GET(new Request("http://x"), ctx)).status).toBe(404);
    expect((await patch({ title: "hack" })).status).toBe(404);
  });

  it("lets a viewer read but not edit", async () => {
    as("carol");
    const res = await GET(new Request("http://x"), ctx);
    expect(res.status).toBe(200);
    expect((await res.json()).access).toBe("viewer");
    expect((await patch({ title: "x" })).status).toBe(403);
    expect(prismaMock.document.update).not.toHaveBeenCalled();
  });

  it("lets an editor edit, but not delete or share", async () => {
    as("bob");
    expect((await patch({ title: "New" })).status).toBe(200);
    expect((await DELETE(new Request("http://x"), ctx)).status).toBe(403);
    const share = await SHARE(
      new Request("http://x", { method: "POST", body: JSON.stringify({ email: "carol@ajaia.dev" }) }),
      ctx,
    );
    expect(share.status).toBe(403);
  });

  it("validates edits from permitted users", async () => {
    as("alice");
    const res = await patch({ title: "" });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/empty/i);
  });

  it("owner can share; unknown emails and self-shares are rejected", async () => {
    as("alice");
    const req = (email: string) =>
      new Request("http://x", { method: "POST", body: JSON.stringify({ email, role: "VIEWER" }) });

    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    expect((await SHARE(req("ghost@ajaia.dev"), ctx)).status).toBe(400);

    prismaMock.user.findUnique.mockResolvedValueOnce({ id: "alice" });
    expect((await SHARE(req("alice@ajaia.dev"), ctx)).status).toBe(400);

    prismaMock.user.findUnique.mockResolvedValueOnce({ id: "dave" });
    prismaMock.documentShare.findMany.mockResolvedValueOnce([]);
    expect((await SHARE(req("dave@ajaia.dev"), ctx)).status).toBe(201);
    expect(prismaMock.documentShare.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: { documentId: "doc1", userId: "dave", role: "VIEWER" } }),
    );
  });
});
