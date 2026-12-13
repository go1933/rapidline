// RAPIDLINE tuning: one daylight clock, four 90-second stretches, three lanes.
// Every duration the player reads is in daylight seconds on the single HUD clock:
// a drifting cast cycle costs 8, rowing to another lane costs 3, and an anchor
// holds the raft for exactly 2 completed casts at a daylight cost of 16
// (2 cast cycles) while the river slides past. The clock is held during a fight.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const TIMING = {
  stretchSeconds: 90,
  castCycleSeconds: 8,
  rowSeconds: 3,
  anchorCasts: 2,
  anchorDaylightCost: 16,
  anchorUpgradeCasts: 3,
  anchorUpgradeDaylightCost: 24,
  anchorsPerRun: 2,
  fightSuccessModel: 0.85,
};

export const STRETCHES = [
  {
    id: 'dawn', name: 'Dawn Calm Pool', phase: 'DAWN', current: 0.25,
    sky: ['#2e4a6b', '#e8a56b'], cliffFar: '#7a4a3a', cliffNear: '#5d3428',
    water: ['#2f6f7e', '#1d4a56'], foam: '#eaf6f2', sun: 0.16,
    note: 'Slow glassy water, eddy risers.',
  },
  {
    id: 'rapids', name: 'Midday Rapids', phase: 'MIDDAY', current: 1.0,
    sky: ['#3d7ab8', '#cfe8f2'], cliffFar: '#a05a3c', cliffNear: '#7c3f2a',
    water: ['#2e7f8f', '#175263'], foam: '#ffffff', sun: 0.5,
    note: 'White water — the eddy holds the big one.',
  },
  {
    id: 'gorge', name: 'Afternoon Gorge', phase: 'AFTERNOON', current: 0.7,
    sky: ['#4a6fa5', '#f2c184'], cliffFar: '#8a4a30', cliffNear: '#63331f',
    water: ['#2a6b74', '#14424e'], foam: '#f4fbf6', sun: 0.78,
    note: 'Narrow walls, deep slots.',
  },
  {
    id: 'dusk', name: 'Dusk Take-out Flats', phase: 'DUSK', current: 0.35,
    sky: ['#3a3560', '#e07856'], cliffFar: '#5f3a34', cliffNear: '#422820',
    water: ['#27586b', '#12303f'], foam: '#f2e8da', sun: 0.94,
    note: 'Last light — spend the margin or lose it.',
  },
];

export const LANES = [
  { id: 'left-eddy', name: 'Left Eddy', kind: 'eddy', x: 0.30, note: 'Held water behind the boulder' },
  { id: 'center', name: 'Center Current', kind: 'current', x: 0.52, note: 'Fast seam, lure sweeps downstream' },
  { id: 'right-eddy', name: 'Right Eddy', kind: 'eddy', x: 0.74, note: 'Held water under the far wall' },
];

export const LURES = [
  { id: 'popper', name: 'Popper', band: 'surface', depth: 0.12, color: '#e84f3d', note: 'surface · eddy' },
  { id: 'spoon', name: 'Spoon', band: 'midwater', depth: 0.5, color: '#f2c14e', note: 'midwater · seam' },
  { id: 'jig', name: 'Deep Jig', band: 'deep', depth: 0.86, color: '#7e5bd6', note: 'deep · boulder' },
];

export const LINES = [
  { id: 'standard', name: 'Standard Line', biteBonus: 1.0, tensionTolerance: 1.0, note: 'Bite rates as printed on the cards' },
  { id: 'light', name: 'Light Line', biteBonus: 1.15, tensionTolerance: 0.8, note: 'Bites +15% · tension fragile' },
  { id: 'heavy', name: 'Heavy Line', biteBonus: 0.92, tensionTolerance: 1.3, note: 'Bites -8% · tension forgiving' },
];

export const SHOP = [
  { id: 'anchor-upgrade', name: 'Long Anchor', price: 900, note: 'Anchor holds 3 casts (24s daylight), 1 per run' },
  { id: 'reel', name: 'Smooth Reel', price: 650, note: 'Reel progress +25%, tension builds slower' },
  { id: 'creel', name: 'Market Creel', price: 500, note: 'Non-order fish sell for +20%' },
  { id: 'boots', name: 'Guide Boots', price: 400, note: 'Rowing between lanes takes 2s instead of 3s' },
];

export const CAMPAIGN_RUNS = 3;
