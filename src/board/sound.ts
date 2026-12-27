// Synthesized board sounds — WebAudio oscillators, no asset files.
// Volume kept low and gentle (children's app).

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    ctx = ctx ?? new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

function blip(freq: number, durMs: number, type: OscillatorType = 'sine', gain = 0.08): void {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + durMs / 1000);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + durMs / 1000);
}

let enabled = true;
export function setSoundEnabled(on: boolean): void { enabled = on; }
export function isSoundEnabled(): boolean { return enabled; }

export function playMove(): void { if (enabled) blip(660, 60); }
export function playCapture(): void { if (enabled) blip(330, 90, 'square', 0.06); }
export function playCheck(): void { if (enabled) blip(880, 120, 'triangle', 0.07); }
export function playGameEnd(win: boolean): void {
  if (!enabled) return;
  if (win) { blip(660, 120); setTimeout(() => blip(880, 200), 140); }
  else { blip(440, 120); setTimeout(() => blip(330, 200), 140); }
}

/** Board theme presets — square colours only. */
export interface BoardTheme { name: string; light: string; dark: string }
export const BOARD_THEMES: BoardTheme[] = [
  { name: 'Classic', light: '#F0D9B5', dark: '#B58863' },
  { name: 'Emerald', light: '#EEE8D5', dark: '#4C7A4C' },
  { name: 'Slate',   light: '#DEE3E6', dark: '#788A94' },
];

const THEME_KEY = 'chessy-theme';
export function getThemeIndex(): number {
  const i = parseInt(localStorage.getItem(THEME_KEY) ?? '0');
  return i >= 0 && i < BOARD_THEMES.length ? i : 0;
}
export function setThemeIndex(i: number): void {
  localStorage.setItem(THEME_KEY, String(i));
}
export function currentTheme(): BoardTheme {
  return BOARD_THEMES[getThemeIndex()];
}

// ── Piece style preference ────────────────────────────────────────────────────
const PIECE_KEY = 'chessy-pieces';
export function getPieceStyle(): 'glyph' | 'vector' {
  return localStorage.getItem(PIECE_KEY) === 'vector' ? 'vector' : 'glyph';
}
export function setPieceStyle(style: 'glyph' | 'vector'): void {
  localStorage.setItem(PIECE_KEY, style);
}

// ── Kid-friendly wording preference ──────────────────────────────────────────
const KID_WORDS_KEY = 'chessy-kid-words';
export function getKidWords(): boolean {
  try { return localStorage.getItem(KID_WORDS_KEY) === '1'; } catch { return false; }
}
export function setKidWords(on: boolean): void {
  try { localStorage.setItem(KID_WORDS_KEY, on ? '1' : '0'); } catch { /* ignore */ }
}
