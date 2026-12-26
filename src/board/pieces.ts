/**
 * Vector (SVG-style) chess pieces drawn with canvas paths.
 * A flat silhouette set — no font, no external assets: the same shapes on
 * every platform. Used when the player picks "Vector" pieces in Display
 * settings; the Unicode-glyph set stays the default.
 */

type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

function addBase(p: Path2D, w1 = 28, w2 = 72): void {
  p.moveTo(w1, 78); p.lineTo(w2, 78); p.lineTo(w2, 88); p.lineTo(w1, 88); p.closePath();
}

function buildPawn(): Path2D {
  const p = new Path2D();
  p.moveTo(50, 22); p.arc(50, 34, 12, -Math.PI / 2, Math.PI * 1.5, false); p.closePath();
  p.moveTo(40, 46); p.lineTo(60, 46); p.lineTo(66, 78); p.lineTo(34, 78); p.closePath();
  addBase(p);
  return p;
}

function buildRook(): Path2D {
  const p = new Path2D();
  // merlons
  p.rect(28, 14, 12, 16); p.rect(44, 14, 12, 16); p.rect(60, 14, 12, 16);
  // slab + body
  p.rect(26, 30, 48, 10);
  p.moveTo(36, 40); p.lineTo(64, 40); p.lineTo(68, 78); p.lineTo(32, 78); p.closePath();
  addBase(p);
  return p;
}

function buildBishop(): Path2D {
  const p = new Path2D();
  p.moveTo(50, 8); p.arc(50, 12, 4, 0, Math.PI * 2); p.closePath();
  p.moveTo(50, 18); p.lineTo(62, 34); p.quadraticCurveTo(68, 48, 58, 60);
  p.lineTo(42, 60); p.quadraticCurveTo(32, 48, 38, 34); p.closePath();
  p.rect(40, 60, 20, 8);
  p.moveTo(42, 68); p.lineTo(58, 68); p.lineTo(64, 78); p.lineTo(36, 78); p.closePath();
  addBase(p);
  return p;
}

function buildKnight(): Path2D {
  const p = new Path2D();
  // horse-head silhouette facing right
  p.moveTo(32, 78);
  p.lineTo(32, 62);
  p.quadraticCurveTo(33, 48, 46, 40);
  p.lineTo(42, 32);
  p.quadraticCurveTo(42, 22, 52, 20);
  p.quadraticCurveTo(58, 8, 70, 10);
  p.quadraticCurveTo(80, 14, 78, 26);
  p.quadraticCurveTo(76, 38, 68, 44);
  p.quadraticCurveTo(64, 50, 66, 60);
  p.lineTo(68, 78);
  p.closePath();
  addBase(p);
  return p;
}

function buildQueen(): Path2D {
  const p = new Path2D();
  // crown spikes (balls)
  for (const [cx, cy] of [[22, 26], [36, 16], [50, 12], [64, 16], [78, 26]] as const) {
    p.moveTo(cx + 5, cy); p.arc(cx, cy, 5, 0, Math.PI * 2); p.closePath();
  }
  p.moveTo(20, 28); p.lineTo(30, 52); p.lineTo(50, 22); p.lineTo(70, 52); p.lineTo(80, 28);
  p.lineTo(74, 62); p.lineTo(26, 62); p.closePath();
  p.moveTo(32, 62); p.lineTo(68, 62); p.lineTo(70, 78); p.lineTo(30, 78); p.closePath();
  addBase(p);
  return p;
}

function buildKing(): Path2D {
  const p = new Path2D();
  // cross
  p.rect(47, 4, 6, 22); p.rect(40, 10, 20, 6);
  // crown body
  p.moveTo(50, 26); p.arc(50, 36, 14, -Math.PI / 2, Math.PI * 1.5, false); p.closePath();
  p.rect(30, 50, 40, 12);
  p.moveTo(32, 62); p.lineTo(68, 62); p.lineTo(70, 78); p.lineTo(30, 78); p.closePath();
  addBase(p);
  return p;
}

const BUILDERS: Record<PieceType, () => Path2D> = {
  p: buildPawn, r: buildRook, b: buildBishop, n: buildKnight, q: buildQueen, k: buildKing,
};

/**
 * Draw a vector piece centred at (cx, cy) inside a square of size `s`.
 */
export function drawVectorPiece(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, s: number,
  type: string, color: 'w' | 'b',
): void {
  const builder = BUILDERS[(type as PieceType)] ?? BUILDERS.p;
  const u = s / 100;
  ctx.save();
  ctx.translate(cx - 50 * u, cy - 50 * u);
  ctx.scale(u, u);

  const path = builder();
  ctx.fillStyle = color === 'w' ? '#FFFFFF' : '#1C1C1C';
  ctx.strokeStyle = color === 'w' ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.fill(path);
  ctx.stroke(path);

  ctx.restore();
}
