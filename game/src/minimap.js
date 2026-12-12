// The map that fills as you go: only explored corridors are inked in,
// plus the keeper, chalk marks, and the exit / keys once you have seen them.
import { COLORS } from './config.js';
import { roundRect } from './render.js';

export function drawMinimap(ctx, state, box, t) {
  const { maze } = state;
  ctx.fillStyle = '#121830';
  roundRect(ctx, box.x, box.y, box.w, box.h, 12); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, box.x, box.y, box.w, box.h, 12); ctx.stroke();

  const cell = Math.min((box.w - 20) / maze.cols, (box.h - 20) / maze.rows);
  const w = cell * maze.cols, h = cell * maze.rows;
  const ox = box.x + (box.w - w) / 2, oy = box.y + (box.h - h) / 2;
  let seen = 0;
  for (const c of maze.cells) {
    if (!c.seen) continue;
    seen++;
    const px = ox + c.x * cell, py = oy + c.y * cell;
    ctx.fillStyle = '#46538a';
    ctx.fillRect(px, py, cell, cell);
    ctx.strokeStyle = '#8fe3ae';
    ctx.lineWidth = Math.max(1.4, cell * 0.16);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (c.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
    if (c.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
    if (c.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
    if (c.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    ctx.stroke();
  }
  const dot = (cx, cy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const mark of state.chalkMarks) dot(mark.x, mark.y, '#ffffff', Math.max(2, cell * 0.16));
  for (const key of maze.keys) {
    if (!key.got && maze.at(key.x, key.y).seen) dot(key.x, key.y, COLORS.gold, Math.max(3, cell * 0.3));
  }
  if (maze.at(maze.exit.x, maze.exit.y).seen) {
    const pulse = 0.32 + Math.sin(t * 4) * 0.07;
    dot(maze.exit.x, maze.exit.y, COLORS.gold, Math.max(4, cell * pulse));
    ctx.strokeStyle = COLORS.cream; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox + (maze.exit.x + 0.5) * cell, oy + (maze.exit.y + 0.5) * cell,
      Math.max(6, cell * 0.48), 0, Math.PI * 2);
    ctx.stroke();
  }
  // Keeper: bright dot with a white ring, impossible to lose.
  const px = ox + state.player.x * cell, py = oy + state.player.y * cell;
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath(); ctx.arc(px, py, Math.max(4, cell * 0.34), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(px, py, Math.max(5, cell * 0.42), 0, Math.PI * 2); ctx.stroke();

  const pct = Math.round((seen / maze.cells.length) * 100);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`MAP ${pct}% explored`, box.x + 4, box.y - 16);
  return pct;
}
