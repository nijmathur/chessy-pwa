// Lichess cross-check: run our win%-curve classifier against Lichess's own
// cloud-eval numbers on 10 real games (Morphy, 1848–1866), and verify our
// formulas reproduce the Lichess-documented ones exactly.
//
// Usage:  node scripts/lichess-compare.mts [path/to/games.pgn]
// Needs network (lichess.org/api/cloud-eval). Not part of CI.
//
// What it checks:
//   1. cpToWinPercent() == the Lichess win-probability curve
//      (50 + 50 * (2/(1+e^(-0.00368208*cp)) - 1))
//   2. classification labels from our 10%/20%/30% drop thresholds agree
//      with a direct re-implementation of Lichess's documented rules on the
//      same cloud evals
//   3. coverage: how many plies of the 10 games have both evals in the
//      Lichess cloud database, so the check is meaningful

import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { cpToWinPercent, classifyByDrop, moveAccuracy } from '../src/engine/winprob.ts';

const PGN = process.argv[2] ?? new URL('./fixtures/morphy-10.pgn', import.meta.url).pathname;
const API = 'https://lichess.org/api/cloud-eval';
const THROTTLE_MS = 260;

// ── Lichess reference implementations (from lichess.org's published code) ──
const lichessWinPercent = (cp: number): number =>
  50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
const lichessClassify = (before: number, after: number): string => {
  const drop = (before - after) / 100;
  if (drop >= 0.30) return 'blunder';
  if (drop >= 0.20) return 'mistake';
  if (drop >= 0.10) return 'inaccuracy';
  return drop > 0.005 ? 'good' : 'best';
};

interface Game { headers: Record<string, string>; sans: string[] }

function parseGames(text: string): Game[] {
  const chunks = text.replace(/\r\n/g, '\n').split(/\n\n(?=\[Event )/);
  const out: Game[] = [];
  for (const chunk of chunks) {
    if (!chunk.trim()) continue;
    const headers: Record<string, string> = {};
    for (const m of chunk.matchAll(/^\[(\w+) "(.*)"\]$/gm)) headers[m[1]] = m[2];
    const body = chunk.split(/\n\n/).slice(1).join(' ');
    const movetext = body
      .replace(/\{[^}]*\}/g, ' ')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\d+\.(\.\.)?/g, ' ')
      .replace(/[0-9]-(0|1|2)|1\/2-1\/2|\*/g, ' ');
    const sans = movetext.split(/\s+/).filter(Boolean)
      .filter(t => /^[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?[+#]?$/.test(t) || t === 'O-O' || t === 'O-O-O');
    out.push({ headers, sans });
  }
  return out;
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const evalCache = new Map<string, number | null>();

async function cloudCp(fen: string): Promise<number | null> {
  if (evalCache.has(fen)) return evalCache.get(fen)!;
  await sleep(THROTTLE_MS);
  let cp: number | null = null;
  try {
    const res = await fetch(`${API}?fen=${encodeURIComponent(fen)}&multiPv=1`);
    if (res.ok) {
      const j = await res.json();
      cp = typeof j?.pvs?.[0]?.cp === 'number' ? j.pvs[0].cp : null;
    }
  } catch { cp = null; }
  evalCache.set(fen, cp);
  return cp;
}

const games = parseGames(readFileSync(PGN, 'utf8'));

const labelCounts: Record<string, number> = { best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };
let plies = 0, positions = 0, hits = 0, comparable = 0, formulaMismatches = 0, labelMismatches = 0;
const accuracies: number[] = [];
const examples: string[] = [];

for (const g of games) {
  const chess = new Chess();
  let prevCp: number | null = null as number | null;
  let prevFen: string | null = null;
  let prevTurn: 'w' | 'b' = 'w';
  for (const san of g.sans) {
    plies++;
    const turn = chess.turn();
    const fen = chess.fen();
    const cpBefore = await cloudCp(fen);
    positions++;
    if (cpBefore !== null) hits++;
    chess.move(san);
    const fenAfter = chess.fen();
    const cpAfter = await cloudCp(fenAfter);

    if (cpBefore !== null && cpAfter !== null) {
      comparable++;
      // mover-relative win% (white POV cp → mover POV)
      const wb = cpBefore / 100, wa = cpAfter / 100;
      const beforeMover = turn === 'w' ? cpToWinPercent(cpBefore) : 100 - cpToWinPercent(cpBefore);
      const afterMover = turn === 'w' ? cpToWinPercent(cpAfter) : 100 - cpToWinPercent(cpAfter);
      void wb; void wa;
      // formula identity check on the raw white-POV numbers
      if (Math.abs(cpToWinPercent(cpBefore) - lichessWinPercent(cpBefore)) > 1e-9) formulaMismatches++;
      if (Math.abs(cpToWinPercent(cpAfter) - lichessWinPercent(cpAfter)) > 1e-9) formulaMismatches++;
      const ours = classifyByDrop(beforeMover, afterMover);
      const theirs = lichessClassify(beforeMover, afterMover);
      if (ours !== theirs) labelMismatches++;
      labelCounts[ours]++;
      accuracies.push(moveAccuracy(beforeMover, afterMover));
      if (ours === 'blunder' && examples.length < 5) {
        examples.push(`${g.headers.White?.trim()}–${g.headers.Black?.trim()} ${g.headers.Date}: ${san} → blunder (cp ${cpBefore}→${cpAfter}, win ${beforeMover.toFixed(1)}%→${afterMover.toFixed(1)}%, mover ${turn})`);
      }
    }
    prevCp = cpAfter; prevFen = fenAfter; prevTurn = turn;
  }
  void prevCp; void prevFen; void prevTurn;
}

const avgAcc = accuracies.length ? accuracies.reduce((a, b) => a + b, 0) / accuracies.length : 0;

console.log('=== Lichess cloud-eval cross-check ===');
console.log(`games:            ${games.length}`);
console.log(`plies walked:     ${plies}`);
console.log(`positions asked:  ${positions} (cloud-eval data for ${hits})`);
console.log(`comparable plies: ${comparable} (eval before AND after in cloud DB)`);
console.log(`formula mismatches vs Lichess curve: ${formulaMismatches}`);
console.log(`label mismatches vs Lichess rules:   ${labelMismatches}`);
console.log(`label distribution: ${JSON.stringify(labelCounts)}`);
console.log(`avg accuracy (lichess formula): ${avgAcc.toFixed(1)}%`);
if (examples.length) {
  console.log('blunder examples:');
  for (const e of examples) console.log('  ' + e);
}
if (formulaMismatches > 0 || labelMismatches > 0) process.exit(1);
