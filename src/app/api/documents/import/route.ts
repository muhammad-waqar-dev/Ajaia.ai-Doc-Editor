import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { fileToDocument, ImportError, MAX_UPLOAD_BYTES } from "@/lib/import";

export const runtime = "nodejs";

/** Upload a .txt / .md / .docx file and turn it into a new editable document owned by the caller. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Not signed in");

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") return jsonError(400, "Attach a file in the 'file' field");
  if (file.size > MAX_UPLOAD_BYTES) return jsonError(413, "File is too large (max 2 MB)");

  try {
    const { title, content } = await fileToDocument(file.name, Buffer.from(await file.arrayBuffer()));
    const doc = await prisma.document.create({
      data: { title, content, ownerId: user.userId },
      select: { id: true, title: true },
    });
    return NextResponse.json(doc, { status: 201 });
  } catch (e) {
    if (e instanceof ImportError) return jsonError(400, e.message);
    console.error("import failed", e);
    return jsonError(500, "Import failed");
  }
}
