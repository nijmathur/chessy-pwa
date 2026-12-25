// Smoke test: the Stockfish lite-single build loads and self-identifies.
// (In the browser it runs as a classic Worker: new Worker('/engine/…')
// + postMessage('uci') — that interface is exercised by the review screen.)
const path = require('path');
const initEngine = require('stockfish');

const enginePath = path.join(__dirname, '..', 'node_modules/stockfish/bin/stockfish-19-lite-single.js');
initEngine(enginePath, (line) => {
  const s = String(line);
  if (s.includes('Stockfish')) {
    console.log('STOCKFISH LOADS:', s.slice(0, 60));
    process.exit(0);
  }
});

setTimeout(() => {
  console.error('FAIL: engine produced no output');
  process.exit(1);
}, 10_000);
