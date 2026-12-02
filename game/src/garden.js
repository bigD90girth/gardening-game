// Sprout Hollow — garden state and rules.
// The whole simulation lives here: planting, watering, growth, harvest,
// weeds, pests, days, seasons and the goal chain. Rendering never
// mutates state; input calls these functions.

import { CROPS, CROP_ORDER, SEASONS, SEASON_LEN, seasonOf, sellPrice } from './crops.js';

export const COLS = 6;
export const ROWS = 4;

export const GOALS = [
  { id: 'plant1', text: 'Plant your first seed', reward: 10 },
  { id: 'water3', text: 'Water 3 crops', reward: 10 },
  { id: 'harvest3', text: 'Harvest 3 crops', reward: 20 },
  { id: 'earn100', text: 'Earn 100 coins in total', reward: 25 },
  { id: 'pumpkin', text: 'Harvest a pumpkin', reward: 40 },
  { id: 'summer', text: 'Reach Summer (Day 8)', reward: 30 },
  { id: 'earn300', text: 'Earn 300 coins in total', reward: 50 },
  { id: 'harvest15', text: 'Harvest 15 crops', reward: 60 },
];

export const LEVELS = [
  { at: 0, name: 'Sprout' },
  { at: 100, name: 'Gardener' },
  { at: 300, name: 'Green Thumb' },
  { at: 600, name: 'Master Gardener' },
];

export function levelName(earned) {
  let n = LEVELS[0].name;
  for (const l of LEVELS) if (earned >= l.at) n = l.name;
  return n;
}

export function newGame() {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i++) plots.push({ crop: null, weed: false });
  return {
    coins: 40,
    day: 1,
    earned: 0,
    harvestedTotal: 0,
    wateredTotal: 0,
    plantedTotal: 0,
    seeds: { radish: 2, carrot: 1, tomato: 0, pumpkin: 0 },
    harvested: { radish: 0, carrot: 0, tomato: 0, pumpkin: 0 },
    plots,
    tool: 'water',
    selectedSeed: 'radish',
    goalIndex: 0,
    shopOpen: false,
    goalsOpen: false,
    helpOpen: false,
    muted: false,
    particles: [],
    toasts: [],
    log: ['Welcome to Sprout Hollow! Plant a seed, water it, harvest it.'],
    over: false,
  };
}

export function emptyPlot(p) { return !p.crop && !p.weed; }

export function plantAt(s, i) {
  const p = s.plots[i];
  if (!p || p.crop || p.weed) return 'That bed is taken.';
  const key = s.selectedSeed;
  if ((s.seeds[key] || 0) <= 0) return `No ${CROPS[key].name} seeds — buy some in the Shop.`;
  s.seeds[key]--;
  s.plantedTotal++;
  p.crop = { type: key, grown: 0, water: 0, pest: false };
  s.log.push(`Planted a ${CROPS[key].name}.`);
  checkGoals(s);
  return null;
}

export function waterAt(s, i) {
  const p = s.plots[i];
  if (!p || !p.crop) return 'Nothing to water there.';
  if (p.crop.water >= 100) return 'Already soaked.';
  p.crop.water = 100;
  s.wateredTotal++;
  s.log.push(`Watered the ${CROPS[p.crop.type].name}.`);
  checkGoals(s);
  return null;
}

export function harvestAt(s, i) {
  const p = s.plots[i];
  if (!p || !p.crop) return 'Nothing to harvest there.';
  const c = p.crop;
  if (c.grown < CROPS[c.type].days) return 'Not ripe yet — water it and end the day.';
  const price = sellPrice(c.type, s.day);
  s.coins += price;
  s.earned += price;
  s.harvested[c.type]++;
  s.harvestedTotal++;
  s.log.push(`Harvested a ${CROPS[c.type].name} for ${price} coins${price > CROPS[c.type].sell ? ' (season bonus x2!)' : ''}.`);
  p.crop = null;
  checkGoals(s);
  return null;
}

export function shovelAt(s, i) {
  const p = s.plots[i];
  if (!p) return null;
  if (p.weed) { p.weed = false; s.log.push('Pulled a weed.'); return null; }
  if (p.crop && p.crop.pest) { p.crop.pest = false; s.log.push('Cleared the aphids.'); return null; }
  if (p.crop) { s.log.push(`Uprooted the ${CROPS[p.crop.type].name}.`); p.crop = null; return null; }
  return 'Nothing to clear there.';
}

export function buySeed(s, key, n) {
  const c = CROPS[key];
  const cost = c.cost * n;
  if (s.coins < cost) return `Need ${cost} coins for ${n}x ${c.name} seed.`;
  s.coins -= cost;
  s.seeds[key] = (s.seeds[key] || 0) + n;
  s.log.push(`Bought ${n}x ${c.name} seed for ${cost} coins.`);
  return null;
}

function randPlot(s) { return Math.floor(Math.random() * s.plots.length); }

export function endDay(s) {
  // Growth: a crop advances one stage for each watered day.
  for (const p of s.plots) {
    if (p.crop) {
      if (p.crop.water > 0) p.crop.grown = Math.min(p.crop.grown + 1, CROPS[p.crop.type].days);
      p.crop.water = Math.max(0, p.crop.water - 60);
      if (p.crop.pest) p.crop.grown = Math.max(0, p.crop.grown - 1); // aphids eat progress
    }
  }
  // Weeds creep in, more in winter; aphids visit random crops.
  const season = seasonOf(s.day);
  const weedChance = season.key === 'winter' ? 0.45 : 0.25;
  if (Math.random() < weedChance) {
    const p = s.plots[randPlot(s)];
    if (!p.crop && !p.weed) p.weed = true;
  }
  if (Math.random() < 0.3) {
    const grown = s.plots.filter((p) => p.crop && !p.crop.pest);
    if (grown.length) grown[Math.floor(Math.random() * grown.length)].crop.pest = true;
  }
  s.day++;
  const ns = seasonOf(s.day);
  if (ns.key !== season.key) s.log.push(`${ns.name} arrives! ${ns.bonus}.`);
  else s.log.push(`Day ${s.day} — ${ns.name}.`);
  checkGoals(s);
}

export function checkGoals(s) {
  const g = GOALS[s.goalIndex];
  if (!g) return;
  let done = false;
  if (g.id === 'plant1') done = s.plantedTotal >= 1;
  if (g.id === 'water3') done = s.wateredTotal >= 3;
  if (g.id === 'harvest3') done = s.harvestedTotal >= 3;
  if (g.id === 'earn100') done = s.earned >= 100;
  if (g.id === 'pumpkin') done = s.harvested.pumpkin >= 1;
  if (g.id === 'summer') done = s.day >= 8;
  if (g.id === 'earn300') done = s.earned >= 300;
  if (g.id === 'harvest15') done = s.harvestedTotal >= 15;
  if (done) {
    s.coins += g.reward;
    s.log.push(`Goal done: ${g.text} (+${g.reward} coins!)`);
    s.goalIndex++;
    checkGoals(s);
  }
}

export function currentGoal(s) {
  return GOALS[s.goalIndex] || null;
}

export function seasonProgress(s) {
  return { season: seasonOf(s.day), dayIn: ((s.day - 1) % SEASON_LEN) + 1, len: SEASON_LEN };
}
