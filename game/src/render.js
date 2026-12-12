// All board art, drawn in code on Canvas 2D: hedge walls, stone floor,
// lantern light, the exit gate, keys, oil flasks, shards, thorn traps,
// chalk marks, wisps and the lantern keeper. No images, no network.
import { BOARD, COLORS } from './config.js';

export function boardGeom(maze) {
  const cell = Math.min(BOARD.w / maze.cols, BOARD.h / maze.rows);
  const w = cell * maze.cols, h = cell * maze.rows;
  return { cell, w, h, x: BOARD.x + (BOARD.w - w) / 2, y: BOARD.y + (BOARD.h - h) / 2 };
}
export function cellCentre(geom, cx, cy) {
  return { x: geom.x + (cx + 0.5) * geom.cell, y: geom.y + (cy + 0.5) * geom.cell };
}
// Deterministic pseudo-random from coordinates, for leaf speckle.
function hash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

function drawFloor(ctx, state, geom) {
  const { maze } = state;
  ctx.fillStyle = '#10162a';
  roundRect(ctx, geom.x - 10, geom.y - 10, geom.w + 20, geom.h + 20, 14);
  ctx.fill();
  for (const cell of maze.cells) {
    const px = geom.x + cell.x * geom.cell, py = geom.y + cell.y * geom.cell;
    const checker = (cell.x + cell.y) % 2 === 0;
    ctx.fillStyle = cell.seen
      ? (checker ? COLORS.floorSeen : '#2e375a')
      : (checker ? COLORS.floorDark : '#161d33');
    ctx.fillRect(px, py, geom.cell + 0.5, geom.cell + 0.5);
    if (cell.seen && hash(cell.x, cell.y, 7) > 0.72) {
      ctx.fillStyle = 'rgba(255,243,214,0.10)';
      ctx.beginPath();
      ctx.arc(px + geom.cell * (0.25 + hash(cell.x, cell.y, 8) * 0.5),
        py + geom.cell * (0.25 + hash(cell.x, cell.y, 9) * 0.5), geom.cell * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Start pad.
  const s = cellCentre(geom, maze.start.x, maze.start.y);
  ctx.strokeStyle = COLORS.teal; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(s.x, s.y, geom.cell * 0.34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = COLORS.teal;
  ctx.font = `700 ${Math.max(11, geom.cell * 0.3)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('START', s.x + geom.cell * 0.34, s.y + geom.cell * 0.66);
}

function drawHedges(ctx, state, geom) {
  const { maze } = state;
  const segs = [];
  for (const cell of maze.cells) {
    const x = geom.x + cell.x * geom.cell, y = geom.y + cell.y * geom.cell;
    if (cell.n) segs.push([x, y, x + geom.cell, y, cell.x, cell.y, 1]);
    if (cell.w) segs.push([x, y, x, y + geom.cell, cell.x, cell.y, 2]);
    if (cell.x === maze.cols - 1 && cell.e) segs.push([x + geom.cell, y, x + geom.cell, y + geom.cell, cell.x, cell.y, 3]);
    if (cell.y === maze.rows - 1 && cell.s) segs.push([x, y + geom.cell, x + geom.cell, y + geom.cell, cell.x, cell.y, 4]);
  }
  const passes = [
    { color: COLORS.hedgeDark, width: 0.34, dy: 0.05 },
    { color: COLORS.hedge, width: 0.28, dy: 0 },
    { color: COLORS.hedgeTop, width: 0.13, dy: -0.05 },
  ];
  ctx.lineCap = 'round';
  for (const pass of passes) {
    ctx.strokeStyle = pass.color;
    ctx.lineWidth = Math.max(4, geom.cell * pass.width);
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of segs) {
      ctx.moveTo(x1, y1 + geom.cell * pass.dy);
      ctx.lineTo(x2, y2 + geom.cell * pass.dy);
    }
    ctx.stroke();
  }
  // Leaf speckle + occasional dusk flowers on the hedge tops.
  for (const [x1, y1, x2, y2, cx, cy, salt] of segs) {
    for (let i = 0; i < 3; i++) {
      const t = hash(cx, cy, salt * 10 + i);
      const lx = x1 + (x2 - x1) * t, ly = y1 + (y2 - y1) * t - geom.cell * 0.05;
      ctx.fillStyle = hash(cx, cy, salt * 20 + i) > 0.86 ? '#ff8fb3' : 'rgba(140,230,170,0.55)';
      ctx.beginPath();
      ctx.arc(lx, ly, Math.max(1.6, geom.cell * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawKey(ctx, x, y, cell, t) {
  const s = cell * 0.82;
  const bob = Math.sin(t * 3 + x) * s * 0.06;
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(-0.6);
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = s * 0.13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-s * 0.22, 0, s * 0.2, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.05, 0); ctx.lineTo(s * 0.42, 0);
  ctx.moveTo(s * 0.28, 0); ctx.lineTo(s * 0.28, s * 0.2);
  ctx.moveTo(s * 0.42, 0); ctx.lineTo(s * 0.42, s * 0.26);
  ctx.stroke();
  ctx.restore();
}
function drawFlask(ctx, x, y, s, t) {
  const bob = Math.sin(t * 2.6 + y) * s * 0.05;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(-s * 0.09, -s * 0.42, s * 0.18, s * 0.16);
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.moveTo(-s * 0.09, -s * 0.28); ctx.lineTo(s * 0.09, -s * 0.28);
  ctx.lineTo(s * 0.3, s * 0.05); ctx.arc(0, s * 0.05, s * 0.3, 0, Math.PI);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.arc(-s * 0.12, s * 0.12, s * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawShard(ctx, x, y, s, t) {
  const bob = Math.sin(t * 3.4 + x * 0.7) * s * 0.07;
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.sin(t * 2 + x) * 0.25);
  ctx.fillStyle = COLORS.violet;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.4); ctx.lineTo(s * 0.24, 0); ctx.lineTo(0, s * 0.4); ctx.lineTo(-s * 0.24, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.4); ctx.lineTo(s * 0.12, 0); ctx.lineTo(0, s * 0.1); ctx.lineTo(-s * 0.12, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawTrap(ctx, x, y, s, sprung) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = sprung ? '#5a2b33' : '#3d2430';
  ctx.beginPath(); ctx.ellipse(0, s * 0.16, s * 0.4, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sprung ? '#8a8fa8' : COLORS.red;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * s * 0.16 - s * 0.07, s * 0.18);
    ctx.lineTo(i * s * 0.16, -s * (sprung ? 0.12 : 0.34));
    ctx.lineTo(i * s * 0.16 + s * 0.07, s * 0.18);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawExitGate(ctx, state, geom, t) {
  const { maze } = state;
  const c = cellCentre(geom, maze.exit.x, maze.exit.y);
  const s = geom.cell;
  const unlocked = state.keysGot >= maze.keys.length;
  const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, s * 1.5);
  glow.addColorStop(0, unlocked ? 'rgba(255,201,60,0.55)' : 'rgba(255,159,46,0.30)');
  glow.addColorStop(1, 'rgba(255,201,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(c.x - s * 1.5, c.y - s * 1.5, s * 3, s * 3);
  // Stone posts + arch.
  ctx.fillStyle = COLORS.stone;
  roundRect(ctx, c.x - s * 0.46, c.y - s * 0.42, s * 0.2, s * 0.92, 4); ctx.fill();
  roundRect(ctx, c.x + s * 0.26, c.y - s * 0.42, s * 0.2, s * 0.92, 4); ctx.fill();
  roundRect(ctx, c.x - s * 0.5, c.y - s * 0.58, s * 1.0, s * 0.24, 6); ctx.fill();
  // Door: dawn light when open, barred dusk when locked.
  const doorGrad = ctx.createLinearGradient(c.x, c.y - s * 0.4, c.x, c.y + s * 0.5);
  if (unlocked) { doorGrad.addColorStop(0, '#fff3d6'); doorGrad.addColorStop(1, '#ffb340'); }
  else { doorGrad.addColorStop(0, '#4a3a63'); doorGrad.addColorStop(1, '#2a2140'); }
  ctx.fillStyle = doorGrad;
  roundRect(ctx, c.x - s * 0.26, c.y - s * 0.36, s * 0.52, s * 0.86, 8); ctx.fill();
  if (!unlocked) {
    ctx.strokeStyle = '#151021'; ctx.lineWidth = Math.max(2, s * 0.07);
    for (const off of [-0.15, 0, 0.15]) {
      ctx.beginPath(); ctx.moveTo(c.x + s * off, c.y - s * 0.36); ctx.lineTo(c.x + s * off, c.y + s * 0.5); ctx.stroke();
    }
    // Padlock.
    ctx.fillStyle = COLORS.gold;
    roundRect(ctx, c.x - s * 0.14, c.y - s * 0.02, s * 0.28, s * 0.24, 4); ctx.fill();
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = Math.max(2, s * 0.06);
    ctx.beginPath(); ctx.arc(c.x, c.y - s * 0.02, s * 0.1, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#151021';
    ctx.beginPath(); ctx.arc(c.x, c.y + s * 0.1, s * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  // EXIT sign — big enough to read at a glance.
  ctx.font = `900 ${Math.max(15, s * 0.42)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,12,24,0.9)';
  const labelY = c.y - s * 0.92;
  ctx.strokeText('EXIT', c.x, labelY);
  ctx.fillStyle = unlocked ? COLORS.gold : COLORS.cream;
  ctx.fillText('EXIT', c.x, labelY);
}

function drawWisp(ctx, wisp, geom, t) {
  const x = geom.x + wisp.x * geom.cell;
  const y = geom.y + wisp.y * geom.cell + Math.sin(wisp.phase) * geom.cell * 0.06;
  const s = geom.cell;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, s * 0.85);
  glow.addColorStop(0, 'rgba(177,140,255,0.5)');
  glow.addColorStop(1, 'rgba(177,140,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - s * 0.85, y - s * 0.85, s * 1.7, s * 1.7);
  ctx.fillStyle = '#c9b3ff';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.42);
  ctx.bezierCurveTo(x + s * 0.3, y - s * 0.1, x + s * 0.24, y + s * 0.22, x + s * 0.12, y + s * 0.4);
  ctx.lineTo(x + s * 0.02, y + s * 0.26);
  ctx.lineTo(x - s * 0.1, y + s * 0.42);
  ctx.lineTo(x - s * 0.18, y + s * 0.24);
  ctx.bezierCurveTo(x - s * 0.3, y - s * 0.05, x - s * 0.18, y - s * 0.28, x, y - s * 0.42);
  ctx.fill();
  ctx.fillStyle = '#241640';
  ctx.beginPath(); ctx.arc(x - s * 0.1, y - s * 0.08, s * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + s * 0.1, y - s * 0.08, s * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#241640'; ctx.lineWidth = Math.max(1.5, s * 0.04);
  ctx.beginPath(); ctx.arc(x, y + s * 0.1, s * 0.08, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
}

function drawKeeper(ctx, state, geom, t) {
  const p = state.player;
  const x = geom.x + p.x * geom.cell;
  const y = geom.y + p.y * geom.cell;
  const s = geom.cell;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * s * 0.05 : Math.sin(t * 2.2) * s * 0.015;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.34, s * 0.3, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  if (p.invuln > 0 && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // Cloak.
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.34 - bob);
  ctx.bezierCurveTo(x + s * 0.34, y - s * 0.05 - bob, x + s * 0.3, y + s * 0.3, x + s * 0.2, y + s * 0.36);
  ctx.lineTo(x - s * 0.2, y + s * 0.36);
  ctx.bezierCurveTo(x - s * 0.3, y + s * 0.3, x - s * 0.34, y - s * 0.05 - bob, x, y - s * 0.34 - bob);
  ctx.fill();
  ctx.fillStyle = '#c7431f';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.34 - bob);
  ctx.bezierCurveTo(x + s * 0.2, y - s * 0.1 - bob, x + s * 0.18, y + s * 0.2, x + s * 0.2, y + s * 0.36);
  ctx.lineTo(x, y + s * 0.36);
  ctx.closePath(); ctx.fill();
  // Face + hood rim.
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath(); ctx.arc(x, y - s * 0.16 - bob, s * 0.17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a2f14'; ctx.lineWidth = Math.max(2, s * 0.07);
  ctx.beginPath(); ctx.arc(x, y - s * 0.16 - bob, s * 0.2, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.fillStyle = '#26202a';
  ctx.beginPath(); ctx.arc(x + p.facing * s * 0.06 - s * 0.06, y - s * 0.16 - bob, s * 0.028, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + p.facing * s * 0.06 + s * 0.06, y - s * 0.16 - bob, s * 0.028, 0, Math.PI * 2); ctx.fill();
  // Lantern in the leading hand.
  const lx = x + p.facing * s * 0.42;
  const ly = y + s * 0.08 - bob + Math.sin(t * 5) * s * 0.02;
  ctx.strokeStyle = '#ffd9b3'; ctx.lineWidth = Math.max(2, s * 0.07); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + p.facing * s * 0.18, y + s * 0.02 - bob); ctx.lineTo(lx, ly - s * 0.16); ctx.stroke();
  ctx.fillStyle = '#3a2c1c';
  roundRect(ctx, lx - s * 0.13, ly - s * 0.18, s * 0.26, s * 0.36, 4); ctx.fill();
  const flame = 0.85 + Math.sin(t * 11) * 0.15;
  const fg = ctx.createRadialGradient(lx, ly, 1, lx, ly, s * 0.2 * flame);
  fg.addColorStop(0, '#fff6d8'); fg.addColorStop(0.55, '#ffc93c'); fg.addColorStop(1, 'rgba(255,159,46,0.15)');
  ctx.fillStyle = fg;
  roundRect(ctx, lx - s * 0.09, ly - s * 0.13, s * 0.18, s * 0.26, 3); ctx.fill();
  ctx.globalAlpha = 1;
  return { x, y, lanternX: lx, lanternY: ly };
}

export function drawBoard(ctx, state, t) {
  const geom = boardGeom(state.maze);
  drawFloor(ctx, state, geom);
  const { maze } = state;
  for (const trap of maze.traps) {
    const c = cellCentre(geom, trap.x, trap.y);
    drawTrap(ctx, c.x, c.y, geom.cell, trap.sprung);
  }
  for (const mark of state.chalkMarks) {
    const c = cellCentre(geom, mark.x, mark.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const r = geom.cell * 0.2;
    ctx.beginPath();
    ctx.moveTo(c.x - r, c.y - r); ctx.lineTo(c.x + r, c.y + r);
    ctx.moveTo(c.x + r, c.y - r); ctx.lineTo(c.x - r, c.y + r);
    ctx.stroke();
  }
  for (const shard of maze.shards) if (!shard.got) {
    const c = cellCentre(geom, shard.x, shard.y);
    drawShard(ctx, c.x, c.y, geom.cell, t);
  }
  for (const flask of maze.oil) if (!flask.got) {
    const c = cellCentre(geom, flask.x, flask.y);
    drawFlask(ctx, c.x, c.y, geom.cell, t);
  }
  for (const key of maze.keys) if (!key.got) {
    const c = cellCentre(geom, key.x, key.y);
    drawKey(ctx, c.x, c.y, geom.cell, t);
  }
  drawHedges(ctx, state, geom);
  drawExitGate(ctx, state, geom, t);
  for (const wisp of state.wisps) drawWisp(ctx, wisp, geom, t);
  const keeper = drawKeeper(ctx, state, geom, t);

  // Lantern darkness: the maze stays readable, but unexplored corners
  // fall into dusk. Oil level sets how far the light reaches.
  const lightCells = 1.7 + (state.oil / 100) * 4.6;
  const lightR = geom.cell * lightCells;
  const dark = ctx.createRadialGradient(keeper.lanternX, keeper.lanternY, lightR * 0.35,
    keeper.lanternX, keeper.lanternY, lightR * 1.9);
  dark.addColorStop(0, 'rgba(6,8,20,0)');
  dark.addColorStop(0.62, 'rgba(6,8,20,0.28)');
  dark.addColorStop(1, 'rgba(6,8,20,0.66)');
  ctx.save();
  roundRect(ctx, geom.x - 10, geom.y - 10, geom.w + 20, geom.h + 20, 14);
  ctx.clip();
  ctx.fillStyle = dark;
  ctx.fillRect(geom.x - 10, geom.y - 10, geom.w + 20, geom.h + 20);
  // Warm pool of light around the keeper.
  const warm = ctx.createRadialGradient(keeper.lanternX, keeper.lanternY, 2,
    keeper.lanternX, keeper.lanternY, lightR * 0.95);
  warm.addColorStop(0, 'rgba(255,190,80,0.30)');
  warm.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(keeper.lanternX - lightR, keeper.lanternY - lightR, lightR * 2, lightR * 2);
  ctx.restore();
  // Re-light the gate and uncollected keys so goals stay findable in the dark.
  drawExitGate(ctx, state, geom, t);
  for (const key of maze.keys) if (!key.got) {
    const c = cellCentre(geom, key.x, key.y);
    const kg = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, geom.cell * 0.8);
    kg.addColorStop(0, 'rgba(255,201,60,0.35)'); kg.addColorStop(1, 'rgba(255,201,60,0)');
    ctx.fillStyle = kg;
    ctx.fillRect(c.x - geom.cell, c.y - geom.cell, geom.cell * 2, geom.cell * 2);
    drawKey(ctx, c.x, c.y, geom.cell, t);
  }
  // Floating score / penalty text.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,12,24,0.9)';
    const fx = geom.x + f.x * geom.cell, fy = geom.y + f.y * geom.cell - f.t * 34;
    ctx.strokeText(f.text, fx, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, fx, fy);
  }
  ctx.globalAlpha = 1;
  return geom;
}
