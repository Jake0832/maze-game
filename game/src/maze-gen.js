// Seeded maze generation: recursive backtracker + a little braiding
// (removing walls to make loops, so a wrong turn is a detour, not a dead stop),
// then placement of exit, keys, oil, shards, traps and wisps far from the start.

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRS = [
  { dx: 0, dy: -1, wall: 'n', opp: 's' },
  { dx: 1, dy: 0, wall: 'e', opp: 'w' },
  { dx: 0, dy: 1, wall: 's', opp: 'n' },
  { dx: -1, dy: 0, wall: 'w', opp: 'e' },
];

export function generateMaze(level, seed) {
  const { cols, rows } = level;
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    cells.push({ x, y, n: true, e: true, s: true, w: true, seen: false });
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];

  // Carve a perfect maze.
  const stack = [at(0, 0)];
  const visited = new Set([0]);
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const next = at(cur.x + d.dx, cur.y + d.dy);
      return next && !visited.has(next.y * cols + next.x);
    });
    if (!options.length) { stack.pop(); continue; }
    const d = options[Math.floor(rng() * options.length)];
    const next = at(cur.x + d.dx, cur.y + d.dy);
    cur[d.wall] = false; next[d.opp] = false;
    visited.add(next.y * cols + next.x);
    stack.push(next);
  }
  // Braid: knock through some dead-end walls to create loops and shortcuts.
  for (const cell of cells) {
    const walls = DIRS.filter((d) => cell[d.wall] && at(cell.x + d.dx, cell.y + d.dy));
    const deadEnd = DIRS.filter((d) => !cell[d.wall]).length === 1;
    if (walls.length && rng() < (deadEnd ? level.braid * 2.2 : level.braid * 0.35)) {
      const d = walls[Math.floor(rng() * walls.length)];
      cell[d.wall] = false;
      at(cell.x + d.dx, cell.y + d.dy)[d.opp] = false;
    }
  }

  const dist = distancesFrom(cells, cols, rows, 0, 0);
  const byFar = cells.slice().sort((a, b) => dist[b.y * cols + b.x] - dist[a.y * cols + a.x]);
  const exit = byFar[0];
  const taken = new Set([0, exit.y * cols + exit.x]);
  const pickFar = (count, minDist, spread) => {
    const picks = [];
    const pool = byFar.filter((c) => dist[c.y * cols + c.x] >= minDist && !taken.has(c.y * cols + c.x));
    // Shuffle within distance bands so pickups are far but not all clustered.
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    pool.sort((a, b) => dist[b.y * cols + b.x] - dist[a.y * cols + a.x]);
    for (const c of pool) {
      if (picks.length >= count) break;
      if (picks.some((p) => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) < spread)) continue;
      picks.push(c); taken.add(c.y * cols + c.x);
    }
    return picks;
  };
  const keys = pickFar(level.keys, Math.floor(dist[exit.y * cols + exit.x] * 0.45), 5);
  const oil = pickFar(level.oil, 6, 4);
  const shards = pickFar(level.shards, 4, 3);
  const traps = pickFar(level.traps, 7, 4);
  const wispHomes = pickFar(level.wisps, Math.floor(dist[exit.y * cols + exit.x] * 0.35), 6);

  return {
    cols, rows, cells, at, dist, rng,
    start: { x: 0, y: 0 }, exit: { x: exit.x, y: exit.y },
    keys: keys.map((c) => ({ x: c.x, y: c.y, got: false })),
    oil: oil.map((c) => ({ x: c.x, y: c.y, got: false })),
    shards: shards.map((c) => ({ x: c.x, y: c.y, got: false })),
    traps: traps.map((c) => ({ x: c.x, y: c.y, sprung: false })),
    wispHomes: wispHomes.map((c) => ({ x: c.x, y: c.y })),
    solution: shortestPath(cells, cols, rows, { x: 0, y: 0 }, exit),
  };
}

export function openNeighbours(cells, cols, rows, cell) {
  const out = [];
  for (const d of DIRS) {
    if (cell[d.wall]) continue;
    const nx = cell.x + d.dx, ny = cell.y + d.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    out.push(cells[ny * cols + nx]);
  }
  return out;
}

export function distancesFrom(cells, cols, rows, sx, sy) {
  const dist = new Array(cols * rows).fill(Infinity);
  const queue = [cells[sy * cols + sx]];
  dist[sy * cols + sx] = 0;
  while (queue.length) {
    const cur = queue.shift();
    for (const next of openNeighbours(cells, cols, rows, cur)) {
      const i = next.y * cols + next.x;
      if (dist[i] === Infinity) { dist[i] = dist[cur.y * cols + cur.x] + 1; queue.push(next); }
    }
  }
  return dist;
}

export function shortestPath(cells, cols, rows, from, to) {
  const prev = new Map();
  const queue = [cells[from.y * cols + from.x]];
  prev.set(from.y * cols + from.x, null);
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    for (const next of openNeighbours(cells, cols, rows, cur)) {
      const i = next.y * cols + next.x;
      if (!prev.has(i)) { prev.set(i, cur); queue.push(next); }
    }
  }
  const path = [];
  let cur = cells[to.y * cols + to.x];
  while (cur) { path.push({ x: cur.x, y: cur.y }); cur = prev.get(cur.y * cols + cur.x); }
  return path.reverse();
}
