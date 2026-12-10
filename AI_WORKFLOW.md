# AI workflow note

## Tools I used

- **Claude Code (Claude Opus) in VS Code.** I used it as a pair programmer for planning, scaffolding, writing code and tests, and drafting docs, with me directing scope and reviewing the output.
- No other code generators were used. Library choices (Tiptap, Prisma, mammoth, marked, turndown) are mainstream and well documented, so I could check the generated code against their docs.

## Where AI sped up my work

- **Planning under time pressure.** I gave it the full brief and had it produce a time-boxed plan before writing any code: the stack, the data model, the API surface, a minute-by-minute budget, and which stretch goals to pick. I then saved the brief to `knowledge.md` as a checklist.
- **Boilerplate across the stack.** Route handlers, zod schemas, the Prisma schema and seed script, and Tailwind UI. This is code where the shape is obvious and typing it out is pure time cost.
- **Test scaffolding.** That includes the route-level authorization test with mocked Prisma and session, and a `.docx` fixture built in memory with JSZip, so no binary files live in the repo.

## What I changed or rejected

- **Rejected SQLite** (the "simplest" default) because Vercel's filesystem is ephemeral, so data wouldn't persist in the deployed app. I switched to Postgres on Neon.
- **Pinned Prisma 6** instead of the latest major version, which changes config and client setup. I didn't want to spend timebox minutes on migration friction.
- **Storing HTML vs JSON:** I chose ProseMirror JSON so formatting round-trips losslessly and there's no stored HTML to sanitise. I also required the server-side importer to reuse the browser editor's extension list, so imported content can't drift from the editor schema.
- **403 vs 404:** I made users with no access get 404 (not 403) so document ids can't be probed. Users with partial access (viewers) still get an explicit 403 with a clear message.
- **Autosave correctness:** I made sure saves are serialized (one in flight, later edits queued) and that a failed save keeps the pending content instead of dropping it.
- **A bug that a test caught:** `titleFromFilename(".md")` returned `".md"` as the title. The test was written from the expected behaviour, it failed, and I fixed the off-by-one (`i > 0` → `i >= 0`).
- **Environment issue:** Prisma's engine download failed behind a corporate TLS proxy. I diagnosed it and fixed it with `NODE_OPTIONS=--use-system-ca` rather than disabling TLS checks.

## How I checked correctness, UX quality and reliability

- **Type safety:** `tsc --noEmit` and `next build` must pass cleanly. One real typing issue was found and fixed (zod output vs Prisma's JSON input type).
- **Automated tests (26, Vitest):** the permission matrix, the API's enforcement of 401/403/404 and validation, file import for all three formats plus failure cases, and the request schemas. The authorization tests call the real route handlers, not just the helpers, so the server boundary is covered.
- **Manual end-to-end pass, locally and on the deployed URL**, with all three seeded users. I created a document, applied each format, renamed it, refreshed to confirm persistence, uploaded `.docx`, `.md` and `.txt` files, shared as viewer and as editor, and confirmed the read-only UI and the API rejections. I also checked the empty states, error banners, the unsupported-file message, and the save-status indicator.
- **Review:** I read every generated file before committing and kept the code small and explicit. The access logic is one 25-line module that every route uses.
