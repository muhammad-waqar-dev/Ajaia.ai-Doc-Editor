"use client";

import type { Editor } from "@tiptap/react";

type Btn = { label: string; title: string; active?: boolean; onClick: () => void; className?: string };

export function Toolbar({ editor }: { editor: Editor }) {
  const groups: Btn[][] = [
    [
      { label: "↶", title: "Undo (Ctrl+Z)", onClick: () => editor.chain().focus().undo().run() },
      { label: "↷", title: "Redo (Ctrl+Shift+Z)", onClick: () => editor.chain().focus().redo().run() },
    ],
    [
      { label: "Normal", title: "Normal text", active: editor.isActive("paragraph"), onClick: () => editor.chain().focus().setParagraph().run() },
      ...([1, 2, 3] as const).map((level) => ({
        label: `H${level}`,
        title: `Heading ${level}`,
        active: editor.isActive("heading", { level }),
        onClick: () => editor.chain().focus().toggleHeading({ level }).run(),
      })),
    ],
    [
      { label: "B", title: "Bold (Ctrl+B)", className: "font-bold", active: editor.isActive("bold"), onClick: () => editor.chain().focus().toggleBold().run() },
      { label: "I", title: "Italic (Ctrl+I)", className: "italic", active: editor.isActive("italic"), onClick: () => editor.chain().focus().toggleItalic().run() },
      { label: "U", title: "Underline (Ctrl+U)", className: "underline", active: editor.isActive("underline"), onClick: () => editor.chain().focus().toggleUnderline().run() },
      { label: "S", title: "Strikethrough", className: "line-through", active: editor.isActive("strike"), onClick: () => editor.chain().focus().toggleStrike().run() },
    ],
    [
      { label: "• List", title: "Bulleted list", active: editor.isActive("bulletList"), onClick: () => editor.chain().focus().toggleBulletList().run() },
      { label: "1. List", title: "Numbered list", active: editor.isActive("orderedList"), onClick: () => editor.chain().focus().toggleOrderedList().run() },
      { label: "❝", title: "Quote", active: editor.isActive("blockquote"), onClick: () => editor.chain().focus().toggleBlockquote().run() },
      { label: "</>", title: "Code block", active: editor.isActive("codeBlock"), onClick: () => editor.chain().focus().toggleCodeBlock().run() },
    ],
  ];

  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
      {groups.map((group, i) => (
        <div key={i} className="flex items-center gap-0.5 border-r border-slate-200 pr-1 last:border-r-0">
          {group.map((b) => (
            <button
              key={b.title}
              type="button"
              title={b.title}
              aria-label={b.title}
              aria-pressed={b.active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={b.onClick}
              className={`min-w-8 rounded px-2 py-1 text-sm ${b.className ?? ""} ${
                b.active ? "bg-blue-100 text-blue-800" : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
