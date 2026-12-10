# Submission: Ajaia Full Stack Product Engineer assessment

**Candidate:** Muhammad Waqar
**Live app:** https://ajaia-ai-doc-editor.vercel.app
**Google Drive folder:** https://drive.google.com/drive/folders/1jGOHxgWJtjvrG8trfqovN_ZxKhur5ZhH?usp=sharing
**Source code:** https://github.com/muhammad-waqar-dev/Ajaia.ai-Doc-Editor
**Walkthrough video:** https://www.loom.com/share/1bdc56ca64e745c6b641b28e1a70ae39

## Test accounts (password `password123`)

- `alice@ajaia.dev`: owns the sample document "Welcome to Ajaia Docs"
- `bob@ajaia.dev`: editor on the sample document
- `carol@ajaia.dev`: viewer on the sample document

## What's included

| Item | Location |
|---|---|
| Source code | `src/` (app, API, components, lib), `prisma/` (schema and seed), `tests/` |
| Setup and run instructions | `README.md` |
| Architecture note | `ARCHITECTURE.md` |
| AI workflow note | `AI_WORKFLOW.md` |
| This file | `SUBMISSION.md` |
| Walkthrough video URL | `VIDEO_URL.txt` |
| Automated tests | `tests/*.test.ts` (run with `npm test`) |
| Environment template | `.env.example` |
| Assignment brief and checklist I worked from | `knowledge.md` |

## Status

**Working end to end**
- Login with seeded users, and sign out
- Create, rename, edit, autosave, reopen and delete documents
- Rich text: bold, italic, underline, strikethrough, H1–H3, bulleted and numbered lists, quotes, code blocks, undo and redo
- Upload `.txt`, `.md` or `.docx` (up to 2 MB) to create a new editable document
- Share by email as *Can edit* or *Can view*, change roles, and remove access. The dashboard separates owned and shared documents.
- The server enforces roles (403 when a viewer writes, 404 for users without access)
- Persistence in Postgres. Formatting is stored losslessly as ProseMirror JSON.
- Export to Markdown (stretch goal)

**Intentionally not built:** real-time co-editing and presence, comments, version history, images and tables, sign-up and password reset.

**Known limitation:** saving is last-write-wins. If two editors work on a document at the same time, one can overwrite the other.

**Next with 2–4 more hours:** optimistic concurrency (409 on a stale `updatedAt`), version history with restore, a Playwright end-to-end test of the share flow, and attachments on existing documents.
