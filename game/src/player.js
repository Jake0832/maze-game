// Player + wisp movement in cell coordinates, with wall collision.
// Positions are floats; (x, y) is the centre, cell (cx, cy) spans [cx, cx+1).
import { PLAYER_SPEED, SPRINT_MULT, DASH_TIME } from './config.js';
import { openNeighbours, shortestPath } from './maze-gen.js';

export const PLAYER_RADIUS = 0.30;

export function createPlayer(start) {
  return {
    x: start.x + 0.5, y: start.y + 0.5,
    cellX: start.x, cellY: start.y,
    facing: 1, walkPhase: 0, moving: false,
    dashLeft: 0, dashCooldown: 0, invuln: 0, slow: 0, bumpCooldown: 0,
  };
}

// Can a circle at (x, y) stand there? Check walls of the current cell and
// the neighbouring cells the circle overlaps.
function collides(maze, x, y, r) {
  const cx = Math.floor(x), cy = Math.floor(y);
  for (let gy = cy - 1; gy <= cy + 1; gy++) {
    for (let gx = cx - 1; gx <= cx + 1; gx++) {
      const cell = maze.at(gx, gy);
      if (!cell) {
        // Outside the maze is solid.
        if (x + r > gx && x - r < gx + 1 && y + r > gy && y - r < gy + 1) return true;
        continue;
      }
      // Each wall is a segment on a cell edge; test circle vs segment.
      const segs = [];
      if (cell.n) segs.push([gx, gy, gx + 1, gy]);
      if (cell.s) segs.push([gx, gy + 1, gx + 1, gy + 1]);
      if (cell.w) segs.push([gx, gy, gx, gy + 1]);
      if (cell.e) segs.push([gx + 1, gy, gx + 1, gy + 1]);
      for (const [x1, y1, x2, y2] of segs) {
        const dx = x2 - x1, dy = y2 - y1;
        const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
        const px = x1 + t * dx - x, py = y1 + t * dy - y;
        if (px * px + py * py < r * r) return true;
      }
    }
  }
  return false;
}

export function movePlayer(player, maze, axis, sprint, dt) {
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.invuln = Math.max(0, player.invuln - dt);
  player.slow = Math.max(0, player.slow - dt);
  player.bumpCooldown = Math.max(0, player.bumpCooldown - dt);
  player.moving = axis.x !== 0 || axis.y !== 0;
  if (!player.moving) return { bumped: false, enteredCell: false };

  let speed = PLAYER_SPEED * (sprint ? SPRINT_MULT : 1) * (player.slow > 0 ? 0.45 : 1);
  if (player.dashLeft > 0) { speed *= 2.3; player.dashLeft -= dt; }
  if (axis.x !== 0) player.facing = Math.sign(axis.x);
  player.walkPhase += dt * speed * 3.2;

  const stepX = axis.x * speed * dt;
  const stepY = axis.y * speed * dt;
  let bumped = false;
  // Axis-separated movement so the player slides along hedges.
  if (!collides(maze, player.x + stepX, player.y, PLAYER_RADIUS)) player.x += stepX;
  else if (stepX !== 0) bumped = true;
  if (!collides(maze, player.x, player.y + stepY, PLAYER_RADIUS)) player.y += stepY;
  else if (stepY !== 0) bumped = true;

  const cx = Math.floor(player.x), cy = Math.floor(player.y);
  const enteredCell = cx !== player.cellX || cy !== player.cellY;
  player.cellX = cx; player.cellY = cy;
  return { bumped, enteredCell };
}

export function tryDash(player) {
  if (player.dashCooldown > 0) return false;
  player.dashLeft = DASH_TIME;
  player.dashCooldown = 1.1;
  return true;
}

// Wisps drift along corridors; if the lantern comes close they give chase
// along the shortest path. Touching one costs time (handled by main).
export function createWisp(home, index) {
  return {
    x: home.x + 0.5, y: home.y + 0.5, home,
    target: null, path: [], repath: index * 0.4, phase: index * 1.7,
    speed: 1.55 + index * 0.12,
  };
}

export function moveWisp(wisp, maze, player, dt, rng) {
  wisp.phase += dt * 3;
  wisp.repath -= dt;
  const cell = maze.at(Math.floor(wisp.x), Math.floor(wisp.y));
  const distToPlayer = Math.hypot(player.x - wisp.x, player.y - wisp.y);
  if (wisp.repath <= 0) {
    wisp.repath = 0.7;
    if (distToPlayer < 4.2) {
      wisp.path = shortestPath(maze.cells, maze.cols, maze.rows,
        { x: Math.floor(wisp.x), y: Math.floor(wisp.y) },
        { x: player.cellX, y: player.cellY }).slice(1);
    } else if (!wisp.path.length && cell) {
      // Wander: pick a random open neighbour a few steps away.
      let cur = cell;
      const route = [];
      for (let i = 0; i < 5; i++) {
        const options = openNeighbours(maze.cells, maze.cols, maze.rows, cur);
        if (!options.length) break;
        cur = options[Math.floor(rng() * options.length)];
        route.push({ x: cur.x, y: cur.y });
      }
      wisp.path = route;
    }
  }
  if (!wisp.path.length) return;
  const next = wisp.path[0];
  const tx = next.x + 0.5, ty = next.y + 0.5;
  const dx = tx - wisp.x, dy = ty - wisp.y;
  const len = Math.hypot(dx, dy);
  const step = wisp.speed * dt * (distToPlayer < 4.2 ? 1.18 : 0.8);
  if (len <= step) { wisp.x = tx; wisp.y = ty; wisp.path.shift(); }
  else { wisp.x += (dx / len) * step; wisp.y += (dy / len) * step; }
}
