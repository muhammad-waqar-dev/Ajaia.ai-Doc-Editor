import { generateJSON } from "@tiptap/html";
import mammoth from "mammoth";
import { marked } from "marked";
import { baseExtensions } from "./editor-extensions";

export const SUPPORTED_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

export class ImportError extends Error {}

function extensionOf(filename: string) {
  const i = filename.lastIndexOf(".");
  return i === -1 ? "" : filename.slice(i).toLowerCase();
}

export function titleFromFilename(filename: string) {
  const i = filename.lastIndexOf(".");
  const base = (i >= 0 ? filename.slice(0, i) : filename).replace(/[_-]+/g, " ").trim();
  return (base || "Imported document").slice(0, 200);
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function textToHtml(text: string) {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export async function fileToHtml(filename: string, data: Buffer): Promise<string> {
  const ext = extensionOf(filename);
  if (!SUPPORTED_EXTENSIONS.includes(ext as (typeof SUPPORTED_EXTENSIONS)[number])) {
    throw new ImportError(`Unsupported file type "${ext || "none"}". Supported: ${SUPPORTED_EXTENSIONS.join(", ")}`);
  }
  if (data.byteLength > MAX_UPLOAD_BYTES) throw new ImportError("File is too large (max 2 MB)");
  if (data.byteLength === 0) throw new ImportError("File is empty");

  switch (ext) {
    case ".txt":
      return textToHtml(data.toString("utf8"));
    case ".md":
      return marked.parse(data.toString("utf8"), { async: false }) as string;
    case ".docx": {
      try {
        const { value } = await mammoth.convertToHtml({ buffer: data });
        return value;
      } catch {
        throw new ImportError("Could not read .docx file (is it a valid Word document?)");
      }
    }
  }
  throw new ImportError("Unsupported file type");
}

/** Converts a supported file into Tiptap JSON using the same schema as the editor. */
export async function fileToDocument(filename: string, data: Buffer) {
  const html = await fileToHtml(filename, data);
  const json = generateJSON(html || "<p></p>", baseExtensions);
  return { title: titleFromFilename(filename), content: json };
}
