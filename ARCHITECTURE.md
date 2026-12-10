# Architecture note

## Shape

```
Browser (React client components)
  ├─ /login                 lightweight login (seeded users)
  ├─ /                      dashboard: My documents / Shared with me, New, Upload
  └─ /documents/[id]        Tiptap editor, autosave, rename, share dialog, export
        │  fetch JSON / multipart
        ▼
Next.js route handlers (/api/*)        ← middleware redirects signed-out page views
  auth/login, auth/logout, me
  documents (list, create) · documents/[id] (get, patch, delete)
  documents/[id]/shares (list, grant/update, revoke) · documents/import
        │  every document route: getCurrentUser → loadDocumentForUser → resolveAccess → canX()
        ▼
Prisma → Postgres (Neon)
  User ─< Document (ownerId) ─< DocumentShare (userId, role VIEWER|EDITOR, unique per doc+user)
```

There is one Next.js app and one deployment target. A separate frontend and backend would have meant twice the deploy and CORS work, with nothing gained for reviewers at this scope.

## What I prioritised, and why

1. **A coherent core loop that works end to end and is deployed.** A reviewer has to be able to log in, write, and share within a minute. That's why the seeded accounts are listed on the login page, a sample document is already shared with two roles, and autosave means there's no save button to forget.
2. **Access control as a pure, tested module.** `src/lib/access.ts` maps a user and a document to `owner | editor | viewer | null`. Every route goes through it, and the UI only mirrors it. Viewers get a read-only editor, but the API still returns 403 if they write. Users without access get **404, not 403**, so document ids can't be probed. I went slightly past the minimum and added viewer/editor roles, the "role-based permissions" stretch goal, because the model barely changes and it makes the sharing demo more meaningful.
3. **Faithful formatting.** Documents are stored as **Tiptap/ProseMirror JSON in a `Json` column**, not as HTML. That's lossless, safe to render (no stored HTML to sanitise), and easy to validate. The server-side importer uses the **same extension list** as the browser editor (`src/lib/editor-extensions.ts`), so an imported file produces exactly the nodes the editor understands.
4. **Product-relevant upload.** Uploading a `.txt`, `.md` or `.docx` file creates a new editable document. This is the most common real workflow ("bring my existing notes in"). The conversion pipeline is file → HTML (mammoth for `.docx`, marked for `.md`, escaped paragraphs for `.txt`) → Tiptap JSON through `generateJSON` with the editor schema. The 2 MB limit, the type allowlist, and empty or corrupt files are all handled and reported clearly.
5. **Reliable saving.** Edits are debounced (800 ms). Only one request is in flight at a time, and changes made during a save are queued, so saves can't race or arrive out of order. A failed save keeps the pending content and retries on the next edit. Ctrl+S flushes immediately, and leaving the page with unsaved changes prompts a warning.

## Key decisions and tradeoffs

| Decision | Why | Cost |
|---|---|---|
| Postgres (Neon) instead of SQLite | Vercel's serverless filesystem is ephemeral, so SQLite data wouldn't survive there | Needs a free external DB |
| Seeded users with JWT-cookie sessions instead of OAuth or sign-up | The brief allows simulated users. This keeps the focus on sharing logic | No registration or password reset |
| Last-write-wins autosave instead of real-time CRDT collaboration | Real-time collaboration (Yjs plus a websocket server) is a project in its own right and doesn't fit serverless hosting | Two people editing at once can overwrite each other |
| Share by email with existing users only | Clear and testable. Unknown emails return a helpful 400 | No invite flow for people without an account |
| Validate the document envelope and size, not every node | Tiptap enforces the schema when it loads content. zod guards the shape and size (about 1 MB) | Hand-crafted invalid nodes are dropped by the editor rather than rejected by the API |

## Deliberately out of scope

Real-time co-editing and presence, comments and suggestions, version history, images and tables, PDF export, sign-up and password reset, and audit logs.

## With another 2–4 hours

1. Optimistic concurrency: send `updatedAt` with each save and return 409 with a "reload or overwrite" prompt. This removes silent last-write-wins.
2. Version history: store a snapshot on each save after a pause in editing, with a restore option.
3. Playwright end-to-end test of the share flow across two browser contexts.
4. Attachments on existing documents and "import into this document".
5. Rate limiting on login, and proper sign-up.
