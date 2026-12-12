// Lantern Labyrinth — game state, update loop, pickups, penalties, screens.
// Carry a lantern through five hedge mazes at dusk: find the golden keys,
// unlock the EXIT gate, and beat the clock while wisps steal your time.
import {
  VIEW_W, VIEW_H, LEVELS, COLORS, START_OIL, OIL_DRAIN, START_CHALK,
  WISP_PENALTY, TRAP_PENALTY, formatTime,
} from './config.js';
import { generateMaze, openNeighbours } from './maze-gen.js';
import { createInput } from './input.js';
import { createPlayer, movePlayer, tryDash, createWisp, moveWisp } from './player.js';
import { drawBoard, boardGeom } from './render.js';
import { drawHud, drawTitle, drawPause, drawLevelComplete, drawGameComplete } from './hud.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const state = {
  screen: 'title', levelIndex: 0, unlocked: 0, seed: 1,
  maze: null, player: null, wisps: [], rng: Math.random,
  time: 0, steps: 0, score: 0, keysGot: 0, oil: START_OIL, chalk: START_CHALK,
  chalkMarks: [], floaters: [], message: '', messageT: 0,
  exploredPct: 0, lastBonus: 0, totalTime: 0, totalSteps: 0, totalScore: 0,
  lockedCooldown: 0, lastDeadEnd: -1, stepParity: false,
};

function startLevel(index, seed) {
  state.levelIndex = index;
  state.seed = seed ?? Math.floor(Math.random() * 1e9);
  const level = LEVELS[index];
  state.maze = generateMaze(level, state.seed + index * 7919);
  state.rng = state.maze.rng;
  state.player = createPlayer(state.maze.start);
  state.wisps = state.maze.wispHomes.map((home, i) => createWisp(home, i));
  state.time = 0; state.steps = 0; state.keysGot = 0;
  state.oil = START_OIL; state.chalk = START_CHALK;
  state.chalkMarks = []; state.floaters = [];
  state.message = ''; state.messageT = 0; state.lastDeadEnd = -1;
  markExplored();
}
function markExplored() {
  const radius = 1.5 + (state.oil / 100) * 1.6;
  const { x, y } = state.player;
  let seen = 0;
  for (const cell of state.maze.cells) {
    if (Math.hypot(cell.x + 0.5 - x, cell.y + 0.5 - y) <= radius) cell.seen = true;
    if (cell.seen) seen++;
  }
  state.exploredPct = Math.round((seen / state.maze.cells.length) * 100);
}
function say(message, seconds = 2.6) {
  state.message = message;
  state.messageT = seconds;
}
function floatText(x, y, text, color) {
  state.floaters.push({ x, y, text, color, t: 0 });
}
function near(item, dist = 0.55) {
  return Math.hypot(item.x + 0.5 - state.player.x, item.y + 0.5 - state.player.y) < dist;
}

function dropChalk(cellX, cellY) {
  const cx = cellX ?? state.player.cellX;
  const cy = cellY ?? state.player.cellY;
  if (state.screen !== 'play') return;
  if (state.chalkMarks.some((m) => m.x === cx && m.y === cy)) {
    state.chalkMarks = state.chalkMarks.filter((m) => !(m.x === cx && m.y === cy));
    state.chalk++;
    say('✏️ Chalk mark picked back up');
    sfx.chalk();
    return;
  }
  if (state.chalk <= 0) { say('✏️ No chalk left!'); sfx.locked(); return; }
  state.chalk--;
  state.chalkMarks.push({ x: cx, y: cy });
  say(`✏️ Chalk ✕ dropped (${state.chalk} left)`);
  sfx.chalk();
}

function finishLevel() {
  const level = LEVELS[state.levelIndex];
  state.lastBonus = Math.max(0, Math.round((level.par * 1.5 - state.time) * 10));
  state.score += state.lastBonus + 500;
  state.totalTime += state.time;
  state.totalSteps += state.steps;
  state.totalScore = state.score;
  state.unlocked = Math.max(state.unlocked, Math.min(LEVELS.length - 1, state.levelIndex + 1));
  state.screen = 'levelComplete';
  sfx.gate();
  if (state.levelIndex === LEVELS.length - 1) sfx.fanfare();
}

function update(dt) {
  state.messageT = Math.max(0, state.messageT - dt);
  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < 1.4);
  if (state.screen !== 'play') return;

  state.time += dt;
  state.oil = Math.max(0, state.oil - OIL_DRAIN * dt);
  state.lockedCooldown = Math.max(0, state.lockedCooldown - dt);
  if (state.oil === 0 && state.messageT === 0) say('🏮 The lantern is out! Find lamp oil!', 3);

  const axis = input.axis();
  const { bumped, enteredCell } = movePlayer(state.player, state.maze, axis, input.sprinting(), dt);
  if (bumped && state.player.bumpCooldown === 0) {
    sfx.bump();
    state.player.bumpCooldown = 0.35;
  }
  if (enteredCell) {
    state.steps++;
    state.stepParity = !state.stepParity;
    if (state.stepParity) sfx.step();
    markExplored();
    const cell = state.maze.at(state.player.cellX, state.player.cellY);
    const isGoal = state.player.cellX === state.maze.exit.x && state.player.cellY === state.maze.exit.y;
    if (cell && !isGoal && openNeighbours(state.maze.cells, state.maze.cols, state.maze.rows, cell).length === 1
      && state.lastDeadEnd !== state.player.cellY * state.maze.cols + state.player.cellX
      && state.steps > 2) {
      state.lastDeadEnd = state.player.cellY * state.maze.cols + state.player.cellX;
      floatText(state.player.x, state.player.y - 0.5, 'Dead end!', COLORS.muted);
    }
  } else if (axis.x !== 0 || axis.y !== 0) {
    markExplored();
  }

  // Pickups.
  for (const key of state.maze.keys) {
    if (!key.got && near(key)) {
      key.got = true;
      state.keysGot++;
      state.score += 300;
      floatText(key.x + 0.5, key.y, '+300 🔑', COLORS.gold);
      say(state.keysGot >= state.maze.keys.length
        ? '🔑 All keys! The EXIT gate is unlocked!'
        : `🔑 Key found! ${state.keysGot} of ${state.maze.keys.length}`);
      sfx.key();
    }
  }
  for (const flask of state.maze.oil) {
    if (!flask.got && near(flask)) {
      flask.got = true;
      state.oil = Math.min(100, state.oil + 45);
      state.score += 50;
      floatText(flask.x + 0.5, flask.y, '+oil 🏮', COLORS.amber);
      say('🏮 Lamp oil! The light grows again');
      sfx.oil();
      markExplored();
    }
  }
  for (const shard of state.maze.shards) {
    if (!shard.got && near(shard)) {
      shard.got = true;
      state.score += 150;
      floatText(shard.x + 0.5, shard.y, '+150 ◆', COLORS.violet);
      sfx.shard();
    }
  }
  for (const trap of state.maze.traps) {
    if (!trap.sprung && near(trap, 0.42)) {
      trap.sprung = true;
      state.time += TRAP_PENALTY;
      state.player.slow = 1.4;
      floatText(trap.x + 0.5, trap.y - 0.3, `+${TRAP_PENALTY}s 🌵`, COLORS.red);
      say(`🌵 Thorn trap! +${TRAP_PENALTY} seconds, and you limp…`);
      sfx.trap();
    }
  }
  // Wisps.
  for (const wisp of state.wisps) {
    moveWisp(wisp, state.maze, state.player, dt, state.rng);
    if (state.player.invuln === 0
      && Math.hypot(wisp.x - state.player.x, wisp.y - state.player.y) < 0.52) {
      state.time += WISP_PENALTY;
      state.oil = Math.max(0, state.oil - 12);
      state.player.invuln = 1.6;
      floatText(state.player.x, state.player.y - 0.6, `+${WISP_PENALTY}s 👻`, COLORS.red);
      say(`👻 A wisp stole ${WISP_PENALTY} seconds and some oil!`);
      sfx.wisp();
    }
  }
  // Exit gate.
  if (near(state.maze.exit, 0.6)) {
    if (state.keysGot >= state.maze.keys.length) finishLevel();
    else if (state.lockedCooldown === 0) {
      state.lockedCooldown = 2.2;
      say(`🔒 Locked! You need ${state.maze.keys.length - state.keysGot} more key(s)`);
      sfx.locked();
    }
  }
}

function confirm() {
  ensureAudio();
  if (state.screen === 'title') {
    state.score = 0; state.totalTime = 0; state.totalSteps = 0; state.totalScore = 0;
    startLevel(state.levelIndex);
    state.screen = 'play';
    say(`🏮 ${LEVELS[state.levelIndex].name} — find the keys!`);
    sfx.click();
  } else if (state.screen === 'levelComplete') {
    if (state.levelIndex + 1 < LEVELS.length) {
      startLevel(state.levelIndex + 1);
      state.screen = 'play';
      say(`🏮 ${LEVELS[state.levelIndex].name} — bigger, darker…`);
    } else {
      state.screen = 'gameComplete';
    }
    sfx.click();
  } else if (state.screen === 'gameComplete') {
    state.levelIndex = 0;
    state.score = 0; state.totalTime = 0; state.totalSteps = 0; state.totalScore = 0;
    state.screen = 'title';
    startLevel(0);
    sfx.click();
  }
}

const input = createInput(canvas, {
  onDash() {
    ensureAudio();
    if (state.screen === 'play' && tryDash(state.player)) sfx.dash();
  },
  onChalk() { ensureAudio(); dropChalk(); },
  onRestart() {
    if (state.screen === 'play' || state.screen === 'pause') {
      const keepScore = state.score;
      startLevel(state.levelIndex, state.seed);
      state.score = keepScore;
      state.screen = 'play';
      say('↻ Maze restarted — same hedges, fresh lantern');
    }
  },
  onPause() {
    if (state.screen === 'play') state.screen = 'pause';
    else if (state.screen === 'pause') state.screen = 'play';
  },
  onConfirm: confirm,
  onMute() { ensureAudio(); say(toggleMute() ? '🔇 Sound off' : '🔊 Sound on'); },
  onHelp() { if (state.screen === 'play') state.screen = 'pause'; },
  onLevelPick(index) {
    if (state.screen === 'title' && index <= state.unlocked) {
      state.levelIndex = index;
      startLevel(index);
      sfx.click();
    }
  },
  onPointer(x, y) {
    ensureAudio();
    if (state.screen !== 'play') { confirm(); return; }
    const geom = boardGeom(state.maze);
    const cx = Math.floor((x - geom.x) / geom.cell);
    const cy = Math.floor((y - geom.y) / geom.cell);
    if (cx >= 0 && cy >= 0 && cx < state.maze.cols && cy < state.maze.rows) dropChalk(cx, cy);
  },
});

function drawBackground(t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#1a2142');
  grad.addColorStop(0.55, '#141a2e');
  grad.addColorStop(1, '#0d1120');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Dusk stars.
  ctx.fillStyle = 'rgba(255,243,214,0.7)';
  for (let i = 0; i < 70; i++) {
    const sx = ((i * 197.3) % VIEW_W), sy = ((i * 89.7) % 90);
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Moon.
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(1216, 42, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a2142';
  ctx.beginPath(); ctx.arc(1226, 36, 17, 0, Math.PI * 2); ctx.fill();
}

startLevel(0, 20261212);
const frozen = shotName ? applyShot(state, shotName, startLevel) : false;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!frozen) update(dt);
  drawBackground(t);
  drawBoard(ctx, state, t);
  drawHud(ctx, state, t);
  if (state.screen === 'title') drawTitle(ctx, state, t);
  else if (state.screen === 'pause') drawPause(ctx);
  else if (state.screen === 'levelComplete') drawLevelComplete(ctx, state);
  else if (state.screen === 'gameComplete') drawGameComplete(ctx, state);
  statusEl.textContent = `screen=${state.screen} level=${state.levelIndex + 1} `
    + `time=${formatTime(state.time)} steps=${state.steps} score=${state.score} `
    + `keys=${state.keysGot}/${state.maze.keys.length} oil=${Math.ceil(state.oil)} `
    + `pos=${state.player.x.toFixed(2)},${state.player.y.toFixed(2)} explored=${state.exploredPct}%`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
