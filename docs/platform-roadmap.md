# Chessy → End-to-End Chess Teaching & Playing Platform

Product + compliance roadmap. Target users: children (5–17) and their
parents/coaches, worldwide with focus on USA, EU, India.

---

## 1. Product vision

One PWA that takes a player from "knows how the knight moves" to "plays a
-rated game with post-game analysis", with the teaching layer (lessons,
tutor, spaced drills) and the playing layer (games vs engine, eventually
vs other players) built on the same engine and same move-history core.

Current state (what exists): canvas board, engine (iterative deepening
alpha-beta), 20+ lessons, 15 strategy drills, tutor with centipawn-loss
analysis, PGN export, PWA/offline, Cloudflare Workers deploy.

## 2. Feature roadmap

### Phase 1 — Solidify the core (4–6 weeks)
- **Game persistence**: save games (PGN + FEN checkpoints) to localStorage/
  IndexedDB; resume unfinished games; per-user local profile (name, age
  band, puzzle/game history).
- **Board themes + piece sets**: keep the glyph fallback, add SVG piece
  sets (Cburn/Merida) — removes the last platform-specific glyph quirks
  and looks professional.
- **Board interactions**: drag-and-drop in addition to tap-tap, legal-move
  hints toggle, coordinate labels toggle.
- **Accessibility pass**: full keyboard play (arrow keys + enter), ARIA
  live region for move announcements, focus outlines, reduced-motion.
- **Puzzle verification**: run every lesson FEN through a validator in CI
  (already covered by content.test.ts — extend to check uniqueness and
  difficulty ordering).

### Phase 2 — Structured curriculum (6–10 weeks)
- **Learning paths**: ordered modules (rules → checkmates → openings →
  tactics → endgames → strategy) with prerequisites and mastery
  thresholds; "spaced repetition" deck of missed puzzles.
- **Tactics trainer**: mate-in-N generator from a puzzle DB (CC BY lichess
  puzzle DB subset or self-authored), with ELO-style adaptive difficulty.
- **Post-game analysis**: every finished game auto-analysed (current eval
  worker at higher depth), annotated PGN export, "moments" timeline
  (blunders/mistakes/improvements) — reuses tutor.ts verbatim.
- **Progress dashboards for parents/coaches**: local-first, shareable via
  exported JSON/PGN (no server dependency in this phase).
- **Offline-first**: all content bundled; service worker precache covers
  lessons + puzzles; only analysis needs a device (already on-device).

### Phase 3 — Accounts + cloud sync (only after compliance gates below)
- **Auth**: passwordless (magic link / Google) with a **child account
  flow** (see §4). Sync progress, cross-device.
- **Coach tools**: assignment of lesson sets, review of student games.
- **Ranked casual play vs other users** (Phase 4): requires chat
  moderation or chat-free design (recommended: **no chat at launch**),
  matchmaking restricted to verified-age cohorts, report/block.

### Phase 4 — Community & content (last)
- Video lessons, coach-authored content, tournaments (engine-proctored),
  private clubs. Community features are the highest compliance surface;
  ship them last and behind the finished compliance stack.

## 3. Technical direction
- Keep the current stack (no-framework TS + chess.js + workers + Vite PWA).
  Introduce a thin state layer (e.g. nanostores) rather than a framework.
- Engine: keep on-device Web Workers (perfect for privacy — analysis never
  leaves the device). Consider WASM Stockfish as an opt-in "Expert"
  analysis for older users.
- Backend (Phase 3+): Cloudflare Workers + D1 + R2. Choose regions and
  configure data residency BEFORE onboarding EU users.
- CI: GitHub Actions — tsc, vitest, Playwright smoke (start game, make a
  move, PGN export), lighthouse budget, and a `wrangler versions upload`
  preview + `wrangler deploy` on main.

## 4. Child-compliance architecture (USA + EU + India)

The three regimes differ, so design to the **strictest common
denominator** and localise only where required.

| Regime | Law | Child threshold | Key obligation |
|---|---|---|---|
| USA | COPPA (+ FTC rule updates) | under 13 | verifiable parental consent before collecting personal info from a child; parental access/deletion |
| EU/EEA | GDPR Art. 8 (+ national age laws) | 13–16 (member-state specific; 16 default) | verifiable parental consent for ISS offered to a child below the national age; DPIA (children = vulnerable) |
| UK (if served) | Age Appropriate Design Code | under 18 | privacy-by-default for minors (high privacy default) |
| India | DPDP Act 2023 | under 18 (unless rules lower it) | verifiable parental consent; **no tracking, behavioural monitoring, or targeted advertising at children** |

### 4.1 The core design decision: two tiers
- **Guest mode (default, no account)**: zero personal data collected.
  Progress in localStorage only; nothing about the child is transmitted.
  This is compliant with all three regimes as-is (nothing collected),
  provided: no third-party analytics/tracker scripts, no ads, no external
  fonts, no log IP retention beyond short-lived abuse logs.
- **Account mode (opt-in)**: required before ANY cloud feature. A user who
  self-reports as below the child threshold in their jurisdiction cannot
  create an account without completed parental consent.

### 4.2 Age gate + verifiable parental consent (VPC)
1. At account creation, ask date of birth (or age band). Store the age
   band, never the full DOB, for guests; for accounts store DOB only as
   long as needed to keep computing the band.
2. If below the child threshold for the user's region (US <13, EU <16 or
   national age, India <18):
   - Block self-serve signup. Show parent flow instead.
   - **VPC methods accepted** (COPPA's enumerated list): payment card
     deposit + micro-charge-and-refund (stripe, refund immediately),
     government-ID check via anonymised vendor (Stripe Identity/K-ID,
     discard the document), video-conference check, or a delegated
     consent provider (kidsafe/PRIVO style). Do NOT rely on email
     confirmation alone — FTC treats that as insufficient; India DPDP
     also expects a stronger standard.
   - Consent record: who consented, method, timestamp, text of the
     consent notice, IP-independent evidence — retained while the child
     account lives + statutory limitation period.
3. **Cross-region routing**: apply the child threshold of the strictest
   regime the user falls into (a 15-year-old in Germany needs consent;
   the same flow serves them; an Indian 16-year-old needs consent even
   though a German 16-year-old wouldn't).

### 4.3 Data rules for child accounts (all regions)
- **Collect minimum**: first name or nickname + parent e-mail + age band.
  No photos, no school, no contacts, no precise location, no phone.
- **India DPDP hard line**: no tracking or behavioural monitoring of
  children → no recommendation personalisation that profiles the child,
  no ad-targeting of any kind (recommend: no ads at all).
- **COPPA/FTC hard line**: no third-party trackers/SDKs that collect PII;
  signed SDK contracts; no behavioural profiling for anything not
  strictly necessary for the service.
- **GDPR Art. 8 + DPIA**: run a DPIA before launch (children = Art. 35
  trigger), document it, keep lawful basis = consent (parental) for
  child accounts; provide child-readable privacy notice ("plain words"
  version) alongside the parent notice.
- **Retention & deletion**: parent can delete the child account and all
  data at any time from the dashboard; inactive child accounts purged
  after 12 months; backups purged within 30 days of deletion.
- **Parental controls**: screen/activity reports to the parent (what
  games played, no verbatim content), spend controls, contact controls.
- **Community safety (Phase 4)**: no chat at launch; if added, COPPA
  requires it to be moderable + restrictable by the parent; DSA
  obligations (report/response mechanisms, TRO compliance) and India IT
  Rules grievance officer apply once community exists.

### 4.4 Operational checklist before launch
- [ ] Privacy policy (adult) + child-friendly version, both linked in-app
- [ ] DPIA completed and signed off
- [ ] VPC flow implemented + evidence stored (test the full funnel)
- [ ] Data map: every field, every store, every processor (Cloudflare,
      Stripe, e-mail provider) with DPA in place; SCCs where relevant
- [ ] Deletion/export tooling proven (GDPR Art. 15/17 + COPPA access)
- [ ] No third-party scripts without consent-or-necessity review; CSP locked
- [ ] Cookie/tracking-free by default (PWA needs no cookie banner — keep it that way)
- [ ] COPPA safe-harbor certification (kidSAFE / iRB) — recommended, not required
- [ ] Grievance officer + response SLAs for India IT Rules once accounts exist
- [ ] Annual review: FTC COPPA rule amendments + EU member-state age changes + DPDP rules

## 5. Suggested sequencing
1. Now: Phase 1 + guest-mode compliance hardening (privacy page, no trackers, CSP).
2. Phase 2 while running COPPA-safe-harbor assessment in parallel.
3. Phase 3 only after: DPIA signed, VPC funnel tested, deletion tooling proven.
4. Phase 4 community last, chat-free or moderation-first.
