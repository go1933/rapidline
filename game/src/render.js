// RAPIDLINE scene rendering: red-rock canyon, white water, eddy rings behind
// boulders, the raft and angler, parametric fish silhouettes per family, and
// the line from rod tip to lure or fighting fish. Pure canvas, no assets.

import { LANES, VIEW } from './config.js';
import { PHASE_BITE, PHASE_CHARGE, PHASE_DRIFT, PHASE_FIGHT, PHASE_LANDED, PHASE_ROW, currentLure, currentStretch, laneKind, targetSpecies } from './world.js';
import { fightFishPosition } from './fight.js';

export const WATER_TOP = 300;
export const RAFT_Y = 520;

function lerp(a, b, t) { return a + (b - a) * t; }

export function laneX(world, index) {
  const lane = LANES[index];
  if (world.phase === PHASE_ROW && world.rowing) {
    const from = LANES[world.rowing.from].x;
    const to = LANES[world.rowing.to].x;
    const t = Math.min(1, world.rowing.t / world.rowing.seconds);
    return lerp(from, to, t * t * (3 - 2 * t)) * VIEW.width;
  }
  return lane.x * VIEW.width;
}

function pseudo(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawScene(ctx, world) {
  const stretch = currentStretch(world);
  const drift = world.anchoredCastsLeft > 0 ? world.time * 26 : world.time * (26 + stretch.current * 90);
  drawSky(ctx, stretch);
  drawCliffs(ctx, stretch, drift);
  drawWater(ctx, stretch, drift, world);
  drawBouldersAndEddies(ctx, stretch, drift, world);
  drawFishShadows(ctx, world);
  drawRaftAndAngler(ctx, world);
  drawLineAndFish(ctx, world);
  drawForegroundFoam(ctx, stretch, drift);
}

function drawSky(ctx, stretch) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_TOP);
  grad.addColorStop(0, stretch.sky[0]);
  grad.addColorStop(1, stretch.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, WATER_TOP + 4);
  const sunX = 180 + stretch.sun * 920;
  const sunY = 150 - Math.sin(stretch.sun * Math.PI) * 95;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 120);
  glow.addColorStop(0, 'rgba(255,236,190,0.95)');
  glow.addColorStop(0.25, 'rgba(255,214,150,0.55)');
  glow.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
  ctx.fillStyle = '#fff3d0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
}

function cliffPath(ctx, baseY, amp, seed, drift, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, WATER_TOP + 6);
  for (let x = -40; x <= VIEW.width + 40; x += 46) {
    const n = Math.floor((x + drift * 0.12) / 46);
    const y = baseY - pseudo(n + seed) * amp - Math.sin((x + drift * 0.12) * 0.004 + seed) * amp * 0.4;
    ctx.lineTo(x, y);
    ctx.lineTo(x + 24, y + 14 + pseudo(n + seed + 50) * 22);
  }
  ctx.lineTo(VIEW.width + 40, WATER_TOP + 6);
  ctx.closePath();
  ctx.fill();
}

function drawCliffs(ctx, stretch, drift) {
  cliffPath(ctx, 250, 120, 7, drift, stretch.cliffFar);
  // strata lines on the far wall
  ctx.strokeStyle = 'rgba(255,220,180,0.20)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 64) {
      const y = 205 + i * 26 + Math.sin(x * 0.006 + i * 2 + drift * 0.0006) * 9;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  cliffPath(ctx, 318, 74, 31, drift * 1.7, stretch.cliffNear);
  // near wall shadows at the frame edges so the river reads as a gorge
  const edge = ctx.createLinearGradient(0, 0, 190, 0);
  edge.addColorStop(0, 'rgba(40,18,12,0.55)');
  edge.addColorStop(1, 'rgba(40,18,12,0)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 120, 190, WATER_TOP);
  const edgeR = ctx.createLinearGradient(VIEW.width, 0, VIEW.width - 190, 0);
  edgeR.addColorStop(0, 'rgba(40,18,12,0.55)');
  edgeR.addColorStop(1, 'rgba(40,18,12,0)');
  ctx.fillStyle = edgeR;
  ctx.fillRect(VIEW.width - 190, 120, 190, WATER_TOP);
}

function drawWater(ctx, stretch, drift, world) {
  const grad = ctx.createLinearGradient(0, WATER_TOP, 0, VIEW.height);
  grad.addColorStop(0, stretch.water[0]);
  grad.addColorStop(1, stretch.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_TOP, VIEW.width, VIEW.height - WATER_TOP);
  // lane bands: eddy lanes calmer and darker, centre seam bright and fast
  for (const lane of LANES) {
    const x = lane.x * VIEW.width;
    ctx.fillStyle = lane.kind === 'eddy' ? 'rgba(8,34,44,0.28)' : 'rgba(190,240,240,0.10)';
    ctx.beginPath();
    ctx.ellipse(x, 520, lane.kind === 'eddy' ? 150 : 105, 215, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // current streaks racing downstream (toward the viewer / bottom)
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i += 1) {
    const speed = 60 + stretch.current * 190;
    const y = WATER_TOP + ((pseudo(i * 3 + 1) * 460 + drift * (0.5 + pseudo(i) * 0.9)) % 460);
    const x = pseudo(i * 7 + 2) * VIEW.width + Math.sin(y * 0.02 + i) * 12;
    const len = 14 + stretch.current * 46 * pseudo(i * 5);
    const centreBoost = Math.abs(x - VIEW.width * 0.52) < 120 ? 1.5 : 1;
    ctx.strokeStyle = 'rgba(240,252,250,' + (0.10 + pseudo(i * 11) * 0.22) + ')';
    ctx.lineWidth = 2 + pseudo(i * 13) * 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(y * 0.03 + i) * 6, y + len * centreBoost);
    ctx.stroke();
  }
  // whitecaps in the rapids stretch
  if (stretch.current > 0.8) {
    for (let i = 0; i < 42; i += 1) {
      const y = WATER_TOP + 12 + ((pseudo(i * 17) * 400 + drift * 1.15) % 400);
      const x = 120 + pseudo(i * 19) * (VIEW.width - 240);
      const r = 7 + pseudo(i * 23) * 15;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + pseudo(i * 29) * 0.4) + ')';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.7, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBouldersAndEddies(ctx, stretch, drift, world) {
  const spots = [
    { x: LANES[0].x * VIEW.width - 96, y: 392, r: 58 },
    { x: LANES[2].x * VIEW.width + 104, y: 372, r: 48 },
    { x: VIEW.width * 0.52 + 150, y: 452, r: 34 },
  ];
  for (const spot of spots) {
    // eddy rings rotating behind the boulder
    for (let ring = 0; ring < 3; ring += 1) {
      ctx.strokeStyle = 'rgba(235,250,246,' + (0.5 - ring * 0.13) + ')';
      ctx.lineWidth = 3.5 - ring * 0.7;
      ctx.beginPath();
      const start = world.time * (0.9 - ring * 0.22) + ring * 1.4;
      ctx.ellipse(spot.x + 26, spot.y + 52 + ring * 16, spot.r + 34 + ring * 26, (spot.r + ring * 26) * 0.34, 0, start, start + 4.1);
      ctx.stroke();
    }
    // foam collar
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y + spot.r * 0.52, spot.r * 1.25, spot.r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    // boulder body with a lit top face
    const rock = ctx.createLinearGradient(spot.x - spot.r, spot.y - spot.r, spot.x + spot.r, spot.y + spot.r);
    rock.addColorStop(0, '#8a6a58');
    rock.addColorStop(0.55, '#5f4436');
    rock.addColorStop(1, '#3c2a20');
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.moveTo(spot.x - spot.r, spot.y + spot.r * 0.55);
    ctx.lineTo(spot.x - spot.r * 0.72, spot.y - spot.r * 0.42);
    ctx.lineTo(spot.x - spot.r * 0.18, spot.y - spot.r * 0.92);
    ctx.lineTo(spot.x + spot.r * 0.52, spot.y - spot.r * 0.66);
    ctx.lineTo(spot.x + spot.r, spot.y + spot.r * 0.1);
    ctx.lineTo(spot.x + spot.r * 0.8, spot.y + spot.r * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,224,190,0.35)';
    ctx.beginPath();
    ctx.moveTo(spot.x - spot.r * 0.72, spot.y - spot.r * 0.42);
    ctx.lineTo(spot.x - spot.r * 0.18, spot.y - spot.r * 0.92);
    ctx.lineTo(spot.x + spot.r * 0.52, spot.y - spot.r * 0.66);
    ctx.lineTo(spot.x + spot.r * 0.1, spot.y - spot.r * 0.3);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFishShadows(ctx, world) {
  if (world.phase === PHASE_FIGHT || world.phase === PHASE_LANDED) return;
  if (world.screen === 'atlas' || world.screen === 'audit') return;
  const target = targetSpecies(world);
  const x = laneX(world, world.laneIndex) + 185 + Math.sin(world.time * 0.8) * 22;
  const y = 438 + Math.cos(world.time * 0.63) * 14;
  const size = target.price >= 400 ? 292 : target.price >= 200 ? 228 : 182;
  // cast arc from the raft toward the eddy: the action reads at thumbnail size
  ctx.save();
  ctx.strokeStyle = 'rgba(255,246,232,0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([2, 9]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.95, y - 96);
  ctx.quadraticCurveTo(x - size * 0.45, y - size * 0.85, x - size * 0.08, y - size * 0.3);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(x - size * 0.08, y - size * 0.3, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // gold target ring in the water so the featured fish reads at thumbnail size
  ctx.save();
  ctx.strokeStyle = 'rgba(242,193,78,0.35)';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.62, size * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242,193,78,0.95)';
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.62, size * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // splash arcs breaking the surface around the ring
  ctx.strokeStyle = 'rgba(240,252,252,0.9)';
  ctx.lineWidth = 3;
  for (const dx of [-0.42, 0, 0.42]) {
    ctx.beginPath();
    ctx.arc(x + dx * size, y - size * 0.3, 16, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  ctx.restore();
  // the featured fish itself, full species colours in the eddy (not a shadow)
  drawFish(ctx, target, x, y, size, Math.sin(world.time * 2.2) * 0.1, false);
  // label chip above the ring: name + price, matching the target card
  ctx.save();
  const label = target.name.toUpperCase() + ' · ' + target.price + 'c';
  ctx.font = '800 23px system-ui, "Segoe UI", sans-serif';
  const w = ctx.measureText(label).width + 36;
  ctx.fillStyle = 'rgba(12,20,28,0.9)';
  roundRect(ctx, x - w / 2, y - size * 0.34 - 50, w, 38, 19);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(label, x, y - size * 0.34 - 23);
  ctx.restore();
  // companions in species colours so the eddy reads alive
  ctx.save();
  ctx.globalAlpha = 0.85;
  drawFish(ctx, target, x - 250, y + 78, 84, 0.18, false);
  drawFish(ctx, target, laneX(world, 2) + 40, 505 + Math.sin(world.time) * 10, 68, -0.14, false);
  ctx.restore();
}

function drawRaftAndAngler(ctx, world) {
  const x = laneX(world, world.laneIndex);
  const bob = Math.sin(world.time * 2.3) * 4;
  const y = RAFT_Y + bob;
  const tilt = world.phase === PHASE_ROW ? Math.sin(world.time * 6) * 0.03 : Math.sin(world.time * 1.7) * 0.012;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // wake
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 46, 150, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  // log raft: five lashed logs in perspective
  for (let i = 0; i < 5; i += 1) {
    const ly = -6 + i * 15;
    const w = 238 - Math.abs(i - 2) * 16;
    const grad = ctx.createLinearGradient(-w / 2, ly, w / 2, ly);
    grad.addColorStop(0, '#7a5230');
    grad.addColorStop(0.5, '#a06a3a');
    grad.addColorStop(1, '#6e4726');
    ctx.fillStyle = grad;
    roundRect(ctx, -w / 2, ly, w, 14, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,36,18,0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // rope lashings
  ctx.strokeStyle = '#d8c49a';
  ctx.lineWidth = 4;
  for (const lx of [-84, 84]) {
    ctx.beginPath();
    ctx.moveTo(lx, -10);
    ctx.lineTo(lx, 66);
    ctx.stroke();
  }
  // market crate for order fish
  ctx.fillStyle = '#8a5a34';
  roundRect(ctx, -118, -34, 58, 34, 4);
  ctx.fill();
  ctx.strokeStyle = '#5d3c20';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-118, -17);
  ctx.lineTo(-60, -17);
  ctx.stroke();
  // anchor rope + stone when anchored
  if (world.anchoredCastsLeft > 0) {
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-96, 8);
    ctx.quadraticCurveTo(-150, 44, -168, 92);
    ctx.stroke();
    ctx.fillStyle = '#4c4038';
    ctx.beginPath();
    ctx.ellipse(-170, 100, 17, 12, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawAngler(ctx, world);
  ctx.restore();
}

function drawAngler(ctx, world) {
  const fighting = world.phase === PHASE_FIGHT;
  const charging = world.phase === PHASE_CHARGE;
  const lean = fighting ? 0.22 : charging ? -0.12 - world.cast.power * 0.16 : 0.05;
  ctx.save();
  ctx.translate(6, -8);
  ctx.rotate(lean);
  // legs
  ctx.strokeStyle = '#33404f';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(-16, 2);
  ctx.moveTo(0, -34);
  ctx.lineTo(20, 0);
  ctx.stroke();
  // torso: orange guide vest over teal shirt
  ctx.fillStyle = '#1f6f6b';
  roundRect(ctx, -15, -84, 32, 54, 10);
  ctx.fill();
  ctx.fillStyle = '#e8762c';
  roundRect(ctx, -15, -84, 32, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-15, -58, 32, 6);
  // head + hat
  ctx.fillStyle = '#d99a68';
  ctx.beginPath();
  ctx.arc(3, -98, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2e';
  ctx.beginPath();
  ctx.ellipse(3, -108, 24, 6, -0.08, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, -9, -124, 25, 15, 6);
  ctx.fill();
  // arms to the rod grip
  ctx.strokeStyle = '#1f6f6b';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(8, -72);
  ctx.lineTo(38, -52);
  ctx.moveTo(4, -64);
  ctx.lineTo(30, -44);
  ctx.stroke();
  ctx.restore();
  // rod: bends under fight tension
  const bend = fighting ? world.fight.tension * 46 : charging ? world.cast.power * 22 : 6;
  const gripX = 40;
  const gripY = -58;
  const tipX = 196;
  const tipY = -168 + bend * 0.7;
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 8);
  ctx.quadraticCurveTo(120, -150 + bend, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#c9532e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 8);
  ctx.lineTo(gripX + 14, gripY - 8);
  ctx.stroke();
  world._rodTip = { x: laneX(world, world.laneIndex) + tipX, y: RAFT_Y + Math.sin(world.time * 2.3) * 4 + tipY };
}

function lurePoint(world) {
  const lane = LANES[world.laneIndex];
  const power = world.cast ? world.cast.power ?? 0.6 : 0.6;
  const x = laneX(world, world.laneIndex) + 215 + power * 90;
  const depth = currentLure(world).depth;
  const y = 430 + depth * 70 + Math.sin(world.time * 3.1) * 3;
  return { x, y };
}

function drawLineAndFish(ctx, world) {
  const tip = world._rodTip || { x: 600, y: 360 };
  if (world.phase === PHASE_CHARGE) {
    // cast arc preview: where the lure will land, with its depth band
    const power = world.cast.power;
    const landX = laneX(world, world.laneIndex) + 215 + power * 90;
    const landY = 430 + currentLure(world).depth * 70;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + landX) / 2, Math.min(tip.y, landY) - 120, landX, landY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = currentLure(world).color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(landX, landY, 30, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  if (world.phase === PHASE_DRIFT || world.phase === PHASE_BITE) {
    const lure = lurePoint(world);
    const sweep = world.phase === PHASE_DRIFT && laneKind(world) === 'current' ? world.cast.t * 22 : world.cast.t * 5;
    const lx = lure.x + sweep * 0.4;
    const ly = lure.y + sweep;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + lx) / 2, (tip.y + ly) / 2 + 26, lx, ly);
    ctx.stroke();
    // lure + rings; bite rings explode outward
    const rings = world.phase === PHASE_BITE ? 4 : 2;
    for (let i = 0; i < rings; i += 1) {
      const r = 10 + ((world.time * 46 + i * 17) % 52);
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 - r / 80) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(lx, ly, r, r * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = currentLure(world).color;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 10, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    if (world.phase === PHASE_BITE) {
      const target = targetSpecies(world);
      drawFish(ctx, target, lx + 34, ly + 12, 96, 0.35, false);
    }
    return;
  }
  if (world.phase === PHASE_FIGHT) {
    const pos = fightFishPosition(world);
    const fx = pos.x * VIEW.width;
    const fy = pos.y * VIEW.height;
    const species = targetSpecies(world);
    const size = species.price >= 400 ? 230 : species.price >= 200 ? 180 : 140;
    ctx.strokeStyle = world.fight.tension >= 0.85 ? '#ff5a3c' : 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fx) / 2, (tip.y + fy) / 2 + 14 - world.fight.tension * 16, fx - size * 0.42, fy);
    ctx.stroke();
    // splash crown where the fish breaks the surface
    if (pos.leap > 0.15) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 14; i += 1) {
        const a = pseudo(i * 31) * Math.PI - Math.PI;
        const d = 26 + pseudo(i * 37) * 66 * pos.leap;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * d, fy + 44 + Math.sin(a) * d * 0.42, 3 + pseudo(i * 41) * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 52, 86, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFish(ctx, species, fx, fy, size, pos.angle + Math.sin(world.time * 9) * 0.06, false);
    return;
  }
  if (world.phase === PHASE_LANDED && world.landed) {
    const x = laneX(world, world.laneIndex) + 128;
    const y = RAFT_Y - 66 + Math.sin(world.time * 7) * 5;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(x - 40, y);
    ctx.stroke();
    drawFish(ctx, world.landed.species, x, y, world.landed.species.price >= 400 ? 190 : 140, -0.24, false);
  }
}

function drawForegroundFoam(ctx, stretch, drift) {
  for (let i = 0; i < 26; i += 1) {
    const y = 640 + ((pseudo(i * 43) * 110 + drift * 1.5) % 110);
    const x = pseudo(i * 47) * VIEW.width;
    ctx.fillStyle = 'rgba(255,255,255,' + (0.10 + pseudo(i * 53) * 0.16) + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, 46 + pseudo(i * 59) * 70, 9 + pseudo(i * 61) * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Parametric fish: five silhouette families, species colours, eye and gill.
// `length` is nose-to-tail pixels; the fish faces left toward the raft.
export function drawFish(ctx, species, x, y, length, angle, shadow) {
  const h = length * (species.family === 'deepbody' ? 0.46 : species.family === 'eel' ? 0.16 : species.family === 'school' ? 0.3 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const body = shadow ? 'rgba(10,38,48,0.9)' : species.body;
  const belly = shadow ? 'rgba(10,38,48,0.9)' : species.belly;
  const fin = shadow ? 'rgba(10,38,48,0.9)' : species.fin;
  // tail
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(length * 0.34, 0);
  ctx.lineTo(length * 0.56, -h * 0.62);
  ctx.lineTo(length * 0.5, 0);
  ctx.lineTo(length * 0.56, h * 0.62);
  ctx.closePath();
  ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-length * 0.08, -h * 0.42);
  ctx.quadraticCurveTo(length * 0.1, -h * 0.95, length * 0.3, -h * 0.4);
  ctx.closePath();
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (species.family === 'eel') {
    ctx.moveTo(-length * 0.5, 0);
    ctx.bezierCurveTo(-length * 0.2, -h * 0.9, length * 0.15, h * 0.9, length * 0.42, 0);
    ctx.bezierCurveTo(length * 0.15, -h * 0.4, -length * 0.2, h * 0.7, -length * 0.5, 0);
  } else if (species.family === 'predator') {
    ctx.moveTo(-length * 0.52, h * 0.06);
    ctx.quadraticCurveTo(-length * 0.3, -h * 0.5, length * 0.05, -h * 0.46);
    ctx.quadraticCurveTo(length * 0.34, -h * 0.3, length * 0.42, 0);
    ctx.quadraticCurveTo(length * 0.3, h * 0.34, -length * 0.05, h * 0.44);
    ctx.quadraticCurveTo(-length * 0.36, h * 0.4, -length * 0.52, h * 0.06);
  } else {
    ctx.moveTo(-length * 0.46, 0);
    ctx.quadraticCurveTo(-length * 0.28, -h * 0.58, length * 0.08, -h * 0.52);
    ctx.quadraticCurveTo(length * 0.36, -h * 0.4, length * 0.42, 0);
    ctx.quadraticCurveTo(length * 0.34, h * 0.46, -length * 0.02, h * 0.52);
    ctx.quadraticCurveTo(-length * 0.34, h * 0.5, -length * 0.46, 0);
  }
  ctx.fill();
  if (!shadow) {
    // flank stripe + scale arcs
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(2, length * 0.02);
    ctx.beginPath();
    ctx.moveTo(-length * 0.34, h * 0.08);
    ctx.quadraticCurveTo(0, -h * 0.12, length * 0.36, h * 0.02);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(-length * 0.12 + i * length * 0.13, 0, h * 0.3, -1.1, 1.1);
      ctx.stroke();
    }
    // pectoral fin
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-length * 0.16, h * 0.18);
    ctx.quadraticCurveTo(-length * 0.02, h * 0.62, length * 0.1, h * 0.3);
    ctx.closePath();
    ctx.fill();
    // gill + eye + mouth
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-length * 0.26, 0, h * 0.36, -1.2, 1.2);
    ctx.stroke();
    ctx.fillStyle = '#14202b';
    ctx.beginPath();
    ctx.arc(-length * 0.36, -h * 0.14, Math.max(3, length * 0.028), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-length * 0.37, -h * 0.18, Math.max(1.2, length * 0.01), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.moveTo(-length * (species.family === 'predator' ? 0.52 : 0.46), h * 0.08);
    ctx.quadraticCurveTo(-length * 0.42, h * 0.2, -length * 0.34, h * 0.16);
    ctx.stroke();
    if (species.family === 'whiskered') {
      ctx.strokeStyle = 'rgba(20,26,32,0.8)';
      ctx.lineWidth = 2.2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-length * 0.45, h * 0.1);
        ctx.quadraticCurveTo(-length * 0.62, h * (0.1 + s * 0.24), -length * 0.72, h * (0.16 + s * 0.4));
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
