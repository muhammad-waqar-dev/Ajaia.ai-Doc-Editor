"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import Placeholder from "@tiptap/extension-placeholder";
import { AppHeader } from "@/components/AppHeader";
import { Toolbar } from "@/components/Toolbar";
import { ShareDialog } from "@/components/ShareDialog";
import { baseExtensions } from "@/lib/editor-extensions";
import { api, formatDate } from "@/lib/client-api";
import { htmlToMarkdown } from "@/lib/markdown";

type Access = "owner" | "editor" | "viewer";
type Doc = {
  id: string;
  title: string;
  content: JSONContent;
  updatedAt: string;
  access: Access;
  owner: { name: string; email: string };
};
type SaveState = "saved" | "dirty" | "saving" | "error";

const AUTOSAVE_MS = 800;

export default function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    api<Doc>(`/api/documents/${id}`).then(setDoc).catch((e) => setLoadError(e.message));
  }, [id]);

  if (loadError) {
    return (
      <>
        <AppHeader />
        <main className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="text-xl font-semibold">{loadError}</h1>
          <p className="mt-2 text-slate-500">It may have been deleted, or you don&apos;t have access.</p>
          <Link href="/" className="mt-6 inline-block text-blue-700 hover:underline">← Back to documents</Link>
        </main>
      </>
    );
  }
  if (!doc) {
    return (
      <>
        <AppHeader />
        <p className="py-16 text-center text-slate-500">Loading document…</p>
      </>
    );
  }
  return <DocumentEditor doc={doc} />;
}

function DocumentEditor({ doc }: { doc: Doc }) {
  const editable = doc.access !== "viewer";
  const [title, setTitle] = useState(doc.title);
  const [savedTitle, setSavedTitle] = useState(doc.title);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState(doc.updatedAt);
  const [shareOpen, setShareOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<JSONContent | null>(null);
  const inFlight = useRef(false);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (inFlight.current || !pending.current) return;
    const content = pending.current;
    pending.current = null;
    inFlight.current = true;
    setSaveState("saving");
    try {
      const r = await api<{ updatedAt: string }>(`/api/documents/${doc.id}`, {
        method: "PATCH",
        body: JSON.stringify({ content }),
      });
      setLastSaved(r.updatedAt);
      setSaveError(null);
      setSaveState(pending.current ? "dirty" : "saved");
    } catch (e) {
      // Keep the unsaved content so the next edit (or retry) sends it.
      pending.current = pending.current ?? content;
      setSaveError((e as Error).message);
      setSaveState("error");
    } finally {
      inFlight.current = false;
      if (pending.current && !timer.current) timer.current = setTimeout(flush, AUTOSAVE_MS);
    }
  }, [doc.id]);

  const editor = useEditor({
    extensions: [...baseExtensions, Placeholder.configure({ placeholder: "Start writing…" })],
    content: doc.content,
    editable,
    immediatelyRender: false,
    editorProps: { attributes: { class: "doc-content", "aria-label": "Document body" } },
    onUpdate: ({ editor }) => {
      pending.current = editor.getJSON();
      setSaveState("dirty");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, AUTOSAVE_MS);
    },
  });

  // Ctrl/Cmd+S saves immediately; warn before leaving with unsaved changes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        flush();
      }
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (pending.current || inFlight.current) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [flush]);

  async function saveTitle() {
    const next = title.trim();
    if (!next) {
      setTitle(savedTitle);
      return;
    }
    if (next === savedTitle) return;
    try {
      const r = await api<{ title: string; updatedAt: string }>(`/api/documents/${doc.id}`, {
        method: "PATCH",
        body: JSON.stringify({ title: next }),
      });
      setSavedTitle(r.title);
      setTitle(r.title);
      setLastSaved(r.updatedAt);
      setSaveError(null);
    } catch (e) {
      setSaveError((e as Error).message);
      setTitle(savedTitle);
    }
  }

  function exportMarkdown() {
    if (!editor) return;
    const md = `# ${savedTitle}\n\n${htmlToMarkdown(editor.getHTML())}\n`;
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), {
      href: url,
      download: `${savedTitle.replace(/[^\w\- ]+/g, "").trim() || "document"}.md`,
    });
    a.click();
    URL.revokeObjectURL(url);
  }

  const status =
    !editable ? "View only" :
    saveState === "saving" ? "Saving…" :
    saveState === "dirty" ? "Unsaved changes" :
    saveState === "error" ? "Save failed — retrying on next edit" :
    `Saved · ${formatDate(lastSaved)}`;

  return (
    <>
      <AppHeader>
        <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">← Docs</Link>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveTitle}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          readOnly={!editable}
          maxLength={200}
          aria-label="Document title"
          className="min-w-0 flex-1 truncate rounded px-2 py-1 text-base font-medium hover:bg-slate-100 focus:bg-white focus:outline focus:outline-blue-400 read-only:hover:bg-transparent"
        />
        <span
          className={`hidden whitespace-nowrap text-xs md:inline ${saveState === "error" ? "text-red-600" : "text-slate-500"}`}
          aria-live="polite"
        >
          {status}
        </span>
        <button onClick={exportMarkdown} className="whitespace-nowrap rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50">
          Export .md
        </button>
        {doc.access === "owner" ? (
          <button onClick={() => setShareOpen(true)} className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700">
            Share
          </button>
        ) : (
          <span className="whitespace-nowrap rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600" title={`Owned by ${doc.owner.email}`}>
            {doc.access === "editor" ? "Can edit" : "View only"} · {doc.owner.name}
          </span>
        )}
      </AppHeader>

      <main className="mx-auto max-w-4xl px-4 py-6">
        {saveError && <p className="mb-4 rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">{saveError}</p>}
        {!editable && (
          <p className="mb-4 rounded-md bg-amber-50 px-4 py-2 text-sm text-amber-800">
            You have view-only access. Ask {doc.owner.name} for edit access.
          </p>
        )}
        {editor && editable && (
          <div className="sticky top-16 z-10 mb-4">
            <Toolbar editor={editor} />
          </div>
        )}
        <article className="rounded-xl border border-slate-200 bg-white px-8 py-10 shadow-sm sm:px-14">
          <EditorContent editor={editor} />
        </article>
      </main>

      {shareOpen && <ShareDialog documentId={doc.id} onClose={() => setShareOpen(false)} />}
    </>
  );
}
