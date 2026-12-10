import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { fileToDocument, ImportError, titleFromFilename } from "@/lib/import";

type Node = { type: string; attrs?: Record<string, unknown>; marks?: { type: string }[]; text?: string; content?: Node[] };
const types = (doc: Node) => (doc.content ?? []).map((n) => n.type);

describe("file import", () => {
  it("turns markdown headings, lists and emphasis into editor nodes", async () => {
    const md = "# Plan\n\nSome **bold** and *italic* text.\n\n- one\n- two\n\n1. first\n";
    const { title, content } = await fileToDocument("q3_plan.md", Buffer.from(md));
    expect(title).toBe("q3 plan");
    expect(types(content as Node)).toEqual(["heading", "paragraph", "bulletList", "orderedList"]);
    const para = (content as Node).content![1];
    expect(para.content!.find((n) => n.text === "bold")!.marks).toEqual([{ type: "bold" }]);
    expect(para.content!.find((n) => n.text === "italic")!.marks).toEqual([{ type: "italic" }]);
  });

  it("splits plain text into paragraphs and escapes HTML", async () => {
    const { content } = await fileToDocument("notes.txt", Buffer.from("Hello <b>world</b>\n\nSecond para"));
    const doc = content as Node;
    expect(types(doc)).toEqual(["paragraph", "paragraph"]);
    expect(doc.content![0].content![0].text).toBe("Hello <b>world</b>");
  });

  it("converts a .docx file", async () => {
    const zip = new JSZip();
    zip.file(
      "[Content_Types].xml",
      `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    );
    zip.file(
      "_rels/.rels",
      `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    );
    zip.file(
      "word/document.xml",
      `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Bold intro</w:t></w:r></w:p><w:p><w:r><w:t>Plain line</w:t></w:r></w:p></w:body></w:document>`,
    );
    const buf = await zip.generateAsync({ type: "nodebuffer" });
    const { content } = await fileToDocument("Report.docx", buf);
    const doc = content as Node;
    expect(types(doc)).toEqual(["paragraph", "paragraph"]);
    expect(doc.content![0].content![0]).toMatchObject({ text: "Bold intro", marks: [{ type: "bold" }] });
  });

  it("rejects unsupported, empty and corrupt files", async () => {
    await expect(fileToDocument("image.png", Buffer.from("x"))).rejects.toBeInstanceOf(ImportError);
    await expect(fileToDocument("empty.txt", Buffer.alloc(0))).rejects.toThrow(/empty/);
    await expect(fileToDocument("broken.docx", Buffer.from("not a zip"))).rejects.toThrow(/docx/);
  });

  it("derives a readable title from the filename", () => {
    expect(titleFromFilename("my-meeting_notes.md")).toBe("my meeting notes");
    expect(titleFromFilename(".md")).toBe("Imported document");
  });
});
