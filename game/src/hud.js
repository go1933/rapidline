// RAPIDLINE HUD: one daylight clock, market orders, catch log, target card,
// gear choices, the anchor-or-drift dilemma priced live, river atlas with the
// codex and EV table, and the take-out audit with the shop.

import { CAMPAIGN_RUNS, LANES, LINES, LURES, SHOP, STRETCHES, TIMING, VIEW } from './config.js';
import { SPECIES, speciesById } from './species.js';
import {
  PHASE_BITE, PHASE_CHARGE, PHASE_FIGHT, PHASE_IDLE, PHASE_LANDED,
  biteChanceFor, codexCount, currentLine, currentLure, currentStretch,
  daylightLeft, dilemmaEV, dilemmaVisible, gorgeWindowSeconds, stretchClock,
  stretchIndexAt, targetSpecies,
} from './world.js';
import { BEHAVIOURS } from './fight.js';
import { drawFish, roundRect } from './render.js';

export const clickRegions = [];

const INK = '#f4ecd8';
const DIM = '#c9bfa4';
const PANEL = 'rgba(16,26,34,0.78)';
const PANEL_EDGE = 'rgba(244,236,216,0.28)';
const GOLD = '#f2c14e';
const TEAL = '#57c7b8';
const RED = '#f07a5a';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, world) {
  clickRegions.length = 0;
  drawTopBar(ctx, world);
  if (world.screen === 'atlas') { drawAtlas(ctx, world); return; }
  if (world.screen === 'audit') { drawAudit(ctx, world); return; }
  drawOrdersAndLog(ctx, world);
  drawTargetAndGear(ctx, world);
  if (dilemmaVisible(world)) drawDilemma(ctx, world);
  if (world.phase === PHASE_FIGHT) drawTension(ctx, world);
  if (world.phase === PHASE_BITE) drawBitePrompt(ctx, world);
  if (world.phase === PHASE_CHARGE) drawPower(ctx, world);
  if (world.phase === PHASE_LANDED && world.landed) drawLandedCard(ctx, world);
  drawBottomBar(ctx, world);
}

function drawTopBar(ctx, world) {
  const stretch = currentStretch(world);
  ctx.fillStyle = 'rgba(12,20,28,0.88)';
  ctx.fillRect(0, 0, VIEW.width, 66);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 66, VIEW.width, 3);
  text(ctx, 'RAPIDLINE', 20, 34, 27, INK, 'left', '800');
  text(ctx, 'fish before the river takes the spot', 20, 56, 13.5, DIM);
  text(ctx, stretch.name.toUpperCase(), 465, 32, 21, INK, 'center', '800');
  const phaseNote = world.phase === PHASE_FIGHT ? 'fight — clock held'
    : world.anchoredCastsLeft > 0 ? 'anchored · ' + world.anchoredCastsLeft + ' cast' + (world.anchoredCastsLeft > 1 ? 's' : '') + ' held'
    : stretch.note;
  text(ctx, phaseNote, 465, 55, 12.5, TEAL, 'center');
  // stretch progress pips on the one clock
  for (let i = 0; i < 4; i += 1) {
    const x = 610 + i * 46;
    ctx.fillStyle = i < stretchIndexAt(world.clock) ? GOLD : i === stretchIndexAt(world.clock) ? TEAL : 'rgba(244,236,216,0.25)';
    roundRect(ctx, x, 18, 38, 12, 6);
    ctx.fill();
    text(ctx, ['DAWN', 'MID', 'AFT', 'DUSK'][i], x + 19, 48, 10.5, DIM, 'center', '700');
  }
  const left = Math.ceil(daylightLeft(world));
  text(ctx, 'DAYLIGHT ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'), 1010, 34, 24, left <= 45 ? RED : INK, 'right', '800');
  const stretchLeft = Math.max(0, Math.ceil(TIMING.stretchSeconds - stretchClock(world)));
  text(ctx, 'stretch ends in ' + stretchLeft + 's · run ' + world.run + '/' + CAMPAIGN_RUNS, 1010, 56, 13, DIM, 'right');
  text(ctx, world.coins + 'c', 1260, 34, 24, GOLD, 'right', '800');
  text(ctx, 'caught ' + world.caughtCount + ' · codex ' + codexCount(world) + '/20', 1260, 56, 13, DIM, 'right');
}

function orderLine(ctx, world, order, x, y, w) {
  const species = speciesById(order.speciesId);
  const stretch = STRETCHES.find((s) => s.id === order.stretchId);
  const done = order.status === 'done';
  const expired = order.status === 'expired';
  drawFish(ctx, species, x + 30, y - 8, 52, 0, false);
  text(ctx, species.name, x + 64, y - 8, 16, expired ? DIM : INK, 'left', '700');
  text(ctx, stretch.phase + ' · bonus ' + order.bonusEach * order.need + 'c', x + 64, y + 12, 12.5, DIM);
  const label = done ? 'DONE +' + order.bonusEach * order.need + 'c' : expired ? 'EXPIRED' : order.have + '/' + order.need;
  text(ctx, label, x + w - 10, y - 6, 16, done ? TEAL : expired ? RED : GOLD, 'right', '800');
  for (let i = 0; i < order.need; i += 1) {
    ctx.fillStyle = i < order.have ? GOLD : 'rgba(244,236,216,0.22)';
    ctx.beginPath();
    ctx.arc(x + w - 16 - i * 18, y + 12, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOrdersAndLog(ctx, world) {
  panel(ctx, 16, 80, 252, 196);
  text(ctx, 'MARKET ORDERS', 30, 106, 15, GOLD, 'left', '800');
  text(ctx, 'order fish go in the crate,', 30, 124, 12, DIM);
  text(ctx, 'paid only when the order fills', 30, 140, 12, DIM);
  world.orders.forEach((order, i) => orderLine(ctx, world, order, 24, 176 + i * 38, 236));
  panel(ctx, 16, 288, 252, 218);
  text(ctx, 'CATCH LOG', 30, 314, 15, GOLD, 'left', '800');
  text(ctx, world.runCoins + 'c · ' + world.castsMade + ' casts', 254, 314, 12, DIM, 'right');
  if (world.catchLog.length === 0) {
    text(ctx, 'Nothing landed yet.', 30, 344, 14, DIM);
    text(ctx, 'The first spot is already', 30, 366, 14, DIM);
    text(ctx, 'sliding downstream.', 30, 388, 14, DIM);
  }
  world.catchLog.slice(0, 5).forEach((entry, i) => {
    const y = 344 + i * 34;
    const species = speciesById(entry.speciesId);
    drawFish(ctx, species, 48, y - 6, 48, 0, false);
    text(ctx, entry.name, 78, y - 4, 14.5, INK, 'left', '700');
    text(ctx, entry.kg.toFixed(1) + 'kg · ' + entry.note, 78, y + 13, 12, entry.value > 0 ? GOLD : DIM);
  });
}

function drawTargetAndGear(ctx, world) {
  const x = 1006;
  const w = 258;
  const target = targetSpecies(world);
  const chance = biteChanceFor(world, target);
  panel(ctx, x, 80, w, 196);
  text(ctx, 'TARGET  (Q / E)', x + 14, 106, 14, GOLD, 'left', '800');
  text(ctx, LANES[world.laneIndex].name, x + w - 14, 106, 13, TEAL, 'right', '700');
  drawFish(ctx, target, x + 86, 146, 128, 0, false);
  text(ctx, chance + '%', x + w - 16, 158, 34, chance >= 20 ? TEAL : chance > 0 ? GOLD : RED, 'right', '800');
  text(ctx, 'bite / cast', x + w - 16, 176, 12, DIM, 'right');
  text(ctx, target.name, x + 14, 202, 19, INK, 'left', '800');
  const worth = target.id === 'gorge-trout'
    ? 'order bonus 600c for 2'
    : target.price + 'c · ' + target.kg[0] + '–' + target.kg[1] + 'kg';
  text(ctx, worth + ' · ' + target.behavior, x + 14, 224, 13, DIM);
  let read = 'wants ' + target.lane + ' water · ' + target.lure + ' band';
  if (target.id === 'golden-mahseer' && chance === 0) read = 'landed already — gone this run';
  if (target.id === 'gorge-trout' && world.clock >= 180) {
    const windowLeft = Math.max(0, Math.ceil(gorgeWindowSeconds(world) - stretchClock(world)));
    read = windowLeft > 0 ? 'the run passes in ' + windowLeft + 's of daylight' : 'the run has passed — stragglers 4%';
  }
  text(ctx, read, x + 14, 246, 13, TEAL);
  text(ctx, 'anchors left ' + world.anchorsLeft + (world.anchoredCastsLeft > 0 ? ' · ANCHORED ' + world.anchoredCastsLeft : ''), x + 14, 266, 13.5, world.anchoredCastsLeft > 0 ? GOLD : DIM, 'left', '700');

  panel(ctx, x, 288, w, 218);
  text(ctx, 'GEAR', x + 14, 314, 15, GOLD, 'left', '800');
  text(ctx, 'keys 1–3 · L line', x + w - 14, 314, 12, DIM, 'right');
  LURES.forEach((lure, i) => {
    const y = 326 + i * 40;
    const active = world.lureIndex === i;
    ctx.fillStyle = active ? 'rgba(242,193,78,0.18)' : 'rgba(244,236,216,0.05)';
    roundRect(ctx, x + 10, y, w - 20, 34, 8);
    ctx.fill();
    if (active) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke(); }
    ctx.fillStyle = lure.color;
    ctx.beginPath();
    ctx.ellipse(x + 34, y + 17, 12, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, (i + 1) + ' ' + lure.name, x + 56, y + 22, 15.5, INK, 'left', '700');
    text(ctx, lure.note, x + w - 16, y + 22, 11.5, DIM, 'right');
    clickRegions.push({ x: x + 10, y, w: w - 20, h: 34, action: 'lure', index: i });
  });
  const line = currentLine(world);
  text(ctx, 'Line: ' + line.name, x + 14, 466, 15, INK, 'left', '700');
  text(ctx, line.note, x + 14, 486, 12, DIM);
  clickRegions.push({ x: x + 10, y: 446, w: w - 20, h: 46, action: 'line' });
}

function drawDilemma(ctx, world) {
  const ev = dilemmaEV(world);
  const fighting = world.phase === PHASE_FIGHT;
  const anchoredChoice = fighting && world.cast.anchored;
  const y = fighting ? 578 : 548;
  const decisionClock = anchoredChoice || world.anchoredCastsLeft > 0 ? world.clock - ev.anchorCost : world.clock;
  const marginDrift = Math.max(0, Math.round(180 - decisionClock));
  const marginAnchor = Math.max(0, marginDrift - ev.anchorCost);
  const caption = fighting ? 'THE DECISION YOU MADE — EV includes 85% fight success'
    : 'GOLDEN MAHSEER EDDY — anchor or drift? EV includes 85% fight success';
  ctx.save();
  ctx.font = '800 17px system-ui, "Segoe UI", sans-serif';
  const captionW = ctx.measureText(caption).width + 36;
  ctx.fillStyle = 'rgba(12,20,28,0.78)';
  roundRect(ctx, 640 - captionW / 2, y - 36, captionW, 28, 14);
  ctx.fill();
  ctx.restore();
  text(ctx, caption, 640, y - 16, 17, INK, 'center', '800');
  const chip = (cx, title, evValue, lines, chosen, color, action) => {
    ctx.fillStyle = chosen ? 'rgba(242,193,78,0.92)' : 'rgba(16,26,34,0.9)';
    roundRect(ctx, cx, y, 302, 84, 14);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = chosen ? 3.5 : 2.2;
    ctx.stroke();
    const ink = chosen ? '#23180c' : INK;
    const dim = chosen ? '#5d4620' : DIM;
    text(ctx, title, cx + 16, y + 31, 21, ink, 'left', '800');
    text(ctx, 'EV ' + evValue + 'c', cx + 286, y + 36, 31, chosen ? '#23180c' : GOLD, 'right', '800');
    lines.forEach((line, i) => text(ctx, line, cx + 16, y + 54 + i * 20, 12.5, dim));
    if (!fighting) clickRegions.push({ x: cx, y, w: 302, h: 84, action });
  };
  chip(322, '⚓ ANCHOR', ev.anchorEV, [
    ev.anchorCasts + ' casts at ' + ev.anchorBite + '% · Mahseer ' + ev.mahseerPrice + 'c',
    '−' + ev.anchorCost + 's daylight · margin ' + marginDrift + '→' + marginAnchor + 's · Gorge ×' + ev.gorgeCastsAnchor,
  ], anchoredChoice, GOLD, 'anchor');
  chip(640, 'DRIFT ON →', ev.driftEV, [
    '1 cast at ' + ev.driftBite + '% as the spot slides past',
    'margin ' + marginDrift + 's kept · Gorge ×' + ev.gorgeCastsDrift + ' at ' + ev.gorgeBite + '%',
  ], fighting && !anchoredChoice, TEAL, 'drift');
}

function drawTension(ctx, world) {
  const fight = world.fight;
  const behaviour = BEHAVIOURS[fight.behaviour];
  const x = 370;
  const w = 540;
  const y = 500;
  panel(ctx, x - 14, y - 34, w + 28, 78);
  text(ctx, behaviour.label, x, y - 10, 17, behaviour.color, 'left', '800');
  text(ctx, behaviour.hint + '  ·  SPACE reel · A/D steer', x + w, y - 10, 13.5, DIM, 'right');
  // tension bar with red zone
  ctx.fillStyle = 'rgba(244,236,216,0.14)';
  roundRect(ctx, x, y, w, 16, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(240,90,60,0.4)';
  ctx.fillRect(x + w * 0.85, y, w * 0.15, 16);
  ctx.fillStyle = fight.tension >= 0.85 ? RED : fight.tension >= 0.6 ? GOLD : TEAL;
  roundRect(ctx, x, y, Math.max(10, w * Math.min(1, fight.tension)), 16, 8);
  ctx.fill();
  text(ctx, 'TENSION', x, y + 34, 12, DIM, 'left', '700');
  // progress to the raft
  ctx.fillStyle = 'rgba(244,236,216,0.14)';
  roundRect(ctx, x + 150, y + 24, w - 150, 9, 5);
  ctx.fill();
  ctx.fillStyle = GOLD;
  roundRect(ctx, x + 150, y + 24, Math.max(8, (w - 150) * fight.progress), 9, 5);
  ctx.fill();
  text(ctx, 'to raft ' + Math.round(fight.progress * 100) + '%', x + w, y + 34, 12, DIM, 'right', '700');
}

function drawBitePrompt(ctx, world) {
  const pulse = 1 + Math.sin(world.time * 14) * 0.05;
  ctx.save();
  ctx.translate(640, 196);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(200,60,36,0.94)';
  roundRect(ctx, -150, -30, 300, 58, 16);
  ctx.fill();
  text(ctx, 'BITE!  SPACE — HOOK IT', 0, 8, 24, '#fff6e8', 'center', '800');
  ctx.restore();
}

function drawPower(ctx, world) {
  const x = 470;
  const w = 340;
  panel(ctx, x - 14, 500, w + 28, 62);
  text(ctx, 'CAST POWER — release SPACE', x, 524, 14, INK, 'left', '800');
  ctx.fillStyle = 'rgba(244,236,216,0.14)';
  roundRect(ctx, x, 534, w, 14, 7);
  ctx.fill();
  ctx.fillStyle = currentLure(world).color;
  roundRect(ctx, x, 534, Math.max(10, w * world.cast.power), 14, 7);
  ctx.fill();
}

function drawLandedCard(ctx, world) {
  const landed = world.landed;
  panel(ctx, 430, 150, 420, 86);
  drawFish(ctx, landed.species, 510, 192, 118, 0, false);
  text(ctx, landed.species.name + '  ' + landed.kg.toFixed(1) + 'kg', 586, 188, 21, INK, 'left', '800');
  text(ctx, landed.note, 586, 214, 16, landed.value > 0 ? GOLD : TEAL, 'left', '700');
}

function drawBottomBar(ctx, world) {
  ctx.fillStyle = 'rgba(12,20,28,0.88)';
  ctx.fillRect(0, 668, VIEW.width, 52);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 668, VIEW.width, 3);
  const message = world.messageT > 0 ? world.message : 'Hold SPACE to cast · A/D row lanes · F anchor · Q/E target · TAB atlas';
  text(ctx, message, 20, 700, 16, INK, 'left', '600');
  text(ctx, 'seed ' + world.seed, 1260, 700, 12.5, DIM, 'right');
}

function drawAtlas(ctx, world) {
  ctx.fillStyle = 'rgba(10,17,24,0.82)';
  ctx.fillRect(0, 69, VIEW.width, VIEW.height - 69);
  text(ctx, 'RIVER ATLAS — one daylight clock, four 90s stretches', 640, 112, 26, INK, 'center', '800');
  // river map: four stretch bands with lanes
  STRETCHES.forEach((stretch, i) => {
    const x = 40 + i * 302;
    const active = stretchIndexAt(world.clock) === i;
    ctx.fillStyle = stretch.water[0];
    roundRect(ctx, x, 130, 286, 118, 12);
    ctx.fill();
    if (active) { ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.fillStyle = stretch.cliffFar;
    ctx.beginPath();
    ctx.moveTo(x, 176);
    ctx.lineTo(x + 60, 130);
    ctx.lineTo(x + 150, 164);
    ctx.lineTo(x + 220, 130);
    ctx.lineTo(x + 286, 170);
    ctx.lineTo(x + 286, 130);
    ctx.lineTo(x, 130);
    ctx.closePath();
    ctx.fill();
    text(ctx, stretch.phase, x + 14, 158, 15, '#fff6e8', 'left', '800');
    text(ctx, stretch.name, x + 14, 202, 16.5, '#fff6e8', 'left', '800');
    text(ctx, 'current ×' + stretch.current.toFixed(2) + ' · 90s', x + 14, 218, 12.5, 'rgba(255,246,232,0.85)');
    LANES.forEach((lane, j) => {
      const lx = x + 52 + j * 92;
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(lx, 234, 34, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      text(ctx, lane.kind === 'eddy' ? 'eddy' : 'current', lx, 237.5, 9.5, 'rgba(255,246,232,0.9)', 'center', '700');
    });
    if (i < 3) text(ctx, '›', x + 292, 196, 30, GOLD, 'center', '800');
  });
  // codex grid grouped by stretch
  text(ctx, 'CODEX ' + codexCount(world) + '/20 — silhouette, lane and lure band per species', 40, 282, 17, GOLD, 'left', '800');
  STRETCHES.forEach((stretch, i) => {
    const x = 40 + i * 302;
    SPECIES.filter((s) => s.stretch === stretch.id).forEach((species, j) => {
      const y = 300 + j * 52;
      const known = world.codex.has(species.id);
      ctx.fillStyle = known ? 'rgba(242,193,78,0.10)' : 'rgba(244,236,216,0.04)';
      roundRect(ctx, x, y, 286, 46, 9);
      ctx.fill();
      drawFish(ctx, species, x + 52, y + 23, 84, 0, !known);
      text(ctx, known ? species.name : '· · ·', x + 104, y + 21, 14.5, known ? INK : DIM, 'left', '700');
      text(ctx, species.lane + ' · ' + species.lure + ' · ' + (species.id === 'gorge-trout' ? 'order 600c/2' : species.price + 'c'), x + 104, y + 39, 12, DIM);
    });
  });
  // EV arithmetic for both locked states, computed from the live bite table
  const evCover = evFor(world, 2, 0);
  const evReverse = evFor(world, 1, 1);
  panel(ctx, 40, 572, 1200, 108);
  text(ctx, 'ANCHOR-OR-DRIFT ARITHMETIC (q = bite × 0.85 fight success; order fish pay only the 600c completion bonus)', 60, 600, 15.5, GOLD, 'left', '800');
  text(ctx, 'Deep Jig · eddy:   anchor 2 casts at 18% + Gorge ' + evCover.gorgeCastsAnchor + ' casts at 24%  →  EV ' + evCover.anchorEV + 'c      drift 1 cast at 9% + Gorge ' + evCover.gorgeCastsDrift + ' casts  →  EV ' + evCover.driftEV + 'c', 60, 630, 14, INK);
  text(ctx, 'Spoon · current:   anchor 2 casts at 12% + Gorge ' + evReverse.gorgeCastsAnchor + ' casts at 32%  →  EV ' + evReverse.anchorEV + 'c      drift 1 cast at 6% + Gorge ' + evReverse.gorgeCastsDrift + ' casts  →  EV ' + evReverse.driftEV + 'c   (choice flips with lure + lane)', 60, 656, 14, TEAL);
  text(ctx, 'TAB / ESC back', 1220, 600, 13, DIM, 'right');
}

function evFor(world, lureIndex, laneIndex) {
  const lure = world.lureIndex;
  const lane = world.laneIndex;
  world.lureIndex = lureIndex;
  world.laneIndex = laneIndex;
  const ev = dilemmaEV(world);
  world.lureIndex = lure;
  world.laneIndex = lane;
  return ev;
}

function drawAudit(ctx, world) {
  ctx.fillStyle = 'rgba(10,17,24,0.55)';
  ctx.fillRect(0, 69, VIEW.width, VIEW.height - 69);
  panel(ctx, 250, 96, 500, 556);
  text(ctx, 'TAKE-OUT AUDIT', 280, 150, 30, INK, 'left', '800');
  text(ctx, 'run ' + world.run + ' of ' + CAMPAIGN_RUNS + ' · daylight spent', 280, 176, 15, DIM);
  const rows = [
    ['Coins this run', world.runCoins + 'c'],
    ['Campaign coins', world.coins + 'c'],
    ['Fish landed / lost', world.caughtCount + ' / ' + world.fishLost],
    ['Casts made', String(world.castsMade)],
    ['Anchors used', world.anchorsUsed + '  (' + world.anchorDelay + 's gorge delay)'],
    ['Codex', codexCount(world) + '/20 species'],
  ];
  rows.forEach((row, i) => {
    const y = 216 + i * 34;
    text(ctx, row[0], 280, y, 16.5, DIM);
    text(ctx, row[1], 720, y, 17, INK, 'right', '800');
  });
  if (world.bestCatch) {
    const best = speciesById(world.bestCatch.speciesId);
    drawFish(ctx, best, 356, 446, 140, 0, false);
    text(ctx, 'BEST OF THE RUN', 448, 432, 13, GOLD, 'left', '800');
    text(ctx, world.bestCatch.name + ' ' + world.bestCatch.kg.toFixed(1) + 'kg', 448, 458, 19, INK, 'left', '800');
    text(ctx, world.bestCatch.note, 448, 482, 14.5, DIM);
  }
  text(ctx, 'ORDERS', 280, 528, 14, GOLD, 'left', '800');
  world.orders.forEach((order, i) => orderLine(ctx, world, order, 272, 556 + i * 36, 456));
  // shop
  panel(ctx, 782, 96, 430, 556);
  text(ctx, 'TAKE-OUT SHOP', 812, 150, 26, INK, 'left', '800');
  text(ctx, 'spend campaign coins before the next run', 812, 176, 14.5, DIM);
  SHOP.forEach((item, i) => {
    const y = 200 + i * 82;
    const owned = world.owned.has(item.id);
    const afford = world.coins >= item.price;
    ctx.fillStyle = owned ? 'rgba(87,199,184,0.14)' : 'rgba(244,236,216,0.05)';
    roundRect(ctx, 802, y, 390, 70, 10);
    ctx.fill();
    text(ctx, (i + 1) + '  ' + item.name, 822, y + 28, 17.5, INK, 'left', '800');
    text(ctx, owned ? 'OWNED' : item.price + 'c', 1172, y + 30, 17, owned ? TEAL : afford ? GOLD : RED, 'right', '800');
    text(ctx, item.note, 822, y + 54, 13, DIM);
    if (!owned) clickRegions.push({ x: 802, y, w: 390, h: 70, action: 'buy', index: i });
  });
  const last = world.run >= CAMPAIGN_RUNS;
  ctx.fillStyle = GOLD;
  roundRect(ctx, 812, 536, 370, 48, 12);
  ctx.fill();
  text(ctx, last ? 'ENTER — NEW CAMPAIGN' : 'ENTER — RUN ' + (world.run + 1) + ' AT DAWN', 997, 567, 18, '#23180c', 'center', '800');
  clickRegions.push({ x: 812, y: 536, w: 370, h: 48, action: 'next' });
}
