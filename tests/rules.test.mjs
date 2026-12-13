// RAPIDLINE rule tests: the anchor-or-drift arithmetic, the daylight clock,
// market-crate orders and the fight clock hold. Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateAnchor, biteChanceFor, createWorld, dilemmaEV, landCatch, updateWorld,
} from '../game/src/world.js';
import { speciesById, SPECIES } from '../game/src/species.js';
import { STRETCHES, TIMING } from '../game/src/config.js';

function rapidsWorld(lureIndex, laneIndex) {
  const world = createWorld(20261214);
  world.clock = 104; // Midday Rapids, 76s before the Gorge window
  world.lureIndex = lureIndex;
  world.laneIndex = laneIndex;
  world.targetId = 'golden-mahseer';
  return world;
}

test('cover state: Deep Jig in the eddy prices anchor 287c over drift 260c', () => {
  const ev = dilemmaEV(rapidsWorld(2, 0));
  assert.equal(ev.anchorBite, 18);
  assert.equal(ev.driftBite, 9);
  assert.equal(ev.gorgeBite, 24);
  assert.equal(ev.anchorCasts, 2);
  assert.equal(ev.gorgeCastsAnchor, 4);
  assert.equal(ev.gorgeCastsDrift, 6);
  assert.equal(ev.anchorEV, 287);
  assert.equal(ev.driftEV, 260);
  assert.ok(Math.abs(ev.anchorEV - ev.driftEV) / ev.anchorEV <= 0.10);
});

test('reversal state: Spoon in the current flips the right choice to drift', () => {
  const ev = dilemmaEV(rapidsWorld(1, 1));
  assert.equal(ev.anchorBite, 12);
  assert.equal(ev.driftBite, 6);
  assert.equal(ev.gorgeBite, 32);
  assert.equal(ev.anchorEV, 300);
  assert.equal(ev.driftEV, 342);
  assert.ok(ev.driftEV > ev.anchorEV);
});

test('anchor buys exactly 2 casts for exactly 16s of daylight', () => {
  const world = rapidsWorld(2, 0);
  const before = world.clock;
  assert.equal(activateAnchor(world), true);
  assert.equal(world.anchoredCastsLeft, TIMING.anchorCasts);
  assert.equal(world.clock - before, TIMING.anchorDaylightCost);
  assert.equal(world.anchorDelay, 16);
  assert.equal(biteChanceFor(world, speciesById('golden-mahseer')), 18);
});

test('drifting past the spot halves the featured bite rate', () => {
  const world = rapidsWorld(2, 0);
  assert.equal(biteChanceFor(world, speciesById('golden-mahseer')), 9);
});

test('order fish pay nothing until the crate fills, then the full bonus', () => {
  const world = createWorld(7);
  const perch = speciesById('pool-perch');
  landCatch(world, perch);
  assert.equal(world.coins, 0);
  assert.equal(world.orders[1].have, 1);
  world.phase = 'idle';
  landCatch(world, perch);
  assert.equal(world.orders[1].status, 'done');
  assert.equal(world.coins, 280);
});

test('the daylight clock is held during a fight', () => {
  const world = rapidsWorld(2, 0);
  world.phase = 'fight';
  world.cast = { speciesId: 'golden-mahseer', anchored: true };
  world.fight = {
    speciesId: 'golden-mahseer', behaviour: 'holder', behaviourT: 0, behaviourFor: 99,
    progress: 0.1, tension: 0.2, redT: 0, fishX: 0.7, fishY: 0.6,
    rockDistance: 1, steer: 0, strength: 1, leaps: 0, leapT: 0,
  };
  const before = world.clock;
  for (let i = 0; i < 120; i += 1) updateWorld(world, 1 / 60, { reel: false, steer: 0 });
  assert.equal(world.clock, before);
});

test('the river has four 90s stretches and twenty species, five per stretch', () => {
  assert.equal(STRETCHES.length, 4);
  assert.equal(TIMING.stretchSeconds, 90);
  assert.equal(SPECIES.length, 20);
  for (const stretch of STRETCHES) {
    assert.equal(SPECIES.filter((s) => s.stretch === stretch.id).length, 5);
  }
});
