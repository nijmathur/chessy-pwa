# Chessy → Offline-First Chess Learning & Playing Platform (Beginner → 1500)

Product + technical + compliance roadmap.

**Hard constraints (product principles):**
1. **Zero server-side code, forever** — everything runs on-device; the
   Cloudflare Workers deploy is a *static file host* (assets only).
   There will never be accounts, cloud storage or account storage.
   **Privacy is the core non-negotiable: we know nothing about our
   users, and we plan to keep it that way.** See docs/PRIVACY.md and
   docs/TERMS.md (linked from the app's start screen).
2. **Installable PWA, fully offline** — iOS (Add to Home Screen) and
   Android (TWA/PWA). After first load + pack download, the app works
   in airplane mode.
3. **Teaching-first** — every game ends in a learning moment, not just
   a score.

---

## 1. What "beginner → 1500" actually means

Decompose the rating span into what *changes* in a player's skill.
Evidence base: lower-rated games are decided overwhelmingly by tactics
(hanging pieces, missed short mates) — so the curriculum is tactics-heavy
below ~1200 and only adds calculation/positional depth near 1500.

| Band | Rating | Skills to build |
|---|---|---|
| L0 | new / <400 | piece movement, board coordinates, check vs mate vs stalemate, "capturing = good" |
| L1 | 400–800 | stop hanging pieces (see checks/captures/threats of the opponent), basic mates (KQ, KR, ladder), simple 2-ply tactics |
| L2 | 800–1100 | core tactics: fork, pin, skewer, discovered attack, removal of defender; counting; must-know endgames (rook+king basics, pawn races) |
| L3 | 1100–1300 | multi-move calculation (2–3 plies deep), candidate-moves discipline, trade evaluation, pawn-structure basics, opening *principles* (center, development, king safety) over theory |
| L4 | 1300–1500 | positional play (outposts, weak squares, bad pieces), exchanges with a plan, technique: converting winning positions, longer tactical combinations, a tiny 2-variant opening repertoire |

The platform's job at each band: **diagnose** (placement + ongoing),
**train** (deliberate practice), **correct** (blunder review with
explanations), and **confirm** (calibrated play vs engine levels).

## 2. Training science → platform design principles

What the evidence supports, and what each finding means for Chessy:

1. **Deliberate practice beats playing games** — a large Chess.com study
   (N = 44,213, longitudinal, time-stamped) found practice activities
   improve rapid rating ≈ **3.6× more per hour** than playing games
   (≈3.1 pts/h vs ≈0.9 pts/h). → *Design:* the home screen leads with
   training, not "Play"; games are framed as practice application with a
   fixed review step afterwards.
2. **The Steps Method (Stappenmethode, Brunia & van Wijgerden)** — the
   de-facto standard structured curriculum for chess education: small
   graded steps, each mixing instruction + many small exercises, then
   workbook testing. → *Design:* the curriculum in §5 is modelled as
   steps with prerequisites and mastery gates, not a free lesson list.
3. **The Woodpecker Method (Smith & Tikkanen)** — solving the *same*
   tactics set repeatedly in cycles until patterns are instant.
   Observational platform data (120k attempts) shows accuracy ↑ ~10 pts
   and time ↓ ~21% between cycles 1→2 (survivorship-biased, but the
   pattern-recognition rationale is solid cognitive science — chunk
   automatization). → *Design:* "Woodpecker sets": ~30 themed puzzles
   solved in timed cycles 1→3 with per-cycle stats. Core of the L2+
   training loop.
4. **Spaced repetition (Anki/FSRS)** — the most robust learning-technology
   finding; Chessable's MoveTrainer is built on it. → *Design:* every
   failed puzzle/blunder becomes a **card** scheduled by FSRS (open
   algorithm, runs client-side); "due" cards surface in daily training.
5. **Retrieval practice & immediate feedback** — solving (retrieving) with
   instant, specific feedback beats re-reading. → *Design:* puzzles
   require physically playing the moves on the board (no multiple
   choice); feedback = the tutor explanation engine, immediately.
   Interleaving (mixing themes) beats blocked practice for retention —
   daily sessions mix themes by default.
6. **Blunder-check habit (Heisman's "real chess" checklist)** — before
   every move: check/capture/threat scan. → *Design:* a trainable
   pre-move ritual: in "Discipline mode" the player must *tag the
   opponent's threat* before moving; correct tagging is scored.
7. **Blunder re-training** — the fastest rating gains below 1500 come
   from eliminating one's own recurring blunders. → *Design:* every
   analysed game feeds the **Blunder Gym**: re-solve your own blunder
   positions later (they become SRS cards tagged by mistake type).

## 3. Engine & analysis architecture (offline)

### 3.1 Two engines, two jobs
- **Play engine (existing, keep):** the custom minimax/alpha-beta in
  `src/engine/` is small (KBs), instant-start, good enough for
  Beginner–Medium play and tutor depth-2 checks. Zero cost to the
  offline bundle.
- **Analysis engine (new): Stockfish WASM.** Use the `stockfish` npm
  package's **lite single-threaded WASM build**: ~1–2 MB engine, no
  SharedArrayBuffer, no COOP/COEP headers needed, runs in a Web Worker
  even on iOS Safari. With the NNUE file (~40 MB, optional pack) it is
  far beyond 1500-level analysis at depth 12–18. The multi-threaded
  full build (~94 MB, needs cross-origin isolation) is explicitly
  avoided: it complicates PWA caching and iOS storage for no practical
  gain at our analysis depths.

### 3.2 Analysis pack (on-demand, offline)
- The app shell stays small (<300 KB). Stockfish + NNUE ship as an
  **"Analysis Pack"** downloaded once from the static host into the
  Cache API (not localStorage), with visible size + progress UI and
  "download on Wi-Fi" defaults. Deleting is always possible;
  re-download too.
- Playing strengths: use UCI `Skill Level` / `UCI_LimitStrength` to
  scale Stockfish from ~800 to ~2500 for "Play vs Stockfish"; keep the
  custom engine as the zero-download default for beginners ("instant
  engine") with an upgrade prompt once they clear L2.

### 3.3 Blunder classification (Lichess semantics)
Do **not** use raw centipawn thresholds — a 0.3 pawn drop is nothing in
a +9 position and everything at 0.0. Convert engine cp (or mate scores)
to a **win probability** with the standard logistic curve and classify
by Win% drop for the mover, thresholds matched to Lichess's public
behaviour (inaccuracy ≈ 10–20% drop, mistake ≈ 20–30%, blunder > 30%).
Depth 14–18 per position is ample for ≤1500 review; a "quick review"
preset (depth 10) keeps a 40-move game under ~2–3 minutes on a
mid-range phone.

## 4. Teachable moments — the explanation engine

Stockfish says *what*; it does not say *why*, and "why" is where
learning happens. Build the explanation as a deterministic taxonomy over
concrete position features (extends the existing `src/engine/tutor.ts` +
`explain.ts`), evaluated on both the played move and the best move:

1. **Material**: hanging piece? winning a capture? trapped piece?
   (exchange resolution on the target square)
2. **Mate**: mate now / mate threat created / mate threat averted
3. **Tactics**: fork (≥2 attacked pieces), pin, skewer, discovered
   attack, removal of the defender, double attack king+piece
   (attackers/set from `chess.attackers`, already used in tutor.ts)
4. **King safety**: exposed king, castling rights lost, pawn shield broken
5. **Positional**: knight on rim, rook inactive, undeveloped minor,
   centre control gained/lost, pawn structure (isolated/doubled) —
   the opening tips in tutor.ts generalise to full-game moments
6. **Tempo/plan**: developing move vs passive retreat; trade good vs
   bad (who benefits from simplification)

Output format per moment (the "teachable moment" card):
> **What happened** (plain words) → **Why it mattered** (what the better
> move buys, quantified: "wins a fork; the queen also stops …") →
> **The habit** (one-line rule: "Before moving, ask: what does my
> opponent threaten?") → **Practice** (one-click: add 2 similar
> positions to today's drills).

Explanations are generated on-device, deterministic, localisable, and
child-safe by construction (§7).

## 5. Learning curriculum (replaces the flat lesson list)

A skill-tree of **Steps** (Steps-Method inspired) inside 6 tracks, each
with instruction cards → interactive board exercises → mastery gate:

- **T1 Rules & Board** (L0): movement, check/mate/stalemate, castling,
  en passant, promotion — most of the current 20+ lessons live here.
- **T2 Seeing the Board** (L1): hanging pieces ("is it defended?"),
  capture sequences (counting), the checks/captures/threats ritual,
  basic mates vs engine (KQ, ladder rook+rook, then KR).
- **T3 Tactics Core** (L2): the six weapon patterns (fork, pin, skewer,
  discovered, double attack, removal of defender) — each taught then
  drilled via Woodpecker sets.
- **T4 Calculation** (L3): candidate moves, "checks, captures, threats"
  for *your side*, 2–3 ply forced sequences, trade evaluation (material
  × activity), Discipline-mode habit training.
- **T5 Endgames** (L2–L4): key squares & opposition, pawn endings,
  Lucena/Philidor (late L4), practical fortress-lite.
- **T6 Openings & Strategy** (L3–L4): principles → a 2-variant repertoire
  (e.g. Italian as White; Caro-Kann/Scandinavian as Black) taught as
  *ideas* + model games, no theory dumps; mini-plans per opening.

**Daily session** (the habit loop): due SRS cards → one Woodpecker cycle
or tactic set → optionally one game → auto review (teachable moments) →
Blunder Gym cards from that review. 10–20 min is a complete session.

**Placement**: a 12-position adaptive calibration sets the starting step
and seeds a local puzzle rating (Glicko-style, updated per result and
calibrated against engine-level game results).

## 6. Technical plan (no-server PWA)

- **Storage**: IndexedDB for progress (curriculum state, SRS cards,
  puzzle results, game archive with PGN), Cache API for app shell +
  engine/puzzle packs. Export/import = JSON file (+ PGN collection).
- **Service worker**: precache app shell + curriculum JSON; lazy caches:
  `analysis-pack` (Stockfish wasm + NNUE), `puzzle-pack-<band>`, piece-set
  SVGs. Budgets: shell <300 KB, analysis pack ~45 MB, puzzle packs
  1–3 MB each. iOS quirk: storage of non-installed web tabs is
  evictable → detect installed-mode and hint "install to keep your
  packs"; re-download is always possible.
- **PWA**: manifest is already good (standalone, maskable icons). Add:
  iOS splash set, WASM streaming compile; vite-plugin-pwa
  `autoUpdate` already handles updates.
- **Workers**: analysis worker (Stockfish, one instance, UCI protocol),
  puzzle timing/stats worker; everything else stays main-thread.
- **CI/CD (static only)**: existing flow — tsc, vitest, build,
  `wrangler deploy` on push to main; add a Playwright offline test
  (load, go offline, play + analyse a game) and a size-budget check on
  the app shell.
- **Risks**: iOS storage eviction (mitigate: install hint + packs),
  Stockfish wasm perf on older iOS (spike first — Phase 0),
  SRS over-engineering (ship an interval-ladder first, full FSRS later).

## 7. Privacy & compliance (USA + EU + India)

**Zero-collection is permanent, not a phase.** There are no accounts and
there will be no accounts, no cloud sync, no sign-in — this is a product
principle, not a milestone. Privacy by not-knowing: the app cannot leak
what it never received.

The no-server constraint makes compliance *structurally trivial*: guest
mode with zero data collection satisfies COPPA (US <13), GDPR Art. 8 (EU,
13–16 by member state) and the DPDP Act 2023 (India <18) without any
consent flow — nothing is collected, ever. The strictest regime (India:
no tracking of anyone under 18) is honoured by the platform's own
principles.

Rules adopted platform-wide (verified in CI — see §9):
- **No analytics, no ads, no third-party trackers, no external fonts** —
  also covers DPDP's no-tracking-of-children hard line.
- Pack downloads are plain static GETs of content — no personal data.
- The in-app Privacy Promise (start screen → "Privacy · Terms") states
  the zero-collection guarantee in plain words; the full documents are
  docs/PRIVACY.md and docs/TERMS.md.
- A repo hygiene CI gate keeps personal data, secrets and credentials
  out of the public repository (§9), and commit identities use GitHub
  noreply addresses, not personal e-mails.

If this constraint is ever consciously revisited (accounts, cloud
sync), that is a *new product decision* requiring the full compliance
architecture from the previous roadmap revision: verifiable parental
consent (COPPA-enumerated methods — card deposit, anonymised ID vendor,
video check; email alone is insufficient), a DPIA before launch (GDPR
Art. 35), parental deletion tooling, data processor DPAs, child-readable
notices, and COPPA safe-harbor certification (kidSAFE / iRB) as
recommended practice.

## 8. Phased roadmap

### Phase 0 — Feasibility spikes (1 week)
- [ ] Stockfish lite wasm in a Vite worker on iOS Safari + Android
      Chrome: analyse a 40-ply game at depth 12; measure time/battery.
      *(Desktop Chromium verified — 32 plies in ~4s. Real iOS/Android
      device pass still open.)*
- [x] Engine offline delivery: wasm precached by the service worker
      (1.8MB) — superseded the separate "pack download" plan.
- [x] Win%-curve classification sanity-checked against Lichess on 10
      famous games (10 Morphy games, scripts/lichess-compare.mts against
      the lichess cloud-eval API: 270 cloud hits, 266 comparable plies,
      0 formula mismatches, 0 label mismatches — avg accuracy 88.0%).

### Phase 1 — Analysis & teachable moments (2–4 weeks)
- [x] Game review screen: move list + eval bar + per-move classification
      (by Win% drop) + accuracy score.
- [x] Explanation engine v1: material, mate, fork/pin/skewer/discovered,
      king safety, development — reusing tutor.ts features.
- [x] Teachable-moment cards from every review; PGN export with NAGs +
      comments.
- [x] Play vs Stockfish (UCI_Elo 800–2100) as opt-in alongside the
      instant custom engine.
- *Acceptance*: a game played offline can be reviewed offline with
  explanations; a 40-move game reviews in ≤3 min on a mid-range phone.

### Phase 2 — Learning core rebuild (4–8 weeks)
- [x] Step/skill-tree data model + mastery gates (6 steps across 3
      tracks; soft gates — locked steps show 🔒 with a hint but stay
      openable; mastery = every puzzle in the step at SRS stage ≥ 2).
- [x] Puzzle engine: themed sets (38 puzzles) + Woodpecker cycles (in
      step practice: repeat the whole set, timed, beat your best) +
      solve-on-board interaction.
- [x] FSRS-style scheduler (stability/difficulty model; legacy cards
      migrate from stage) + daily-session screen.
- [x] Placement test + local puzzle rating (Elo-lite, band anchors
      850/1100/1400).
- [x] Blunder Gym: own blunders → SRS cards (with an in-app explainer
      on the Daily Training screen and the review screen).
- *Acceptance*: a new player is placed in ~5 min and has a complete
  daily loop for their band.

### Phase 3 — Depth to 1500 (6–10 weeks)
- [x] T4 calculation training: 🧮 Calculation sprint (5 band-2/3
      puzzles, 60 s each) + Discipline mode (threat-tagging ritual).
- [x] T5 endgame track: 8 endgame puzzles in a dedicated step
      (cut-off, king approach, pawn race, rook-to-7th, rook behind pawn,
      promotion) — usable, still modest.
- [x] T6 opening-ideas track: 18 openings + counters + memory drill,
      repertoire stars (★ My repertoire), and 2 annotated model games
      (The Opera Game, Legal's Mate) as a stepper.
- [x] Explanation engine v2 (positional) + FSRS-style scheduler.
- [x] Progress dashboard: puzzle rating, rating-trajectory chart,
      per-theme accuracy table, blunder-type heatmap (from review
      momentTags), recent reviews, JSON export + print/PDF.
- *Acceptance*: curriculum covers L0→L4 with gates calibrated so
  completing T4–T6 corresponds to ~1400–1500 play.

### Phase 4 — Polish & distribution (2–4 weeks)
- [x] SVG piece sets + board themes; sounds; haptics (navigator.vibrate
      on answer: short buzz correct, triple buzz wrong).
- [x] Accessibility: keyboard play; aria-live announcements on status /
      feedback elements; canvas role=img + label.
- [x] Offline Playwright CI; install UX (iOS hint in-app).
- [x] §7 compliance items: privacy promise + terms in-app and in docs,
      erase-all-data control, build stamp.

## 9. Public-repo hygiene (enforced in CI)

The repository is public, so personal data and secrets never get checked
in — enforced automatically:

- **`scripts/check-repo-hygiene.sh`** (runs in CI + as a local
  pre-commit hook via `git config core.hooksPath hooks`):
  scans every tracked file for e-mail addresses, private keys, cloud
  provider keys, tokens and JWTs (generated lockfiles are excluded from
  the e-mail scan only — npm registry maintainer emails there are
  third-party public metadata), fails on credential-looking tracked
  files, and warns when the last commit was authored without a GitHub
  noreply address.
- **`.github/workflows/ci.yml`**: hygiene check → typecheck → tests →
  build on every push/PR. Deploys stay with the existing Cloudflare
  Workers Builds integration (CI is read-only).
- **Commit identity rule**: all commits to this public repo use
  `ID+username@users.noreply.github.com`, never a personal e-mail.
- Re-cleanliness notes: the check is *tree-wide*; rewriting *history* to
  remove an already-published personal e-mail is a separate,
  deliberate operation (`git filter-repo` + force-push) that needs its
  own explicit approval because it invalidates existing clones.

---

## Status snapshot (updated after the final implementation pass)

**Done and verified:**
- Offline Stockfish 19 Lite WASM; win%-based classification (Lichess
  semantics); review screen (accuracy, teachable moments, annotated PGN);
  games archived; Play vs Stockfish (UCI_Elo 800-2100)
- Daily Training: SRS, 33 validated puzzles (theme-checked), placement
  test (L1-L3), Blunder Gym, deliberate Next-puzzle pacing, stale-card
  sanitizer, due-count + progress labels
- Learn Chess: lessons, 18 openings with counters + quiz + memory drill
  ("Practice the line"), 15 strategy drills
- Progress dashboard, review summaries persisted, explanation engine v2
  (material, mate, fork/pin/skewer/discovered, king safety, saving an
  attacked piece, attacking the queen, open file, centralisation, space)
- Display settings: 3 board themes + Classic glyph / Vector piece sets
  (canvas paths, no font dependency); sounds; keyboard play
- Discipline mode (threat-tagging), erase-all-data control, privacy
  promise + terms, repo hygiene CI, build-stamp diagnostics
- Playwright offline E2E in CI (preload → offline → reload → play vs
  AI offline); service worker precaches the wasm engine

**Still open (what is genuinely left):**
- Real-device pass: iOS Safari / installed PWA on an iPhone (Android Chrome
  verified through real phone testing; the roadmap checkbox stays open
  for iOS)
- Blunder-type heatmap only learns from reviews done since momentTags was
  added (older saved reviews carry no tag counts)
- Evergreen: puzzle library (50 now) can keep growing by theme

**Explanation depth (was open, now done):** whatWentWrong now names the
concrete attackers and defenders of a hanging piece, notes when a piece
was already attacked before the move ("ignored the threat"), and scans
for a win that went begging — a free piece (≥ minor) or a fork worth at
least a rook — with the move that would have won it.

## 10. Post-roadmap: learner-driven features (no accounts, all offline)

Implemented after real-phone testing and use-case brainstorming:
- **Local profiles** — "accounts without accounts": a name + emoji per profile
  in localStorage, each profile gets its own IndexedDB (chessy, chessy-<id>).
  Switch on the start screen; erase-all-data wipes every profile database.
- **Game history + PGN import** — every archived game listed (date, players,
  result, accuracy, review / delete); paste a PGN or pick a .pgn file to
  import one or many games (white/black choice) and review them offline.
- **Daily goal + streak** — 3 answers/day goal with a progress bar; streak
  counts consecutive days; start button shows today's count.
- **Free practice** — endless random puzzles that do not touch cards, rating,
  theme stats or the schedule (the "kid wants more" loop).
- **Interactive review** — "🎯 Try it" on a moment: play the position on the
  board and find the best move yourself; "▶ Play from here" starts a free
  game from that position (game screen accepts a starting FEN).
- **Kid-friendly wording** — Display option swapping review explanations for
  short one-liners (every reason now carries a `short` text).
- **Backup / restore** — one JSON bundle (games, cards, profile) download or
  restore (replaces current profile); plus a best-effort
  `navigator.storage.persist()` request so the browser is less likely to
  evict IndexedDB.
- **Arcade** — unlockable mini-games for kids: 🃏 Piece Memory (3 puzzles) and
  🐴 Knight Hop (10 puzzles), best scores kept in localStorage.
- **Adaptive level system** — puzzle-difficulty estimates (`learning/skill.ts`:
  band base + motif + branching factor), skill map per theme
  (strong/ok/weak/unseen), estimated playing strength
  (`≈ puzzle rating − 150`, labelled a rough internal estimate), an adaptive
  6-question placement staircase that seeds the local rating, Daily Training
  picks unseen puzzles nearest that rating, Learn path unlocks T2/T3 steps for
  high-rated players and shows the level banner, openings screen shows a
  beginner tip, Progress shows the estimate and a "focus next" weakest theme.
