"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client-api";

type Share = { id: string; role: "VIEWER" | "EDITOR"; user: { id: string; name: string; email: string } };

export function ShareDialog({ documentId, onClose }: { documentId: string; onClose: () => void }) {
  const [shares, setShares] = useState<Share[] | null>(null);
  const [owner, setOwner] = useState<{ name: string; email: string } | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"VIEWER" | "EDITOR">("EDITOR");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ owner: { name: string; email: string }; shares: Share[] }>(`/api/documents/${documentId}/shares`)
      .then((r) => {
        setOwner(r.owner);
        setShares(r.shares);
      })
      .catch((e) => setError(e.message));
  }, [documentId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function grant(targetEmail: string, targetRole: "VIEWER" | "EDITOR") {
    setSaving(true);
    setError(null);
    try {
      const r = await api<{ shares: Share[] }>(`/api/documents/${documentId}/shares`, {
        method: "POST",
        body: JSON.stringify({ email: targetEmail, role: targetRole }),
      });
      setShares(r.shares);
      setEmail("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function revoke(userId: string) {
    setError(null);
    try {
      await api(`/api/documents/${documentId}/shares?userId=${encodeURIComponent(userId)}`, { method: "DELETE" });
      setShares((s) => s?.filter((x) => x.user.id !== userId) ?? null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 px-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="share-title" className="text-lg font-semibold">Share document</h2>
          <button onClick={onClose} className="rounded px-2 text-slate-500 hover:bg-slate-100" aria-label="Close">✕</button>
        </div>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            grant(email, role);
          }}
        >
          <input
            type="email"
            required
            placeholder="colleague@ajaia.dev"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as "VIEWER" | "EDITOR")}
            className="rounded-md border border-slate-300 px-2 text-sm"
            aria-label="Permission"
          >
            <option value="EDITOR">Can edit</option>
            <option value="VIEWER">Can view</option>
          </select>
          <button disabled={saving} className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">
            Share
          </button>
        </form>
        <p className="mt-2 text-xs text-slate-500">Demo users: alice@, bob@, carol@ajaia.dev</p>
        {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <h3 className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-slate-500">People with access</h3>
        <ul className="divide-y divide-slate-100 text-sm">
          {owner && (
            <li className="flex items-center justify-between py-2">
              <span>
                {owner.name} <span className="text-slate-500">({owner.email})</span>
              </span>
              <span className="text-xs text-slate-500">Owner</span>
            </li>
          )}
          {shares === null && !error && <li className="py-2 text-slate-500">Loading…</li>}
          {shares?.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0 truncate">
                {s.user.name} <span className="text-slate-500">({s.user.email})</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <select
                  value={s.role}
                  onChange={(e) => grant(s.user.email, e.target.value as "VIEWER" | "EDITOR")}
                  className="rounded border border-slate-200 px-1 py-0.5 text-xs"
                  aria-label={`Permission for ${s.user.email}`}
                >
                  <option value="EDITOR">Can edit</option>
                  <option value="VIEWER">Can view</option>
                </select>
                <button onClick={() => revoke(s.user.id)} className="rounded px-2 py-0.5 text-xs text-red-600 hover:bg-red-50">
                  Remove
                </button>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
