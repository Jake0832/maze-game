// Lantern Labyrinth — shared constants: canvas, palette, level table.
export const VIEW_W = 1280;
export const VIEW_H = 720;
// Maze board area (left) and side panel (right, minimap + stats).
export const BOARD = { x: 24, y: 96, w: 884, h: 600 };
export const PANEL = { x: 928, y: 96, w: 328, h: 600 };

export const COLORS = {
  night: '#141a2e', deep: '#0d1120', panel: '#1d2745', panelEdge: '#3a4a7d',
  floor: '#2b3350', floorSeen: '#333d63', floorDark: '#1a2038',
  hedge: '#2e7d4f', hedgeTop: '#46b06e', hedgeDark: '#1d5434',
  stone: '#8d97b8', gold: '#ffc93c', amber: '#ff9f2e', cream: '#fff3d6',
  ink: '#eef1ff', muted: '#a9b4d8', red: '#ff5d6c', teal: '#3fe0c5',
  violet: '#b18cff', chalk: '#ffffff',
};

// Five gardens at dusk. Each is bigger, darker, and better guarded.
export const LEVELS = [
  { name: 'First Hedge', cols: 15, rows: 11, keys: 1, wisps: 1, traps: 2, oil: 2, shards: 4, braid: 0.10, par: 75 },
  { name: 'Twilight Turns', cols: 19, rows: 13, keys: 2, wisps: 2, traps: 4, oil: 3, shards: 6, braid: 0.08, par: 120 },
  { name: 'The Sunken Court', cols: 21, rows: 15, keys: 2, wisps: 3, traps: 6, oil: 3, shards: 8, braid: 0.07, par: 165 },
  { name: 'Wispwood Deep', cols: 25, rows: 17, keys: 3, wisps: 4, traps: 8, oil: 4, shards: 10, braid: 0.06, par: 220 },
  { name: 'The Gate of Dawn', cols: 29, rows: 19, keys: 3, wisps: 5, traps: 10, oil: 5, shards: 12, braid: 0.05, par: 290 },
];

export const PLAYER_SPEED = 3.4;      // cells per second
export const SPRINT_MULT = 1.65;
export const DASH_TIME = 0.22;
export const START_OIL = 100;         // lantern oil, drains slowly
export const OIL_DRAIN = 0.55;        // per second
export const START_CHALK = 8;
export const WISP_PENALTY = 8;        // seconds added on a wisp touch
export const TRAP_PENALTY = 5;        // seconds added on a thorn trap

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
export function ratingFor(time, par) {
  if (time <= par * 0.75) return '★★★  Lantern Master';
  if (time <= par) return '★★☆  Swift Walker';
  if (time <= par * 1.5) return '★☆☆  Hedge Wanderer';
  return '☆☆☆  Out Before Dawn';
}
