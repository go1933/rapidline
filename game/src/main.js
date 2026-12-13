// RAPIDLINE entry point: fixed-step loop, keyboard + mouse input, and the
// deterministic ?shot= staging states used for the entry screenshots. Every
// staged state is built through the same world functions a player reaches;
// staging only sets the clock, gear and log to a reachable mid-run moment.

import { LINES, LURES, SHOP, STEP, VIEW } from './config.js';
import { seedFromUrl } from './random.js';
import {
  PHASE_BITE, PHASE_CHARGE, PHASE_FIGHT, PHASE_IDLE,
  activateAnchor, beginCharge, buyShop, createWorld, cycleTarget,
  finishRun, hookAttempt, nextRun, releaseCast, rowTo, setMessage, updateWorld,
} from './world.js';
import { createFight } from './fight.js';
import { speciesById } from './species.js';
import { drawScene } from './render.js';
import { clickRegions, drawHud } from './hud.js';
import { ensureAudio, playEvent, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const world = createWorld(seedFromUrl());
const input = { reel: false, steer: 0 };
const keys = new Set();
let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  offsetX = (canvas.width - VIEW.width * scale) / 2;
  offsetY = (canvas.height - VIEW.height * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function drainEvents() {
  for (const name of world.events.splice(0)) {
    if (name === 'row') playEvent('tick');
    else if (name === 'audit') playEvent('stretch');
    else playEvent(name);
  }
  if (statusEl && world.message) statusEl.textContent = world.message;
}

function pressAction() {
  ensureAudio();
  if (world.screen !== 'play') return;
  if (world.phase === PHASE_BITE) hookAttempt(world);
  else if (world.phase === PHASE_IDLE) beginCharge(world);
  else if (world.phase === PHASE_FIGHT) input.reel = true;
}

function releaseAction() {
  if (world.phase === PHASE_CHARGE) releaseCast(world);
  input.reel = false;
}

function cycleLine() {
  const index = LINES.findIndex((l) => l.id === world.lineId);
  world.lineId = LINES[(index + 1) % LINES.length].id;
  setMessage(world, LINES.find((l) => l.id === world.lineId).name + ' — bite rates on the cards update with the line.');
  world.events.push('tick');
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'tab') event.preventDefault();
  if (event.repeat) return;
  keys.add(key);
  ensureAudio();
  if (key === 'm') { setMessage(world, toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (world.screen === 'atlas') {
    if (key === 'tab' || key === 'escape') world.screen = 'play';
    return;
  }
  if (world.screen === 'audit') {
    if (key === 'enter') nextRun(world);
    const shopIndex = ['1', '2', '3', '4'].indexOf(key);
    if (shopIndex >= 0) buyShop(world, SHOP[shopIndex].id);
    return;
  }
  if (key === ' ') { event.preventDefault(); pressAction(); }
  else if (key === 'tab') world.screen = 'atlas';
  else if (key === 'f') activateAnchor(world);
  else if (key === 'q') cycleTarget(world, -1);
  else if (key === 'e') cycleTarget(world, 1);
  else if (key === 'l') cycleLine();
  else if (key === 'a' && world.phase === PHASE_IDLE) rowTo(world, Math.max(0, world.laneIndex - 1));
  else if (key === 'd' && world.phase === PHASE_IDLE) rowTo(world, Math.min(2, world.laneIndex + 1));
  else {
    const lureIndex = ['1', '2', '3'].indexOf(key);
    if (lureIndex >= 0 && world.phase === PHASE_IDLE) {
      world.lureIndex = lureIndex;
      setMessage(world, LURES[lureIndex].name + ' tied on — ' + LURES[lureIndex].note + '.');
      world.events.push('tick');
    }
  }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === ' ') releaseAction();
});

function toView(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
}

let pointerHeld = false;
canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  const point = toView(event);
  const region = [...clickRegions].reverse().find((r) =>
    point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h);
  if (region) {
    if (region.action === 'lure' && world.phase === PHASE_IDLE) world.lureIndex = region.index;
    else if (region.action === 'line' && world.phase === PHASE_IDLE) cycleLine();
    else if (region.action === 'anchor') activateAnchor(world);
    else if (region.action === 'drift') beginCharge(world);
    else if (region.action === 'buy') buyShop(world, SHOP[region.index].id);
    else if (region.action === 'next') nextRun(world);
    drainEvents();
    return;
  }
  pointerHeld = true;
  pressAction();
});
window.addEventListener('pointerup', () => {
  if (pointerHeld) { pointerHeld = false; releaseAction(); }
});

// ---- deterministic screenshot staging (?shot=cover|fight|atlas|audit) ----

function stageBase() {
  // A reachable mid-run moment: dawn fished, now in the Midday Rapids eddy
  // with the Deep Jig on, two dawn fish in the log, gorge order untouched.
  world.clock = 104;
  world.laneIndex = 0; // Left Eddy
  world.lureIndex = 2; // Deep Jig
  world.targetId = 'golden-mahseer';
  world.coins = 215;
  world.runCoins = 215;
  world.castsMade = 9;
  world.caughtCount = 2;
  world.codex = new Set(['pool-perch', 'first-light-trout', 'foam-chub']);
  world.catchLog = [
    { speciesId: 'first-light-trout', name: 'First-Light Trout', kg: 1.6, value: 215, note: 'sold +215c', order: false },
    { speciesId: 'pool-perch', name: 'Pool Perch', kg: 1.1, value: 0, note: 'market crate 1/2', order: true },
  ];
  world.bestCatch = world.catchLog[0];
  world.orders[1].have = 1; // Pool Perch 1/2, still active in the crate
  world.time = 37.4;
  setMessage(world, 'Golden Mahseer eddy — anchor for 2 casts at 18%, or drift past at 9%?');
  world.messageT = 99;
}

function stageShot(name) {
  stageBase();
  if (name === 'fight') {
    // The anchor was taken: 16s of daylight spent, first anchored cast hooked
    // the Mahseer and it is leaping. The decision chips stay on screen.
    world.clock = 120;
    world.anchorsLeft = 1;
    world.anchorsUsed = 1;
    world.anchorDelay = 16;
    world.anchoredCastsLeft = 2;
    world.anchoredStretchId = 'rapids';
    world.castsMade = 10;
    world.phase = PHASE_FIGHT;
    world.cast = { speciesId: 'golden-mahseer', chance: 18, power: 0.72, t: 3.4, biteAt: 3.4, anchored: true };
    world.fight = createFight(world, speciesById('golden-mahseer'));
    world.fight.behaviour = 'runner';
    world.fight.progress = 0.46;
    world.fight.tension = 0.58;
    world.fight.leapT = 0.45;
    world.fight.leaps = 1;
    setMessage(world, 'Golden Mahseer on! It is running — release SPACE, let it run.');
    world.messageT = 99;
  } else if (name === 'atlas') {
    world.screen = 'atlas';
    world.codex = new Set(['dawn-dace', 'pool-perch', 'reed-catfish', 'first-light-trout',
      'foam-chub', 'boulder-barb', 'rapid-pike', 'gorge-trout']);
  } else if (name === 'audit') {
    world.clock = 360;
    world.runCoins = 1240;
    world.coins = 1240;
    world.castsMade = 31;
    world.caughtCount = 9;
    world.fishLost = 2;
    world.anchorsUsed = 2;
    world.anchorDelay = 16;
    world.codex = new Set(['dawn-dace', 'mist-minnow', 'pool-perch', 'reed-catfish',
      'first-light-trout', 'foam-chub', 'boulder-barb', 'rapid-pike', 'slot-eel',
      'golden-mahseer', 'gorge-trout', 'seam-darter']);
    world.catchLog = [
      { speciesId: 'golden-mahseer', name: 'Golden Mahseer', kg: 6.4, value: 696, note: 'sold +696c', order: false },
      { speciesId: 'gorge-trout', name: 'Gorge Trout', kg: 1.9, value: 0, note: 'market crate 1/2', order: true },
      { speciesId: 'slot-eel', name: 'Slot Eel', kg: 2.1, value: 242, note: 'sold +242c', order: false },
    ];
    world.bestCatch = world.catchLog[0];
    world.orders[0].have = 1;
    world.orders[1].have = 2;
    world.orders[1].status = 'done';
    finishRun(world);
    world.screen = 'audit';
    setMessage(world, 'Take-out reached at dusk. Spend campaign coins before the next run.');
    world.messageT = 99;
  }
  world.events.length = 0;
}

if (shot) stageShot(shot);

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!shot) {
    accumulator += elapsed;
    input.steer = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
    if (keys.has(' ') && world.phase === PHASE_FIGHT) input.reel = true;
    while (accumulator >= STEP) {
      updateWorld(world, STEP, input);
      accumulator -= STEP;
    }
    drainEvents();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d161f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  drawScene(ctx, world);
  drawHud(ctx, world);
}
requestAnimationFrame(frame);
