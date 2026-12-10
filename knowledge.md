# Assessment Knowledge Base — Ajaia LLC, AI-Native Full Stack Product Engineer

Timed take-home (240 min portal timer). Build a lightweight collaborative document editor inspired by Google Docs. Goal: strongest working slice within the timebox, with sound product judgment and clear prioritization. A focused partial solution beats an overextended build.

## Required capabilities (checklist)
### 1. Document creation & editing
- [ ] Create a new document
- [ ] Rename a document
- [ ] Edit content in the browser
- [ ] Save and reopen documents
- [ ] Rich text: Bold, Italic, Underline, Headings/text size, Bulleted/numbered lists

### 2. File upload
- [ ] Upload at least one file type into the workflow (we do: .txt / .md / .docx → new editable doc)
- [ ] State supported types clearly in UI and README

### 3. Sharing
- [ ] Document owner
- [ ] Way to grant another user access
- [ ] Visible distinction between owned and shared docs
- Users may be simulated (seeded accounts / mocked auth / lightweight login)

### 4. Persistence
- [ ] Documents survive refresh
- [ ] Formatting preserved
- [ ] Shared access demonstrable

### 5. Product & engineering quality
- [ ] Clear setup & run instructions
- [ ] Working deployment reviewers can access
- [ ] Basic validation & error handling
- [ ] At least one meaningful automated test
- [ ] Short architecture note (what was prioritized and why)

### AI-native workflow note
- Which AI tools used; where AI materially sped work; what AI output was changed/rejected; how correctness, UX and reliability were verified. (Practical usage, not volume.)

### Walkthrough video (3–5 min, unlisted Loom/YouTube)
- Main user flow; what works end-to-end; what was deprioritized; key implementation decisions; how AI supported workflow.

## Deliverables (one Google Drive folder)
- [ ] Source code
- [ ] README.md (local setup & run)
- [ ] Architecture note (MD/PDF)
- [ ] AI workflow note (MD/PDF)
- [ ] SUBMISSION.md listing exactly what's included
- [ ] Live product URL
- [ ] Text file with walkthrough video URL
- [ ] Screenshots / demo GIF if setup needs extra steps
- [ ] Credentials / seeded users for reviewing sharing
- [ ] If partial: what works, what's incomplete, what's next with 2–4 more hours

## Constraints
- Keep scope intentional; depth over breadth; any stack; AI tools allowed
- Reviewers must not need to pay for anything

## Evaluation criteria
- Open-ended prompt → coherent product slice
- Full stack execution: frontend, backend, persistence, access logic
- Editing experience quality
- File upload & sharing handling
- Infra/deploy judgment, testable build
- Code clarity, maintainability, delivery discipline
- Prioritization & tradeoff awareness
- Written & verbal communication
- Mature AI use without sacrificing standards

## Optional stretch (only if core is done)
Real-time indicators · comments/suggestions · version history · export PDF/Markdown · role-based sharing permissions

## Our decisions
- Stack: Next.js (App Router) + TS + Tailwind + Tiptap + Prisma + Neon Postgres; deploy on Vercel; Vitest tests
- Auth: seeded users (alice/bob/carol @ajaia.dev, password123), JWT cookie
- Stretch chosen: viewer/editor roles + Markdown export
- Portal submission box: Markdown, max 1000 lines
