// RAPIDLINE world rules: the daylight clock, drifting spots, targeted casts,
// anchors that buy casts with daylight, market orders and the anchor-or-drift
// dilemma priced from the same bite table the casts actually roll against.

import { CAMPAIGN_RUNS, LANES, LINES, LURES, SHOP, STRETCHES, TIMING } from './config.js';
import { FEATURED, SPECIES, speciesById, speciesInStretch } from './species.js';
import { makeRng } from './random.js';
import { createFight, updateFight } from './fight.js';

export const PHASE_IDLE = 'idle';
export const PHASE_CHARGE = 'charge';
export const PHASE_DRIFT = 'drift';
export const PHASE_BITE = 'bite';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROW = 'row';
export const PHASE_LANDED = 'landed';

// Anchored bite rate (percent per cast) for a stretch's featured spot fish,
// by lure and lane kind. Drifting past the spot halves it. The Midday Rapids
// row is the dilemma table: Deep Jig in the eddy 18, Spoon in the current 12.
const FEATURED_BITE = {
  'jig:eddy': 18, 'spoon:current': 12, 'spoon:eddy': 11,
  'jig:current': 10, 'popper:eddy': 7, 'popper:current': 5,
};
// Gorge Trout run on the seam: a spoon out-fishes the jig for them.
const BITE_BY_LURE = {
  'gorge-trout': { jig: 24, spoon: 32, popper: 10 },
};

export function createWorld(seed) {
  const world = {
    seed,
    rng: makeRng(seed),
    screen: 'play', // play | atlas | audit
    run: 1,
    coins: 0,
    codex: new Set(),
    owned: new Set(),
    lineId: 'standard',
    time: 0,
    message: '',
    messageT: 0,
    events: [],
  };
  startRun(world, 1);
  return world;
}

export function startRun(world, run) {
  world.run = run;
  world.clock = 0;
  world.laneIndex = 0;
  world.lureIndex = 0;
  world.phase = PHASE_IDLE;
  world.cast = null;
  world.fight = null;
  world.landed = null;
  world.rowing = null;
  world.anchorsLeft = world.owned.has('anchor-upgrade') ? 1 : TIMING.anchorsPerRun;
  world.anchoredCastsLeft = 0;
  world.anchoredStretchId = null;
  world.castsMade = 0;
  world.caughtCount = 0;
  world.fishLost = 0;
  world.runCoins = 0;
  world.anchorsUsed = 0;
  world.anchorDelay = 0;
  world.bestCatch = null;
  world.catchLog = [];
  world.orders = makeOrders(world, run);
  world.targetId = defaultTargetId(world);
  const target = speciesById(world.targetId);
  world.lureIndex = Math.max(0, LURES.findIndex((l) => l.id === target.lure));
  setMessage(world, 'Run ' + run + ' — Dawn Calm Pool. Hold SPACE to cast at the ' + target.name + '.');
}

function makeOrders(world, run) {
  const rotating = [
    [{ speciesId: 'pool-perch', need: 2, bonusEach: 140 }, { speciesId: 'ember-perch', need: 2, bonusEach: 220 }],
    [{ speciesId: 'boulder-barb', need: 2, bonusEach: 170 }, { speciesId: 'flathead-mullet', need: 2, bonusEach: 160 }],
    [{ speciesId: 'shadow-bream', need: 2, bonusEach: 180 }, { speciesId: 'dusk-gudgeon', need: 3, bonusEach: 90 }],
  ][(run - 1) % 3];
  const orders = [
    { speciesId: 'gorge-trout', need: 2, bonusEach: 300, have: 0, status: 'active' },
    ...rotating.map((o) => ({ ...o, have: 0, status: 'active' })),
  ];
  for (const order of orders) order.stretchId = speciesById(order.speciesId).stretch;
  return orders;
}

export function stretchIndexAt(clock) {
  return Math.min(STRETCHES.length - 1, Math.floor(clock / TIMING.stretchSeconds));
}

export function currentStretch(world) {
  if (world.anchoredCastsLeft > 0 && world.anchoredStretchId) {
    return STRETCHES.find((s) => s.id === world.anchoredStretchId);
  }
  return STRETCHES[stretchIndexAt(world.clock)];
}

export function stretchClock(world) {
  return world.clock - stretchIndexAt(world.clock) * TIMING.stretchSeconds;
}

export function daylightLeft(world) {
  return Math.max(0, STRETCHES.length * TIMING.stretchSeconds - world.clock);
}

function defaultTargetId(world) {
  const stretch = currentStretch(world);
  const orderHere = world.orders.find((o) => o.status === 'active' && o.stretchId === stretch.id);
  if (orderHere) return orderHere.speciesId;
  return FEATURED[stretch.id];
}

export function targetSpecies(world) {
  const stretch = currentStretch(world);
  const pool = speciesInStretch(stretch.id);
  return pool.find((s) => s.id === world.targetId) || speciesById(defaultTargetId(world));
}

export function cycleTarget(world, dir) {
  const pool = speciesInStretch(currentStretch(world).id);
  const index = Math.max(0, pool.findIndex((s) => s.id === world.targetId));
  world.targetId = pool[(index + dir + pool.length) % pool.length].id;
  world.events.push('tick');
}

export function laneKind(world) {
  return LANES[world.laneIndex].kind;
}

export function currentLure(world) {
  return LURES[world.lureIndex];
}

export function currentLine(world) {
  return LINES.find((l) => l.id === world.lineId);
}

/**
 * Bite chance in percent per completed targeted cast. Featured spot fish use
 * the spot table (full rate anchored, half rate drifting past); every other
 * species scales its base rate by lane and lure match. The line multiplies.
 */
export function biteChanceFor(world, species, opts = {}) {
  const lureId = opts.lureId || currentLure(world).id;
  const kind = opts.laneKind || laneKind(world);
  const anchored = opts.anchored ?? world.anchoredCastsLeft > 0;
  let chance;
  if (species.id === 'golden-mahseer' && world.catchLog.some((c) => c.speciesId === species.id)) {
    return 0; // the boss leaves the eddy for the rest of the run once landed
  }
  if (species.id === 'gorge-trout' && world.clock >= 2 * TIMING.stretchSeconds
      && stretchClock(world) >= gorgeWindowSeconds(world)) {
    chance = 4 * (kind === species.lane ? 1 : 0.5); // the run has passed; stragglers only
  } else if (FEATURED[species.stretch] === species.id) {
    const tableRate = FEATURED_BITE[lureId + ':' + kind] ?? 6;
    chance = tableRate * (species.bite / 18) * (anchored ? 1 : 0.5);
  } else if (BITE_BY_LURE[species.id]) {
    chance = BITE_BY_LURE[species.id][lureId] * (kind === species.lane ? 1 : 0.5);
  } else {
    const laneFactor = kind === species.lane ? 1 : 0.45;
    const lureFactor = lureId === species.lure ? 1 : lureBandDistance(lureId, species.lure) === 1 ? 0.55 : 0.3;
    chance = species.bite * laneFactor * lureFactor;
  }
  chance *= currentLine(world).biteBonus;
  return Math.round(chance * 10) / 10;
}

function lureBandDistance(a, b) {
  const order = ['popper', 'spoon', 'jig'];
  return Math.abs(order.indexOf(a) - order.indexOf(b));
}

function atLeastOne(p, casts) {
  return 1 - Math.pow(1 - p, casts);
}

function atLeastNeed(p, casts, need) {
  let total = 0;
  for (let k = need; k <= casts; k += 1) {
    total += binomial(casts, k) * Math.pow(p, k) * Math.pow(1 - p, casts - k);
  }
  return total;
}

function binomial(n, k) {
  let result = 1;
  for (let i = 0; i < k; i += 1) result = (result * (n - i)) / (i + 1);
  return result;
}

/**
 * The anchor-or-drift dilemma at the Golden Mahseer eddy, priced live from the
 * bite table: anchoring buys exactly 2 casts at the full spot rate and costs
 * 16s of daylight, which is 2 of the 6 Gorge Trout casts in the order window
 * (the first 48s of Afternoon Gorge); drifting gets 1 cast at half rate and
 * keeps all 6. Order fish are not sold separately, so the order side is the
 * completion bonus only. Fight success 85% is inside every q.
 */
// The Gorge Trout run lasts the first 48 daylight seconds of Afternoon Gorge,
// minus the daylight already spent anchored upstream: anchoring in the rapids
// (16s) leaves a 32s window = 4 casts, drifting leaves 48s = 6 casts.
export function gorgeWindowSeconds(world) {
  return Math.max(0, 48 - world.anchorDelay);
}

export function dilemmaEV(world) {
  const mahseer = speciesById('golden-mahseer');
  const gorgeOrder = world.orders.find((o) => o.speciesId === 'gorge-trout');
  const lureId = currentLure(world).id;
  const kind = laneKind(world);
  const q = TIMING.fightSuccessModel;
  const anchorBite = biteChanceFor(world, mahseer, { lureId, laneKind: kind, anchored: true });
  const driftBite = anchorBite / 2;
  const gorgeBite = (BITE_BY_LURE['gorge-trout'][lureId] || 10) * currentLine(world).biteBonus;
  const anchorCasts = world.owned.has('anchor-upgrade') ? TIMING.anchorUpgradeCasts : TIMING.anchorCasts;
  const bonus = gorgeOrder ? gorgeOrder.bonusEach * gorgeOrder.need : 600;
  const need = gorgeOrder ? Math.max(0, gorgeOrder.need - gorgeOrder.have) : 2;
  const anchorCost = world.owned.has('anchor-upgrade') ? TIMING.anchorUpgradeDaylightCost : TIMING.anchorDaylightCost;
  // While the anchored casts are being fished, price the decision as it stood
  // before this anchor's daylight was spent, so the card does not move mid-fight.
  const anchoredNow = world.anchoredCastsLeft > 0 || (world.cast && world.cast.anchored);
  const windowBefore = Math.max(0, 48 - (world.anchorDelay - (anchoredNow ? anchorCost : 0)));
  const gorgeCastsDrift = Math.floor(windowBefore / TIMING.castCycleSeconds);
  const gorgeCastsAnchor = Math.floor(Math.max(0, windowBefore - anchorCost) / TIMING.castCycleSeconds);
  const anchorEV = atLeastOne((anchorBite / 100) * q, anchorCasts) * mahseer.price
    + atLeastNeed((gorgeBite / 100) * q, gorgeCastsAnchor, need) * bonus;
  const driftEV = atLeastOne((driftBite / 100) * q, 1) * mahseer.price
    + atLeastNeed((gorgeBite / 100) * q, gorgeCastsDrift, need) * bonus;
  return {
    anchorBite, driftBite, gorgeBite, anchorCasts, anchorCost,
    gorgeCastsAnchor, gorgeCastsDrift,
    mahseerPrice: mahseer.price, orderBonus: bonus,
    anchorEV: Math.round(anchorEV), driftEV: Math.round(driftEV),
  };
}

export function dilemmaVisible(world) {
  if (world.screen !== 'play') return false;
  if (world.catchLog.some((c) => c.speciesId === 'golden-mahseer')) return false;
  if (currentStretch(world).id !== 'rapids') return false;
  if (world.phase === PHASE_IDLE) return true;
  return world.phase === PHASE_FIGHT && world.cast && world.cast.speciesId === 'golden-mahseer';
}

export function setMessage(world, text) {
  world.message = text;
  world.messageT = 6;
}

export function rowTo(world, laneIndex) {
  if (world.phase !== PHASE_IDLE || laneIndex === world.laneIndex) return;
  const seconds = world.owned.has('boots') ? 2 : TIMING.rowSeconds;
  world.phase = PHASE_ROW;
  world.rowing = { from: world.laneIndex, to: laneIndex, t: 0, seconds };
  world.events.push('row');
}

export function activateAnchor(world) {
  if (world.phase !== PHASE_IDLE) return false;
  if (world.anchorsLeft <= 0) { setMessage(world, 'No anchors left this run.'); return false; }
  if (world.anchoredCastsLeft > 0) return false;
  const upgraded = world.owned.has('anchor-upgrade');
  const cost = upgraded ? TIMING.anchorUpgradeDaylightCost : TIMING.anchorDaylightCost;
  world.anchoredStretchId = STRETCHES[stretchIndexAt(world.clock)].id;
  world.anchoredCastsLeft = upgraded ? TIMING.anchorUpgradeCasts : TIMING.anchorCasts;
  world.anchorsLeft -= 1;
  world.anchorsUsed += 1;
  if (stretchIndexAt(world.clock) < 2) world.anchorDelay += cost;
  advanceClock(world, cost);
  setMessage(world, 'Anchored: ' + world.anchoredCastsLeft + ' casts held at this spot, ' + cost + 's of daylight spent as the river slides past.');
  world.events.push('anchor');
  return true;
}

export function beginCharge(world) {
  if (world.phase !== PHASE_IDLE) return;
  world.phase = PHASE_CHARGE;
  world.cast = { power: 0, dir: 1 };
}

export function releaseCast(world) {
  if (world.phase !== PHASE_CHARGE) return;
  const species = targetSpecies(world);
  const chance = biteChanceFor(world, species);
  const willBite = world.rng() * 100 < chance;
  world.castsMade += 1;
  world.phase = PHASE_DRIFT;
  world.cast = {
    speciesId: species.id,
    chance,
    power: world.cast.power,
    t: 0,
    biteAt: willBite ? 2.2 + world.rng() * 3.6 : Infinity,
    anchored: world.anchoredCastsLeft > 0,
  };
  world.events.push('cast');
}

export function hookAttempt(world) {
  if (world.phase !== PHASE_BITE) return;
  const species = speciesById(world.cast.speciesId);
  world.phase = PHASE_FIGHT;
  world.fight = createFight(world, species);
  setMessage(world, species.name + ' on! Hold to reel, release when it runs.');
  world.events.push('hook');
}

function completeCast(world) {
  if (world.cast && world.cast.anchored && world.anchoredCastsLeft > 0) {
    world.anchoredCastsLeft -= 1;
    if (world.anchoredCastsLeft === 0) {
      world.anchoredStretchId = null;
      world.targetId = defaultTargetId(world);
    }
  }
  world.cast = null;
  world.fight = null;
  if (world.clock >= STRETCHES.length * TIMING.stretchSeconds) {
    finishRun(world);
  } else {
    world.phase = PHASE_IDLE;
  }
}

export function landCatch(world, species) {
  const kg = Math.round((species.kg[0] + world.rng() * (species.kg[1] - species.kg[0])) * 10) / 10;
  world.codex.add(species.id);
  world.caughtCount += 1;
  const order = world.orders.find((o) => o.status === 'active' && o.speciesId === species.id && o.have < o.need);
  let value = 0;
  let note = '';
  if (order) {
    order.have += 1;
    note = 'market crate ' + order.have + '/' + order.need;
    if (order.have >= order.need) {
      order.status = 'done';
      value = order.bonusEach * order.need;
      note = 'order complete +' + value + 'c';
    }
  } else {
    value = Math.round(species.price * (0.8 + (kg - species.kg[0]) / Math.max(0.1, species.kg[1] - species.kg[0]) * 0.5)
      * (world.owned.has('creel') ? 1.2 : 1));
    note = 'sold +' + value + 'c';
  }
  world.coins += value;
  world.runCoins += value;
  const entry = { speciesId: species.id, name: species.name, kg, value, note, order: Boolean(order) };
  world.catchLog.unshift(entry);
  if (!world.bestCatch || value > world.bestCatch.value) world.bestCatch = entry;
  world.landed = { species, kg, value, note, t: 0 };
  world.phase = PHASE_LANDED;
  setMessage(world, species.name + ' ' + kg.toFixed(1) + 'kg — ' + note + '.');
  world.events.push('land');
}

export function loseFish(world, reason) {
  world.fishLost += 1;
  setMessage(world, reason);
  world.events.push('lose');
  completeCast(world);
}

function advanceClock(world, seconds) {
  const before = stretchIndexAt(world.clock);
  world.clock = Math.min(STRETCHES.length * TIMING.stretchSeconds, world.clock + seconds);
  const after = stretchIndexAt(world.clock);
  if (after !== before && world.clock < STRETCHES.length * TIMING.stretchSeconds) {
    const stretch = STRETCHES[after];
    for (const order of world.orders) {
      if (order.status === 'active' && order.stretchId !== world.anchoredStretchId
          && STRETCHES.findIndex((s) => s.id === order.stretchId) < after) {
        order.status = 'expired';
      }
    }
    if (world.anchoredCastsLeft === 0) world.targetId = defaultTargetId(world);
    setMessage(world, stretch.name + ' — ' + stretch.note);
    world.events.push('stretch');
  }
}

export function finishRun(world) {
  for (const order of world.orders) if (order.status === 'active') order.status = 'expired';
  world.screen = 'audit';
  world.phase = PHASE_IDLE;
  world.events.push('audit');
}

export function buyShop(world, itemId) {
  const item = SHOP.find((s) => s.id === itemId);
  if (!item || world.owned.has(itemId) || world.coins < item.price) return false;
  world.coins -= item.price;
  world.owned.add(itemId);
  world.events.push('buy');
  return true;
}

export function nextRun(world) {
  if (world.run >= CAMPAIGN_RUNS) {
    world.coins = 0;
    world.codex = new Set();
    world.owned = new Set();
    startRun(world, 1);
  } else {
    startRun(world, world.run + 1);
  }
  world.screen = 'play';
}

export function updateWorld(world, dt, input) {
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.screen !== 'play') return;

  if (world.phase === PHASE_CHARGE) {
    advanceClock(world, dt);
    world.cast.power += world.cast.dir * dt * 1.4;
    if (world.cast.power >= 1) { world.cast.power = 1; world.cast.dir = -1; }
    if (world.cast.power <= 0) { world.cast.power = 0; world.cast.dir = 1; }
  } else if (world.phase === PHASE_ROW) {
    advanceClock(world, dt);
    world.rowing.t += dt;
    if (world.rowing.t >= world.rowing.seconds) {
      world.laneIndex = world.rowing.to;
      world.rowing = null;
      world.phase = PHASE_IDLE;
    }
  } else if (world.phase === PHASE_DRIFT) {
    if (!world.cast.anchored) advanceClock(world, dt);
    world.cast.t += dt;
    if (world.cast.t >= world.cast.biteAt) {
      world.phase = PHASE_BITE;
      world.cast.biteT = 0;
      world.events.push('bite');
    } else if (world.cast.t >= TIMING.castCycleSeconds) {
      setMessage(world, 'No bite — the lure swept past the spot. Cast again or change the read.');
      world.events.push('miss');
      completeCast(world);
    }
  } else if (world.phase === PHASE_BITE) {
    world.cast.biteT += dt;
    if (world.cast.biteT > 1.25) {
      loseFish(world, 'Too slow on the hook — it spat the lure.');
    }
  } else if (world.phase === PHASE_FIGHT) {
    // The daylight clock is held during a fight.
    const result = updateFight(world, dt, input);
    if (result === 'landed') {
      const species = speciesById(world.cast.speciesId);
      const anchored = world.cast.anchored;
      landCatch(world, species);
      world.landed.anchored = anchored;
    } else if (result) {
      loseFish(world, result);
    }
  } else if (world.phase === PHASE_LANDED) {
    world.landed.t += dt;
    if (world.landed.t > 2.6) {
      const anchored = world.landed.anchored;
      world.landed = null;
      world.cast = { anchored };
      completeCast(world);
    }
  } else if (world.phase === PHASE_IDLE) {
    advanceClock(world, dt);
    if (world.clock >= STRETCHES.length * TIMING.stretchSeconds) finishRun(world);
  }
}

export function codexCount(world) {
  return world.codex.size;
}

export function allSpecies() {
  return SPECIES;
}
