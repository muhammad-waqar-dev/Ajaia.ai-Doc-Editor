import { describe, expect, it } from "vitest";
import { shareSchema, updateDocumentSchema } from "@/lib/validation";

describe("updateDocumentSchema", () => {
  it("rejects empty / whitespace titles", () => {
    expect(updateDocumentSchema.safeParse({ title: "   " }).success).toBe(false);
  });
  it("trims titles", () => {
    const r = updateDocumentSchema.parse({ title: "  Q3 plan  " });
    expect(r.title).toBe("Q3 plan");
  });
  it("rejects content that is not a ProseMirror doc", () => {
    expect(updateDocumentSchema.safeParse({ content: { type: "paragraph" } }).success).toBe(false);
  });
  it("rejects an empty update", () => {
    expect(updateDocumentSchema.safeParse({}).success).toBe(false);
  });
  it("rejects oversized content", () => {
    const huge = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x".repeat(1_100_000) }] }] };
    expect(updateDocumentSchema.safeParse({ content: huge }).success).toBe(false);
  });
});

describe("shareSchema", () => {
  it("normalises email and defaults role to EDITOR", () => {
    expect(shareSchema.parse({ email: " Bob@Ajaia.dev " })).toEqual({ email: "bob@ajaia.dev", role: "EDITOR" });
  });
  it("rejects invalid email and role", () => {
    expect(shareSchema.safeParse({ email: "nope" }).success).toBe(false);
    expect(shareSchema.safeParse({ email: "a@b.co", role: "ADMIN" }).success).toBe(false);
  });
});
