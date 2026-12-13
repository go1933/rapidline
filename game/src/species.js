// The 20 river species: five per stretch, each with a lane, a lure band, a fight
// behaviour and a silhouette family. Bite chances are percent per completed cast
// at the species' own lane and lure; world.js scales them for wrong choices.

export const FAMILIES = ['predator', 'deepbody', 'whiskered', 'eel', 'school'];

function sp(id, name, stretch, lane, lure, behavior, price, kg, family, body, belly, fin, bite) {
  return { id, name, stretch, lane, lure, behavior, price, kg, family, body, belly, fin, bite };
}

export const SPECIES = [
  // Dawn Calm Pool
  sp('dawn-dace', 'Dawn Dace', 'dawn', 'eddy', 'popper', 'holder', 45, [0.2, 0.6], 'school', '#c9b458', '#f2e6c0', '#a8893a', 46),
  sp('mist-minnow', 'Mist Minnow', 'dawn', 'current', 'popper', 'runner', 35, [0.1, 0.4], 'school', '#9fb8c4', '#eef4f2', '#6f8d9c', 48),
  sp('pool-perch', 'Pool Perch', 'dawn', 'eddy', 'spoon', 'holder', 80, [0.5, 1.4], 'deepbody', '#5d8a4a', '#d8e4b0', '#c96a2e', 36),
  sp('reed-catfish', 'Reed Catfish', 'dawn', 'eddy', 'jig', 'rock-diver', 130, [1.2, 3.2], 'whiskered', '#5a5148', '#b8ab96', '#3e382f', 26),
  sp('first-light-trout', 'First-Light Trout', 'dawn', 'current', 'spoon', 'runner', 190, [0.8, 2.0], 'predator', '#7d9b6a', '#f0e0b8', '#c9532e', 24),
  // Midday Rapids
  sp('foam-chub', 'Foam Chub', 'rapids', 'current', 'popper', 'runner', 60, [0.4, 1.0], 'school', '#b8c4c9', '#f4f6ee', '#7d929c', 44),
  sp('boulder-barb', 'Boulder Barb', 'rapids', 'eddy', 'spoon', 'holder', 110, [0.7, 1.8], 'deepbody', '#a8763e', '#ecd9ae', '#6e4a24', 34),
  sp('rapid-pike', 'Rapid Pike', 'rapids', 'current', 'spoon', 'runner', 240, [1.5, 4.0], 'predator', '#4a7a52', '#dce8bc', '#2e5238', 22),
  sp('slot-eel', 'Slot Eel', 'rapids', 'eddy', 'jig', 'rock-diver', 210, [0.9, 2.6], 'eel', '#4e5a4a', '#a8b498', '#333d30', 20),
  sp('golden-mahseer', 'Golden Mahseer', 'rapids', 'eddy', 'jig', 'rock-diver', 620, [3.5, 8.0], 'predator', '#d9a441', '#f7e3ae', '#a86e1e', 18),
  // Afternoon Gorge
  sp('gorge-trout', 'Gorge Trout', 'gorge', 'current', 'jig', 'runner', 180, [0.9, 2.4], 'predator', '#6a8a9b', '#f2d8c8', '#b84a3a', 24),
  sp('shadow-bream', 'Shadow Bream', 'gorge', 'eddy', 'spoon', 'holder', 120, [0.6, 1.6], 'deepbody', '#5a6e8a', '#c8d4e2', '#3a4a63', 34),
  sp('wall-catfish', 'Wall Catfish', 'gorge', 'eddy', 'jig', 'rock-diver', 260, [2.0, 5.0], 'whiskered', '#463e4e', '#9a8fa8', '#2c2633', 20),
  sp('seam-darter', 'Seam Darter', 'gorge', 'current', 'spoon', 'runner', 95, [0.3, 0.9], 'school', '#c47a4a', '#f4dcbc', '#8a4f28', 40),
  sp('copper-mahseer', 'Copper Mahseer', 'gorge', 'eddy', 'jig', 'holder', 480, [2.8, 6.5], 'predator', '#b87333', '#f0d0a0', '#7e4a1e', 15),
  // Dusk Take-out Flats
  sp('dusk-gudgeon', 'Dusk Gudgeon', 'dusk', 'eddy', 'popper', 'holder', 55, [0.2, 0.7], 'school', '#a89a7a', '#eee2c4', '#77694c', 46),
  sp('flathead-mullet', 'Flathead Mullet', 'dusk', 'current', 'spoon', 'runner', 105, [0.6, 1.7], 'deepbody', '#7a8a94', '#e2ecec', '#4e5f68', 36),
  sp('ember-perch', 'Ember Perch', 'dusk', 'eddy', 'spoon', 'holder', 150, [0.7, 1.9], 'deepbody', '#b85a36', '#f4d8ae', '#7e3a20', 30),
  sp('night-eel', 'Night Eel', 'dusk', 'eddy', 'jig', 'rock-diver', 300, [1.4, 3.8], 'eel', '#33334a', '#8a8ab0', '#1e1e30', 18),
  sp('takeout-sturgeon', 'Take-out Sturgeon', 'dusk', 'current', 'jig', 'holder', 700, [5.0, 11.0], 'whiskered', '#6e6a5e', '#d8d2bc', '#45423a', 12),
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

export function speciesInStretch(stretchId) {
  return SPECIES.filter((s) => s.stretch === stretchId);
}

// The featured spot fish of each stretch: the one the eddy window is about.
// Drifting past its spot halves its bite chance; anchoring holds the full rate.
export const FEATURED = {
  dawn: 'first-light-trout',
  rapids: 'golden-mahseer',
  gorge: 'copper-mahseer',
  dusk: 'takeout-sturgeon',
};
