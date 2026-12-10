# Ajaia Docs: a lightweight collaborative document editor

A small full-stack editor inspired by Google Docs. You can create, edit, import, share and export rich-text documents, with an owner / editor / viewer access model enforced on the server.

**Live app:** https://ajaia-ai-doc-editor.vercel.app

## Demo accounts

All demo accounts use the password **`password123`**. On the login page you can click an email to fill in the form.

| Email | Role in the seeded "Welcome to Ajaia Docs" document |
|---|---|
| alice@ajaia.dev | Owner (can edit, share, delete) |
| bob@ajaia.dev | Editor (can edit, cannot share or delete) |
| carol@ajaia.dev | Viewer (read-only) |

**Suggested review flow:**
1. Sign in as Alice. Create a document, format it, and rename it.
2. Upload a `.docx` or `.md` file.
3. Open **Share** and add `carol@ajaia.dev` as *Can view*.
4. Sign out, then sign in as Carol. The document appears under **Shared with me** and opens read-only.

## Features

- **Documents:** create, rename (click the title), edit, delete (owner only), and reopen. Autosave runs 0.8 s after you stop typing, and Ctrl/Cmd+S saves straight away. A status indicator shows *Saving… / Saved / Unsaved changes / Save failed*, and the browser warns you before you leave a page with unsaved changes.
- **Rich text (Tiptap):** bold, italic, underline, strikethrough, H1–H3, bulleted and numbered lists, quotes, code blocks, and undo/redo. Content is stored as ProseMirror JSON, so formatting comes back exactly as saved.
- **File upload:** **`.txt`, `.md` and `.docx` files up to 2 MB** become a new editable document that you own. Headings, lists, bold and italic are kept. Images, tables, comments and tracked changes in `.docx` files are not imported. Other file types are rejected with a clear message.
- **Sharing:** the owner shares by email with *Can edit* or *Can view*, and can change a person's role or remove them. The dashboard splits **My documents** from **Shared with me** and shows role badges. Editors can't share or delete. Viewers get a read-only editor, and the API returns 403 if they try to write.
- **Export:** download any document as Markdown.
- **Auth:** a lightweight email/password login against seeded users. The session is an HTTP-only signed JWT cookie.

## Tech stack

Next.js 15 (App Router, route handlers) · TypeScript · Tailwind CSS 4 · Tiptap 2 · Prisma 6 · PostgreSQL (Neon) · zod · Vitest · Vercel

## Run locally

Prerequisites: Node 20 or later and a Postgres database. A free [Neon](https://neon.tech) database works, and so does a local Postgres.

```bash
npm install
cp .env.example .env        # then set DATABASE_URL and SESSION_SECRET
npm run setup               # prisma db push + seed demo users and sample doc
npm run dev                 # http://localhost:3000
```

Other scripts:

| Command | Purpose |
|---|---|
| `npm test` | Run the Vitest suite (26 tests; no database needed) |
| `npm run build` | Production build (runs `prisma generate`) |
| `npm run db:seed` | Re-seed the demo users. Safe to re-run. |

> If you're behind a corporate TLS proxy and Prisma fails to download its engine, run commands with `NODE_OPTIONS=--use-system-ca`.

## Deploy (Vercel + Neon, both free)

1. Create a Neon project and copy its connection string.
2. Run `vercel` and set the `DATABASE_URL` and `SESSION_SECRET` environment variables.
3. Run `vercel --prod`.
4. Run `npm run setup` once against the production `DATABASE_URL` to create the tables and seed the demo data.

## Tests

`tests/` covers the parts where a bug would matter most:
- `access.test.ts`: the owner/editor/viewer/stranger permission matrix.
- `documents-api.test.ts`: calls the real route handlers with Prisma and the session mocked. It checks that the API itself enforces roles: 401 when signed out, 404 for users without access, 403 when a viewer edits or an editor shares or deletes, and the validation errors for sharing.
- `import.test.ts`: `.md`, `.txt` and `.docx` files (the `.docx` is generated in the test) convert to the expected editor nodes and marks, and unsupported, empty and corrupt files are rejected.
- `validation.test.ts`: request schemas for titles, content size and shape, and share emails and roles.

## Project docs

- [ARCHITECTURE.md](ARCHITECTURE.md): design, what I prioritised, and the tradeoffs
- [AI_WORKFLOW.md](AI_WORKFLOW.md): how I used AI tools
- [SUBMISSION.md](SUBMISSION.md): what's included in the submission
