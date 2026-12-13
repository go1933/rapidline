// The fight: read the fish's behaviour telegraph and answer it. Hold to reel
// while it rests or holds, release while it runs, steer away from the boulder
// while it dives for the rocks. Tension in the red too long snaps the line.

import { currentLine } from './world.js';

export const BEHAVIOURS = {
  holder: { label: 'HOLDING in the eddy', hint: 'Reel steady', color: '#7fd08a' },
  runner: { label: 'RUNNING downstream', hint: 'Release! Let it run', color: '#f2c14e' },
  'rock-diver': { label: 'DIVING for the boulder', hint: 'Steer with A / D', color: '#f07a5a' },
};

export function createFight(world, species) {
  const weight = species.kg[1];
  return {
    speciesId: species.id,
    behaviour: species.behavior,
    behaviourT: 0,
    behaviourFor: 2.2 + world.rng() * 1.6,
    progress: 0.08,
    tension: 0.35,
    redT: 0,
    fishX: 0.68,
    fishY: 0.62,
    rockDistance: 1,
    steer: 0,
    strength: 0.7 + weight / 12,
    leaps: 0,
    leapT: 0,
  };
}

export function updateFight(world, dt, input) {
  const fight = world.fight;
  const speciesBehaviour = fight.behaviour;
  fight.behaviourT += dt;
  if (fight.behaviourT >= fight.behaviourFor) {
    fight.behaviourT = 0;
    fight.behaviourFor = 2.0 + world.rng() * 1.8;
    const options = ['holder', 'runner', 'rock-diver'].filter((b) => b !== fight.behaviour);
    fight.behaviour = world.rng() < 0.55 ? speciesBehaviour : options[Math.floor(world.rng() * options.length)];
    if (fight.behaviour === 'runner') { fight.leaps += 1; fight.leapT = 0.9; world.events.push('leap'); }
  }
  if (fight.leapT > 0) fight.leapT -= dt;

  const tolerance = currentLine(world).tensionTolerance;
  const reelBoost = world.owned.has('reel') ? 1.25 : 1;
  const reeling = input.reel;

  if (reeling) {
    const gain = (fight.behaviour === 'runner' ? 0.028 : 0.085) * reelBoost / fight.strength;
    fight.progress += gain * dt;
    const build = fight.behaviour === 'runner' ? 0.42 : fight.behaviour === 'rock-diver' ? 0.26 : 0.16;
    fight.tension += (build / tolerance) * (world.owned.has('reel') ? 0.85 : 1) * dt;
  } else {
    fight.tension -= 0.34 * dt;
    fight.progress -= (fight.behaviour === 'runner' ? 0.02 : 0.006) * dt;
  }

  if (fight.behaviour === 'rock-diver') {
    fight.steer = input.steer;
    fight.rockDistance -= (0.16 - Math.abs(input.steer) * 0.13) * dt * fight.strength;
    if (fight.rockDistance <= 0) return 'It reached the boulder and cut the line on the rock.';
  } else {
    fight.rockDistance = Math.min(1, fight.rockDistance + 0.1 * dt);
  }

  fight.tension = Math.max(0, Math.min(1.15, fight.tension));
  fight.progress = Math.max(0, Math.min(1, fight.progress));
  if (fight.tension >= 1) {
    fight.redT += dt;
    if (fight.redT > 0.7) return 'Line snapped — tension sat in the red too long.';
  } else {
    fight.redT = Math.max(0, fight.redT - dt);
  }
  if (fight.progress >= 1) return 'landed';
  return null;
}

export function fightFishPosition(world) {
  const fight = world.fight;
  const t = world.time;
  if (!fight) return null;
  const pull = 1 - fight.progress;
  let x = 0.52 + pull * 0.34 + Math.sin(t * 2.1) * 0.02;
  let y = 0.66 - fight.progress * 0.08 + Math.sin(t * 3.4) * 0.012;
  if (fight.behaviour === 'runner') x += 0.05;
  if (fight.behaviour === 'rock-diver') { x -= (1 - fight.rockDistance) * 0.16; y += 0.03; }
  const leap = fight.leapT > 0 ? Math.sin((0.9 - fight.leapT) / 0.9 * Math.PI) : 0;
  return { x, y: y - leap * 0.17, leap, angle: leap * -0.7 };
}
