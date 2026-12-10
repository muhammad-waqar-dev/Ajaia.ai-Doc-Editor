import { z } from "zod";

export const MAX_TITLE_LENGTH = 200;
export const MAX_CONTENT_BYTES = 1_000_000;

export const titleSchema = z
  .string()
  .trim()
  .min(1, "Title cannot be empty")
  .max(MAX_TITLE_LENGTH, `Title must be at most ${MAX_TITLE_LENGTH} characters`);

/** A Tiptap/ProseMirror JSON document. We validate the envelope and size, not every node. */
export const contentSchema = z
  .object({ type: z.literal("doc"), content: z.array(z.any()).optional() })
  .passthrough()
  .refine((v) => JSON.stringify(v).length <= MAX_CONTENT_BYTES, "Document is too large (max ~1 MB)");

export const createDocumentSchema = z.object({ title: titleSchema.optional() });

export const updateDocumentSchema = z
  .object({ title: titleSchema.optional(), content: contentSchema.optional() })
  .refine((v) => v.title !== undefined || v.content !== undefined, "Nothing to update");

export const shareSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  role: z.enum(["VIEWER", "EDITOR"]).default("EDITOR"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] };

export function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Invalid request";
}
