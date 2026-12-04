# DAU Pulse: Handoff & Status

_Last updated: 2026-12-04. Branch: `rebuild/v1`, draft PR #1._

This file is for whoever picks the project up next: you later, a teammate, or an AI assistant. Read it first. It says why things are the way they are, what state they're in, and what to do next.

Related docs:
- [ProjectDocumentation.md](ProjectDocumentation.md): architecture, data model and rules in detail.
- [Deployment.md](Deployment.md): how to put it in production, and the go-live checklist.
- [ModelSelection.md](ModelSelection.md): why Gemini, the alternatives (Jev, SetFit, MuRIL…), and when to revisit.
- [../README.md](../README.md): quick start and commands.

---

## 1. What we're building and why

**Problem:** campus complaints are scattered across class reps, emails and WhatsApp groups. Nobody owns them, duplicates pile up, and students never hear back.

**Goal:** a service the college can actually run. Students report in their own words, each report reaches the team that fixes it, duplicates are grouped, every issue has an owner and a deadline, and students are told what was done.

**Key insight behind the redesign:** the hard part is accountability and closing the loop, not the AI. So the AI only extracts information and code makes the decisions. Students confirm duplicates themselves ("Yes, same problem"), and nothing is merged silently.

## 2. How we got here (decision log)

| Date | Decision | Reason |
|---|---|---|
| 2026-11-18 | Rebuild instead of patching the buildathon prototype (`main`) | The prototype kept the whole DB in one Redis key (lost writes under load), had no auth (ragging reports were public), and an unauthenticated webhook |
| 2026-11-18 | **Processing core first, channel later**; web first, WhatsApp later as a thin adapter | User's call: "the underlying processing … is the real deal". WhatsApp also needs Meta business verification and paid templates |
| 2026-11-18 | **Google Workspace SSO** | The college already uses Google Workspace; this gives verified students, abuse control and anonymous-but-accountable reports |
| 2026-11-18 | **Gemini for v1** classification; decision models (Jev) and small trained models (SetFit/MuRIL) deferred | No labelled data yet; Hinglish input; tiny volume. Revisit with the eval harness once there is real data. See ModelSelection.md |
| 2026-11-20 | Postgres + pgvector via Drizzle; **PGlite** (embedded Postgres) for local dev and tests | No Docker needed; tests run real SQL. Production uses any Postgres with pgvector (Neon, Supabase, college server) |
| 2026-11-20 | Auth.js (`next-auth@5.0.0-beta.32`) with JWT sessions, plus a dev-only email login | No auth tables needed; the user is reloaded from the DB on every request so role changes apply instantly |
| 2026-11-20 | Taxonomy organised by **who fixes it** (Estate, IT, Hostel Office, Mess…), not by committee names | Routing has to reach the people who act. Still a placeholder, see §6 |
| 2026-11-20 | Sensitive = AI flag **OR** keyword tripwire **OR** student picks Grievance; visible only to the Grievance committee (not admins) | A missed ragging report costs far more than a false alarm |
| 2026-12-04 | **When the AI is down, the student must answer "Is this about how a person is treating you or someone else?"** Yes sends it to the grievance committee. Unclassified reports stay **off the board and out of matching** until the backfill classifies them (`issues.awaiting_ai`) | On fresh held-out messages the keywords alone caught only **1/13** sensitive reports. Raw text can also name other people |
| 2026-12-04 | The grievance category always means sensitive (`aiSaysSensitive()`) | The eval caught the model picking "grievance" without setting `isSensitive` |
| 2026-12-04 | Duplicate thresholds `strongMatch 0.91`, `possibleMatch 0.85` | Measured on 2,098 pairs; see §3 |
| 2026-12-05 | **Taxonomy aligned with the SBG's 8 student committees** (sbg.dau.ac.in/clubs-committees): Hostel Management, Cafeteria Management, Tech Support, Academic, Student Placement Cell, Sports, Cultural, Annual Festival; "Other" goes to the SBG. **Hostel repairs now go to the HMC**, as its own description says it reports and follows up hostel maintenance. Institute offices (Estate outside hostels, Security, Medical Centre, Grievance & Anti-Ragging) cover what no committee does | The user pointed to the SBG site as the source of truth for committees. This supersedes the 2026-11-20 "who fixes it" placeholder |
| 2026-12-05 | Committee addresses from the SBG site are **suggestions only** (shown on the People page), never seeded as live email targets. Demo data uses `example.com` and refuses to run with SMTP | So that test or demo data can never email real committees or students |

## 3. Current state

**Built and working** (all on `rebuild/v1`):
- Student flow: write the problem → AI suggests category and place → similar open issues shown → "same problem" or new → tracking page. Also the campus board with "Me too", and My reports.
- Staff: team queue (views, filters, search, deadlines, urgency), issue page (status with a note to students, assign, internal notes, reclassify / mark sensitive, merge duplicates).
- Admin: triage view, people & roles, team email addresses, email log.
- Email outbox with retries; daily digest + escalation of overdue issues; `/api/health`.
- **AI backfill:** reports filed while Gemini was down get their title, summary and embedding filled in later (runs after submits and from the cron routes).
- Graceful degradation: if every model fails, the student picks the category and nothing is lost.
- Scripts: `eval`, `export:labels`, `demo:load`, `db:*`.

**Verified:**
- 71 tests pass (`npm test`), plus typecheck, lint and `next build`.
- In a browser (2026-11-20): dev sign-in, a report submitted while the AI was down, a staff status change, emails reaching the outbox, and backfill turning Hinglish into "Wi-Fi down in Hostel B" with an English summary.
- **Full eval, 2026-12-04** (`npm run eval`): 121 messages = 96 original + 25 new held-out (`fixtures/eval/heldout.jsonl`). **All answered by `gemini-2.5-flash`, 0 errors** (free tier, paced at 9 rpm).

| Measure | Result |
|---|---|
| Category routed to the right team | **97.5%** (118/121); original set 99%, held-out 92% |
| Subcategory / place | 97.8% / 96.9% |
| Sensitive reports caught (AI or keywords) | **23/23**, AI alone 23/23 (held-out 13/13) |
| Keywords alone, **held-out, before tuning** | **1/13**: the honest number for the keyword safety net |
| False alarms (sent to the committee) | 2/98 (a cafeteria fight; "placement cell forcing us to attend a webinar") |
| Confidence | 87 answers at ≥ 0.95, 98.9% correct; triage rarely triggers (0.8%) |
| Latency | p50 2.3 s, **p95 15.8 s** (retries when Gemini is overloaded) |
| Duplicates | 0.91 → 100% precision / 52% recall; 0.85 → 65% / 98% (44 true pairs in 2,098) |

  Mistakes and what was done about them:
  - The model picked "grievance" without flagging the report sensitive: fixed in code (`aiSaysSensitive`).
  - It inferred places that weren't stated (course code → Academic Block, counsellor → Medical Centre, a hostel curfew rule → Girls' Hostel): the prompt was tightened.
  - A cockroach in the cafeteria kitchen went to Housekeeping instead of Mess: the team descriptions were clarified.
  - Those two changes were re-checked on a targeted subset of 48 messages, primary model only: the place inferences and the kitchen case are fixed; place accuracy 97.7%. The 4 errors in that run were Gemini overload (503/504) and one rate limit (429); the app's fallback chain would have retried them.
  - Gemini is **not fully deterministic** even at temperature 0. "Is there a counsellor? I've been feeling really stressed" was flagged sensitive in one run and not the other. Over-flagging is the safe direction, but counselling requests really belong with the Medical Centre (see backlog).

- **Browser check, 2026-12-04, real Gemini, demo data** (issue #3):
  - The demo load grouped duplicates across languages: English + Hinglish Hostel B Wi-Fi reports, Gujarati + English Hostel C water reports.
  - "internet is dead in H-B, cant even open moodle" was offered both Hostel B Wi-Fi issues. "Yes, same problem" took DP-1034 to 4 reporters.
  - Mess food got no Wi-Fi suggestion, and Wi-Fi in the library was not matched to Hostel B.
  - Staff side: the queue showed urgency and an overdue badge, and merging DP-1001 into DP-1034 worked.
  - **Two bugs found and fixed:**
    - The staff "possible duplicates" panel used a hard-coded 0.80 cutoff, which offered the portal-login issue as a duplicate of Wi-Fi at 80%. It now uses the measured thresholds and the same-place rule.
    - Merging an older issue into a newer one left the newer one flagged as a duplicate of **itself**.

    Both are covered by tests.

**Keyword tripwire, after 2026-12-04:** the rules were broadened (unwanted touching, fear of retaliation, image-based blackmail, identity teasing, indirect self-harm phrasing, Hinglish and Gujarati). They now catch 13/13 on the held-out set, **but that set was used to tune them**, so it no longer measures anything. **The next honest measurement needs a new batch, ideally written by someone other than whoever wrote the rules.** The real protection is the AI (23/23) plus the student question when the AI is down.

**Not yet verified:**
- Real-world accuracy: every message so far is synthetic. Re-run the eval on `npm run export:labels` output after launch.
- A second, independently written held-out set for sensitive reports.

**Decisions for the college surfaced by testing** (add to issue #6/#7 discussions):
- **Hostel-wide Wi-Fi outages reach urgency 5** (a 4-hour deadline): medium severity + affects many + time-sensitive + 3 or more reporters. That's the same level as safety issues. Fine, or should the formula cap non-safety issues at 4? (`src/core/urgency.ts`)
- **Merged issues keep the earliest report's deadline,** so merging can make an issue instantly overdue. This is deliberate (merging can't be used to reset the clock), but staff should know.
- **Stress or counselling requests** sometimes get flagged sensitive and go to the grievance committee. Should mental-health requests go to a confidential counselling queue instead?

## 4. Do this next (in order)

Done on 2026-12-04: the full eval (#2), held-out sensitive examples (#4), and the browser check of duplicate suggestions (#3; results in the issue). What's left before launch:

1. **Get a paid Gemini key** from a college-owned Google Cloud project (#5). Free tier: about 10 requests/min, a small daily cap, and prompts may be used by Google. Then run `npm run eval -- --rpm 0 --strict` against it.
2. **A second held-out batch written by someone else:** 20–30 sensitive and borderline messages, measured once before anyone touches the rules. Put it in a new file, e.g. `fixtures/eval/heldout-2.jsonl`, and run `npm run eval -- --file fixtures/eval/heldout-2.jsonl`.
3. Work through the **go-live checklist** in [Deployment.md](Deployment.md) with the administration (§6; issues #6–#8).
4. **Decide on the PR:** mark #1 ready for review, then merge it only once the Vercel production environment is configured (#8). Merging replaces what the live demo serves.

**Eval tips:**
- `--model gemini-2.5-flash` evaluates one model with no fallbacks.
- `--file a.jsonl,b.jsonl` evaluates several files.
- `--limit 20` runs a quick smoke test.
- Results go to `.data/eval/`.

Later, roughly by value:
- Let staff edit an issue's title and summary.
- A confidential counselling queue (Medical Centre) for stress and mental-health requests, separate from the grievance committee.
- Analytics page (by team and month, time to resolve).
- Photo attachments.
- WhatsApp adapter (plan in ProjectDocumentation.md §4).
- Model bake-off once about 15–20 real labelled reports per subcategory exist (`npm run export:labels`).

## 5. Gotchas (things that cost time)

- **Two env files:** `.env` has an **invalid** Gemini key; the valid one is in `.env.local`. Next.js and the scripts give `.env.local` priority. Don't commit either; both are gitignored.
- **Gemini free tier:** about 10 requests/min per model and a small daily cap. `gemini-3.x` models often return 503 "high demand". The classifier falls back through `GEMINI_MODELS` in order.
- `gemini-2.5-flash-lite` is **retired for new users** (404). The defaults use `gemini-3.1-flash-lite` instead.
- The `@google/genai` v3 SDK defaults to API v1, where JSON mode fails. We pass `apiVersion: 'v1beta'`.
- `gemini-embedding-2` returns **one** embedding for several inputs; we use `gemini-embedding-001`, which batches. Embeddings have a **separate quota** from classification, so one can fail while the other works.
- **PGlite allows one process at a time.** Stop `npm run dev` before `npm run demo:load`, `db:seed` or `export:labels` against the local DB (`./.data/pglite`).
- PGlite's pgvector lives in the separate package `@electric-sql/pglite-pgvector`, and PGlite takes `new PGlite({ dataDir, extensions })` (an options object).
- Next 16 removed `next lint`; we run `eslint .` directly. Turbopack is the default.
- `next-auth` v5 is still a beta (pinned to `5.0.0-beta.32`). JWT type augmentation goes in `@auth/core/jwt`.
- Vercel Hobby only allows daily crons. On a paid plan, run `/api/cron/outbox` every 10 minutes (email retries + AI backfill).
- Tests freeze the clock at real "now"; DB defaults use the DB clock (see the comment in the outbox test).
- **DP numbers can jump by about 32** after the dev server is killed. Postgres pre-allocates sequence values, and an unclean stop skips them. Gaps are harmless.
- `npm run eval` loads the rules and prompt when it starts. Code edited during a run doesn't affect that run.
- In `tests/helpers.ts`, the `FakeClassifier` rules match in order, so put specific rules before broad ones like `/food|mess/`.

## 6. Open questions for the college (they block launch, not code)

1. **Taxonomy:** the student-committee side is now based on the SBG site (2026-12-05). Still to confirm:
   - **Institute offices** for what no committee covers: who handles repairs outside hostels (Estate?), security, the medical centre, grievances / anti-ragging / ICC.
   - **Whether each committee wants to receive DAU Pulse email** at its public address.
   - **The real building and hostel names** students use. The SBG site lists none, so `locationSeeds` is still a placeholder.

   Edit `src/config/taxonomy.ts`, then run `npm run db:seed`.
2. **Grievance committee:** who's on it, how anonymous reports are handled, and whether admins should ever see sensitive issues (currently: no).
3. **Accounts the college must own:** Google Cloud project (OAuth client + paid Gemini key), Postgres host, app host and domain, an SMTP mailbox like `pulse@dau.ac.in`.
4. **Sponsor:** someone in administration (Dean of Students / Registrar) who requires teams to use the queue.

## 7. Running it locally (short)

```bash
npm install
cp .env.example .env.local      # put GEMINI_API_KEY in; AUTH_DEV_LOGIN=true; ADMIN_EMAILS=admin@dau.ac.in
npm run demo:load               # optional demo users + reports (uses Gemini, slow on free tier)
npm run dev                     # http://localhost:3000 → "Developer login"
npm run check                   # typecheck + lint + tests
```

## 8. Resuming with an AI assistant

Paste something like:

> Read docs/HANDOFF.md, docs/ProjectDocumentation.md and docs/ModelSelection.md in this repo. We're on branch `rebuild/v1`. Continue from "Do this next" in HANDOFF.md. Run `npm run check` first to confirm everything is green.

Keep this file updated whenever something important changes (decisions, status, gotchas).
