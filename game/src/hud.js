// HUD (big timer / steps / keys / score), side panel, and the title,
// pause, level-complete and game-complete screens.
import { VIEW_W, VIEW_H, PANEL, LEVELS, COLORS, formatTime, ratingFor } from './config.js';
import { roundRect } from './render.js';
import { drawMinimap } from './minimap.js';

function text(ctx, str, x, y, size, color, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function statBox(ctx, x, y, w, label, value, color) {
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, y, w, 62, 12); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 62, 12); ctx.stroke();
  text(ctx, label, x + w / 2, y + 16, 15, COLORS.muted, 'center', 700);
  text(ctx, value, x + w / 2, y + 42, 30, color, 'center', 900);
}

export function drawHud(ctx, state, t) {
  const level = LEVELS[state.levelIndex];
  // Top bar: title left, the run counted big in the middle.
  ctx.fillStyle = 'rgba(13,17,32,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 84);
  text(ctx, '🏮 LANTERN LABYRINTH', 24, 30, 30, COLORS.cream, 'left', 900);
  text(ctx, `Level ${state.levelIndex + 1}/${LEVELS.length} · ${level.name}`, 24, 62, 19, COLORS.muted);
  statBox(ctx, 470, 11, 150, '⏱ TIME', formatTime(state.time), COLORS.cream);
  statBox(ctx, 632, 11, 130, '👣 STEPS', String(state.steps), COLORS.cream);
  statBox(ctx, 774, 11, 150, '🔑 KEYS', `${state.keysGot} / ${state.maze.keys.length}`,
    state.keysGot >= state.maze.keys.length ? COLORS.teal : COLORS.gold);
  statBox(ctx, 936, 11, 150, '⭐ SCORE', String(state.score), COLORS.gold);
  statBox(ctx, 1098, 11, 158, '✏️ CHALK', String(state.chalk), COLORS.ink);

  // Side panel: minimap on top, lantern + objective below.
  ctx.fillStyle = 'rgba(20,26,46,0.92)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16); ctx.stroke();
  drawMinimap(ctx, state, { x: PANEL.x + 16, y: PANEL.y + 40, w: PANEL.w - 32, h: 238 }, t);

  const px = PANEL.x + 20;
  let y = PANEL.y + 306;
  text(ctx, '🏮 LANTERN OIL', px, y, 19, COLORS.muted);
  text(ctx, `${Math.ceil(state.oil)}%`, PANEL.x + PANEL.w - 20, y, 22,
    state.oil < 25 ? COLORS.red : COLORS.amber, 'right', 900);
  ctx.fillStyle = '#121830';
  roundRect(ctx, px, y + 16, PANEL.w - 40, 20, 10); ctx.fill();
  const oilGrad = ctx.createLinearGradient(px, 0, px + PANEL.w - 40, 0);
  oilGrad.addColorStop(0, '#ff9f2e'); oilGrad.addColorStop(1, '#ffc93c');
  ctx.fillStyle = state.oil < 25 && Math.floor(t * 4) % 2 ? COLORS.red : oilGrad;
  if (state.oil > 0.5) {
    roundRect(ctx, px, y + 16, (PANEL.w - 40) * Math.min(1, state.oil / 100), 20, 10); ctx.fill();
  }
  y += 58;
  const need = state.maze.keys.length - state.keysGot;
  text(ctx, '🎯 OBJECTIVE', px, y, 19, COLORS.muted);
  const lines = need > 0
    ? [`Find ${need} more golden key${need > 1 ? 's' : ''},`, 'then reach the EXIT gate.']
    : ['Gate unlocked!', 'Reach the glowing EXIT →'];
  lines.forEach((line, i) => text(ctx, line, px, y + 30 + i * 28, 22, need > 0 ? COLORS.cream : COLORS.teal));
  y += 104;
  text(ctx, 'WASD / Arrows · move', px, y, 18, COLORS.muted, 'left', 600);
  text(ctx, 'Shift sprint · Space dash', px, y + 25, 18, COLORS.muted, 'left', 600);
  text(ctx, 'Click / C · chalk mark ✕', px, y + 50, 18, COLORS.muted, 'left', 600);
  text(ctx, 'R restart · P pause · M mute', px, y + 75, 18, COLORS.muted, 'left', 600);

  // Centre message toast (key found, trap, wisp...).
  if (state.message && state.messageT > 0) {
    ctx.globalAlpha = Math.min(1, state.messageT);
    const w = Math.min(780, Math.max(360, state.message.length * 16));
    const toastCx = 466; // centred over the board, clear of the map panel
    ctx.fillStyle = 'rgba(13,17,32,0.92)';
    roundRect(ctx, toastCx - w / 2, 96, w, 54, 14); ctx.fill();
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2.5;
    roundRect(ctx, toastCx - w / 2, 96, w, 54, 14); ctx.stroke();
    text(ctx, state.message, toastCx, 124, 27, COLORS.cream, 'center', 900);
    ctx.globalAlpha = 1;
  }
}

function dim(ctx, alpha = 0.72) {
  ctx.fillStyle = `rgba(8,10,22,${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
function card(ctx, w, h) {
  const x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#1b2444';
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 22); ctx.stroke();
  return { x, y, w, h };
}

export function drawTitle(ctx, state, t) {
  dim(ctx, 0.58);
  const c = card(ctx, 760, 540);
  const cx = VIEW_W / 2;
  text(ctx, '🏮', cx, c.y + 66, 64, COLORS.gold, 'center');
  text(ctx, 'LANTERN LABYRINTH', cx, c.y + 138, 58, COLORS.cream, 'center', 900);
  text(ctx, 'Carry your lantern through five hedge mazes at dusk.', cx, c.y + 188, 24, COLORS.muted, 'center', 600);
  text(ctx, 'Find the golden keys 🔑 · unlock the EXIT gate · beat the clock', cx, c.y + 224, 23, COLORS.cream, 'center', 700);
  text(ctx, '👻 Wisps and thorn traps steal your time. Oil keeps the dark away.', cx, c.y + 258, 21, COLORS.muted, 'center', 600);
  text(ctx, 'WASD / Arrows move · Shift sprint · Space dash', cx, c.y + 308, 22, COLORS.ink, 'center', 700);
  text(ctx, 'Click or C drops a chalk ✕ · R restart · P pause', cx, c.y + 340, 22, COLORS.ink, 'center', 700);
  // Level select chips.
  LEVELS.forEach((level, i) => {
    const chipW = 128, gap = 12;
    const x = cx - (LEVELS.length * chipW + (LEVELS.length - 1) * gap) / 2 + i * (chipW + gap);
    const y = c.y + 378;
    const locked = i > state.unlocked;
    ctx.fillStyle = i === state.levelIndex ? '#3a4a7d' : '#141b33';
    roundRect(ctx, x, y, chipW, 62, 12); ctx.fill();
    ctx.strokeStyle = i === state.levelIndex ? COLORS.gold : COLORS.panelEdge; ctx.lineWidth = 2.5;
    roundRect(ctx, x, y, chipW, 62, 12); ctx.stroke();
    text(ctx, locked ? `🔒 ${i + 1}` : `Level ${i + 1}`, x + chipW / 2, y + 20, 19, locked ? COLORS.muted : COLORS.cream, 'center', 900);
    text(ctx, level.name.split(' ').slice(-1)[0], x + chipW / 2, y + 44, 16, COLORS.muted, 'center', 600);
  });
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, '▶  Press ENTER or click to start', cx, c.y + 492, 30, COLORS.gold, 'center', 900);
  ctx.globalAlpha = 1;
}

export function drawPause(ctx) {
  dim(ctx, 0.66);
  const c = card(ctx, 520, 300);
  const cx = VIEW_W / 2;
  text(ctx, '⏸ PAUSED', cx, c.y + 80, 52, COLORS.cream, 'center', 900);
  text(ctx, 'The lantern waits. The wisps wait too…', cx, c.y + 140, 22, COLORS.muted, 'center', 600);
  text(ctx, 'P / Esc resume · R restart level', cx, c.y + 200, 24, COLORS.ink, 'center', 700);
  text(ctx, 'M mute · H help', cx, c.y + 240, 22, COLORS.muted, 'center', 600);
}

export function drawLevelComplete(ctx, state) {
  dim(ctx, 0.6);
  const c = card(ctx, 680, 500);
  const cx = VIEW_W / 2;
  const level = LEVELS[state.levelIndex];
  text(ctx, '🚪✨ GATE OPEN!', cx, c.y + 72, 54, COLORS.gold, 'center', 900);
  text(ctx, `${level.name} cleared`, cx, c.y + 126, 26, COLORS.muted, 'center', 700);
  const rows = [
    ['⏱ Time', formatTime(state.time), `par ${formatTime(level.par)}`],
    ['👣 Steps', String(state.steps), ''],
    ['⭐ Score', String(state.score), `+${state.lastBonus} time bonus`],
    ['🗺 Map explored', `${state.exploredPct}%`, ''],
  ];
  rows.forEach(([label, value, note], i) => {
    const y = c.y + 186 + i * 52;
    text(ctx, label, c.x + 90, y, 26, COLORS.muted);
    text(ctx, value, cx + 60, y, 34, COLORS.cream, 'center', 900);
    text(ctx, note, c.x + c.w - 70, y, 20, COLORS.teal, 'right', 700);
  });
  text(ctx, ratingFor(state.time, level.par), cx, c.y + 412, 32, COLORS.gold, 'center', 900);
  text(ctx, state.levelIndex + 1 < LEVELS.length
    ? '▶ Press ENTER for the next maze' : '▶ Press ENTER for dawn', cx, c.y + 458, 27, COLORS.cream, 'center', 900);
}

export function drawGameComplete(ctx, state) {
  dim(ctx, 0.55);
  const c = card(ctx, 720, 520);
  const cx = VIEW_W / 2;
  text(ctx, '🌅 DAWN BREAKS', cx, c.y + 78, 58, COLORS.gold, 'center', 900);
  text(ctx, 'All five labyrinths behind you, lantern still lit.', cx, c.y + 134, 24, COLORS.muted, 'center', 600);
  const rows = [
    ['⏱ Total time', formatTime(state.totalTime)],
    ['👣 Total steps', String(state.totalSteps)],
    ['⭐ Total score', String(state.totalScore)],
  ];
  rows.forEach(([label, value], i) => {
    const y = c.y + 208 + i * 58;
    text(ctx, label, c.x + 110, y, 27, COLORS.muted);
    text(ctx, value, c.x + c.w - 110, y, 38, COLORS.cream, 'right', 900);
  });
  text(ctx, '★★★  Keeper of the Lantern  ★★★', cx, c.y + 408, 32, COLORS.gold, 'center', 900);
  text(ctx, '▶ Press ENTER to walk the hedges again', cx, c.y + 466, 27, COLORS.cream, 'center', 900);
}
