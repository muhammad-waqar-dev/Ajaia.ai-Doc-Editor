"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { api, formatDate } from "@/lib/client-api";

type OwnedDoc = { id: string; title: string; updatedAt: string; shareCount: number };
type SharedDoc = { id: string; title: string; updatedAt: string; role: "VIEWER" | "EDITOR"; owner: { name: string; email: string } };

export default function Dashboard() {
  const [owned, setOwned] = useState<OwnedDoc[] | null>(null);
  const [shared, setShared] = useState<SharedDoc[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "create" | "upload">(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function load() {
    try {
      const r = await api<{ owned: OwnedDoc[]; shared: SharedDoc[] }>("/api/documents");
      setOwned(r.owned);
      setShared(r.shared);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createDoc() {
    setBusy("create");
    setError(null);
    try {
      const doc = await api<{ id: string }>("/api/documents", { method: "POST", body: "{}" });
      window.location.href = `/documents/${doc.id}`;
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  async function upload(file: File) {
    setBusy("upload");
    setError(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const doc = await api<{ id: string }>("/api/documents/import", { method: "POST", body: form });
      window.location.href = `/documents/${doc.id}`;
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function remove(doc: OwnedDoc) {
    if (!confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    try {
      await api(`/api/documents/${doc.id}`, { method: "DELETE" });
      setOwned((d) => d?.filter((x) => x.id !== doc.id) ?? null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Documents</h1>
            <p className="text-sm text-slate-500">Create, import, and share rich-text documents.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-right">
              <button
                onClick={() => fileInput.current?.click()}
                disabled={busy !== null}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
              >
                {busy === "upload" ? "Importing…" : "Upload file"}
              </button>
              <p className="mt-1 text-xs text-slate-500">.txt, .md, .docx · max 2 MB</p>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept=".txt,.md,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
            />
            <button
              onClick={createDoc}
              disabled={busy !== null}
              className="self-start rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {busy === "create" ? "Creating…" : "+ New document"}
            </button>
          </div>
        </div>

        {error && <p className="mb-6 rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

        <Section title="My documents" count={owned?.length}>
          {owned === null ? (
            <Empty>Loading…</Empty>
          ) : owned.length === 0 ? (
            <Empty>No documents yet. Create one or upload a file.</Empty>
          ) : (
            owned.map((d) => (
              <Row
                key={d.id}
                href={`/documents/${d.id}`}
                title={d.title}
                meta={`Edited ${formatDate(d.updatedAt)}`}
                badge={<Badge tone="blue">Owner</Badge>}
                extra={d.shareCount > 0 ? <span className="text-xs text-slate-500">Shared with {d.shareCount}</span> : null}
                onDelete={() => remove(d)}
              />
            ))
          )}
        </Section>

        <Section title="Shared with me" count={shared.length}>
          {owned !== null && shared.length === 0 ? (
            <Empty>Nothing has been shared with you yet.</Empty>
          ) : (
            shared.map((d) => (
              <Row
                key={d.id}
                href={`/documents/${d.id}`}
                title={d.title}
                meta={`Owned by ${d.owner.name} · Edited ${formatDate(d.updatedAt)}`}
                badge={<Badge tone={d.role === "EDITOR" ? "green" : "slate"}>{d.role === "EDITOR" ? "Can edit" : "View only"}</Badge>}
              />
            ))
          )}
        </Section>
      </main>
    </>
  );
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
        {title} {count !== undefined && <span className="text-slate-400">({count})</span>}
      </h2>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-4 py-6 text-sm text-slate-500">{children}</p>;
}

function Badge({ tone, children }: { tone: "blue" | "green" | "slate"; children: React.ReactNode }) {
  const cls = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    slate: "bg-slate-100 text-slate-600",
  }[tone];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}

function Row(props: {
  href: string;
  title: string;
  meta: string;
  badge: React.ReactNode;
  extra?: React.ReactNode;
  onDelete?: () => void;
}) {
  return (
    <div className="group flex items-center gap-4 px-4 py-3 hover:bg-slate-50">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-blue-50 text-blue-600">📄</span>
      <Link href={props.href} className="min-w-0 flex-1">
        <div className="truncate font-medium text-slate-900">{props.title}</div>
        <div className="truncate text-xs text-slate-500">{props.meta}</div>
      </Link>
      {props.extra}
      {props.badge}
      {props.onDelete && (
        <button
          onClick={props.onDelete}
          className="rounded px-2 py-1 text-xs text-slate-400 opacity-0 hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 focus:opacity-100"
          aria-label={`Delete ${props.title}`}
        >
          Delete
        </button>
      )}
    </div>
  );
}
