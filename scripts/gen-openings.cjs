// Convert the Grandmaster's Codex openings data into a typed TS module.
// Validates every strategy/counter line plays through with chess.js first.
const fs = require('fs');
const path = require('path');
const { Chess } = require(path.join(__dirname, '..', 'node_modules', 'chess.js'));
const O = require('/tmp/openings-arr.js');

let errors = 0;
for (const o of O) {
  try {
    let c = new Chess();
    for (const m of o.strategyMoves) c.move({ from: m.from, to: m.to, promotion: m.promotion });
    let c2 = new Chess();
    for (const m of o.counterMoves) c2.move({ from: m.from, to: m.to, promotion: m.promotion });
  } catch (e) {
    errors++;
    console.log('INVALID:', o.id, e.message.slice(0, 90));
  }
}
if (errors > 0) { console.error('ABORT: invalid lines present'); process.exit(1); }
console.log('all', O.length, 'opening lines validated');

const out =
  '// Opening + counter curriculum (authored content from the Grandmaster Codex site).\n' +
  '// Each entry: strategy line (move-by-move with comments) + the counter line + a quiz prompt.\n' +
  'export interface OpeningMove { from: string; to: string; san: string; comment: string; }\n' +
  'export interface Opening {\n' +
  '  id: string; rank: number; name: string; popularity: number; side: string;\n' +
  '  movesStr: string; summary: string; coreIdea: string; traps: string; goldenRule: string;\n' +
  '  strategyIntro: string; strategyMoves: OpeningMove[];\n' +
  '  counterIntro: string; counterMoves: OpeningMove[];\n' +
  '  quizPly: number; quizPrompt: string; quizHint: string;\n' +
  '}\n' +
  'export const OPENINGS: Opening[] = ' + JSON.stringify(O, null, 1) + ';\n';

const dest = path.join(__dirname, '..', 'src', 'curriculum', 'openings.data.ts');
fs.writeFileSync(dest, out);
console.log('written', out.length, 'bytes');
