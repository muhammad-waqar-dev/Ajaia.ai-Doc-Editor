"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client-api";

type Me = { userId: string; name: string; email: string };

export function AppHeader({ children }: { children?: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    api<{ user: Me }>("/api/me").then((r) => setMe(r.user)).catch(() => {});
  }, []);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    window.location.href = "/login";
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-blue-600 text-sm text-white">A</span>
          Ajaia Docs
        </Link>
        <div className="flex flex-1 items-center gap-3 min-w-0">{children}</div>
        {me && (
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-slate-600 sm:inline" title={me.email}>
              {me.name}
            </span>
            <button onClick={logout} className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
