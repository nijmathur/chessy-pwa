// Copy the Stockfish lite single-threaded engine into public/engine/.
// It's a 1.8MB wasm — perfect for the app shell + SW precache, no NNUE,
// no SharedArrayBuffer, works on iOS Safari.
const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'node_modules', 'stockfish', 'bin');
const outDir = path.join(__dirname, '..', 'public', 'engine');
fs.mkdirSync(outDir, { recursive: true });

for (const f of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) {
  fs.copyFileSync(path.join(srcDir, f), path.join(outDir, f));
}
console.log('engine copied to public/engine/');
