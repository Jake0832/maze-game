// Deterministic screenshot scenes (?shot=cover|title|complete|dark).
// Each preset puts the keeper mid-story: explored map inked in, HUD counted,
// gate and keys in frame — the same state real play reaches.
import { LEVELS } from './config.js';

function markExplored(state, cx, cy, radius) {
  for (const cell of state.maze.cells) {
    if (Math.hypot(cell.x - cx, cell.y - cy) <= radius) cell.seen = true;
  }
}
function walkSolution(state, fraction, radius = 1.7) {
  const path = state.maze.solution;
  const upto = Math.max(1, Math.floor(path.length * fraction));
  for (let i = 0; i < upto; i++) markExplored(state, path[i].x, path[i].y, radius);
  const here = path[upto - 1];
  state.player.x = here.x + 0.5;
  state.player.y = here.y + 0.5;
  state.player.cellX = here.x;
  state.player.cellY = here.y;
  state.player.facing = 1;
  return here;
}
function exploredPct(state) {
  const seen = state.maze.cells.filter((c) => c.seen).length;
  return Math.round((seen / state.maze.cells.length) * 100);
}

export function applyShot(state, name, startLevel) {
  if (name === 'title') {
    startLevel(0, 20261212);
    state.screen = 'title';
    state.unlocked = LEVELS.length - 1;
    walkSolution(state, 0.35, 2.0);
    state.time = 0; state.steps = 0; state.score = 0;
    return true;
  }
  if (name === 'cover') {
    // Mid-run on level 2: one key in hand, map half inked, gate still locked.
    startLevel(1, 987654);
    state.screen = 'play';
    walkSolution(state, 0.52, 1.8);
    markExplored(state, state.maze.exit.x, state.maze.exit.y, 1.6);
    state.maze.keys[0].got = true;
    markExplored(state, state.maze.keys[1].x, state.maze.keys[1].y, 1.4);
    state.keysGot = 1;
    state.time = 83; state.steps = 168; state.score = 1250;
    state.oil = 72; state.chalk = 5;
    const path = state.maze.solution;
    state.chalkMarks = [0.18, 0.34, 0.46].map((f) => {
      const c = path[Math.floor(path.length * f)];
      return { x: c.x, y: c.y };
    });
    state.message = '🔑 Key found! 1 of 2 — the gate is still locked';
    state.messageT = 99;
    state.exploredPct = exploredPct(state);
    return true;
  }
  if (name === 'complete') {
    startLevel(1, 987654);
    walkSolution(state, 1, 2.2);
    state.maze.keys.forEach((k) => { k.got = true; });
    state.keysGot = state.maze.keys.length;
    state.time = 104; state.steps = 231; state.score = 2840; state.lastBonus = 760;
    state.oil = 41; state.chalk = 4;
    state.exploredPct = exploredPct(state);
    state.screen = 'levelComplete';
    return true;
  }
  if (name === 'dark') {
    // Level 3, lantern nearly out, a wisp just stole time beside a thorn trap.
    startLevel(2, 1357911);
    state.screen = 'play';
    const here = walkSolution(state, 0.4, 1.5);
    state.keysGot = 1;
    state.maze.keys[0].got = true;
    state.time = 137; state.steps = 204; state.score = 1730;
    state.oil = 14; state.chalk = 3;
    if (state.wisps[0]) {
      state.wisps[0].x = here.x + 1.6;
      state.wisps[0].y = here.y + 0.5;
    }
    state.floaters = [{ x: here.x + 0.5, y: here.y - 0.4, text: '+8s 👻', color: '#ff5d6c', t: 0.35 }];
    state.message = '👻 A wisp stole 8 seconds! Find lamp oil!';
    state.messageT = 99;
    state.exploredPct = exploredPct(state);
    return true;
  }
  return false;
}
