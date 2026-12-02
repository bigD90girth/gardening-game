// Sprout Hollow — garden state and rules.
// The whole simulation lives here: planting, watering, growth, harvest,
// soil moisture, weather, weeds, pests, days, seasons, upgrades and the
// Harvest Festival. Rendering never mutates state; input calls these
// functions.
//
// The design, in one line: water is scarce, soil remembers, neglect
// kills, and Day 28 is the Harvest Festival — every choice is about
// what to water now versus what the weather and the season reward.

import { CROPS, CROP_ORDER, SEASONS, SEASON_LEN, seasonOf, sellPrice } from './crops.js';
import { weatherFor } from './weather.js';
import { UPGRADES, upgradeCost } from './upgrades.js';
import { RIVAL_NAME, rivalEarned } from './rival.js';

export const COLS = 6;
export const ROWS = 4;

export const FESTIVAL_DAY = 28;
export const FESTIVAL_TARGET = 8000;

export const GOALS = [
  { id: 'plant1', text: 'Plant your first seed', reward: 10 },
  { id: 'water3', text: 'Water 3 crops', reward: 10 },
  { id: 'harvest3', text: 'Harvest 3 crops', reward: 20 },
  { id: 'earn100', text: 'Earn 100 coins in total', reward: 25 },
  { id: 'pumpkin', text: 'Harvest a pumpkin', reward: 40 },
  { id: 'summer', text: 'Reach Summer (Day 8)', reward: 30 },
  { id: 'earn300', text: 'Earn 300 coins in total', reward: 50 },
  { id: 'harvest15', text: 'Harvest 15 crops', reward: 60 },
  { id: 'earn500', text: 'Earn 500 coins in total', reward: 80 },
  { id: 'festival', text: 'Reach the Harvest Festival (Day 28)', reward: 100 },
];

export const LEVELS = [
  { at: 0, name: 'Sprout' },
  { at: 1000, name: 'Gardener' },
  { at: 3000, name: 'Green Thumb' },
  { at: 6000, name: 'Master Gardener' },
];

export function levelName(earned) {
  let n = LEVELS[0].name;
  for (const l of LEVELS) if (earned >= l.at) n = l.name;
  return n;
}

export function newGame() {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i++) plots.push({ crop: null, weed: false, moisture: 0 });
  return {
    coins: 60,
    day: 1,
    earned: 0,
    harvestedTotal: 0,
    wateredTotal: 0,
    plantedTotal: 0,
    can: 8,
    canMax: 8,
    scarecrowDays: 0,
    upgrades: {},
    festivalResult: null,
    seeds: { radish: 4, carrot: 3, tomato: 1, pumpkin: 1 },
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
    log: ['Welcome to Sprout Hollow! Rain is coming tomorrow — plant today.'],
    over: false,
  };
}

export function emptyPlot(p) { return !p.crop && !p.weed; }

function neighbours(i) {
  const c = i % COLS, r = Math.floor(i / COLS);
  const out = [];
  if (c > 0) out.push(i - 1);
  if (c < COLS - 1) out.push(i + 1);
  if (r > 0) out.push(i - COLS);
  if (r < ROWS - 1) out.push(i + COLS);
  return out;
}

export function plantAt(s, i) {
  const p = s.plots[i];
  if (!p || p.crop || p.weed) return 'That bed is taken.';
  const key = s.selectedSeed;
  if ((s.seeds[key] || 0) <= 0) return `No ${CROPS[key].name} seeds — buy some in the Shop.`;
  s.seeds[key]--;
  s.plantedTotal++;
  // The soil keeps whatever moisture it holds: rain you banked still counts.
  p.crop = { type: key, grown: 0, dryDays: 0, withered: false, pest: false, golden: false };
  s.log.push(`Planted a ${CROPS[key].name}.`);
  checkGoals(s);
  return null;
}

export function waterAt(s, i) {
  const p = s.plots[i];
  if (!p || !p.crop) return 'Nothing to water there.';
  if (p.crop.withered) return 'Withered — clear it with the Shovel first.';
  if (p.moisture >= 100) return 'Already soaked.';
  if (s.can <= 0) return 'The can is empty — it refills tomorrow morning.';
  s.can--;
  p.moisture = 100;
  p.crop.dryDays = 0;
  s.wateredTotal++;
  s.log.push(`Watered the ${CROPS[p.crop.type].name}.`);
  checkGoals(s);
  return null;
}

export function harvestAt(s, i) {
  const p = s.plots[i];
  if (!p || !p.crop) return 'Nothing to harvest there.';
  const c = p.crop;
  if (c.withered) return 'Withered — clear it with the Shovel.';
  if (c.grown < CROPS[c.type].days) return 'Not ripe yet — water it and end the day.';
  // A golden crop is the jackpot: triple price, season bonus included.
  const price = sellPrice(c.type, s.day) * (c.golden ? 3 : 1);
  s.coins += price;
  s.earned += price;
  s.harvested[c.type]++;
  s.harvestedTotal++;
  s.log.push(c.golden
    ? `★ GOLDEN ${CROPS[c.type].name}! Sold for ${price} coins — triple!`
    : `Harvested a ${CROPS[c.type].name} for ${price} coins${price > CROPS[c.type].sell ? ' (season bonus x2!)' : ''}.`);
  p.crop = null;
  checkGoals(s);
  return null;
}

export function shovelAt(s, i) {
  const p = s.plots[i];
  if (!p) return null;
  if (p.weed) { p.weed = false; s.log.push('Pulled a weed.'); return null; }
  if (p.crop && p.crop.withered) {
    s.log.push(`Cleared the withered ${CROPS[p.crop.type].name}.`);
    p.crop = null;
    return null;
  }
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

export function buyUpgrade(s, key) {
  const u = UPGRADES[key];
  if (!u) return 'No such upgrade.';
  const owned = s.upgrades[key] || 0;
  if (owned >= u.max) return `Already own the max (${u.max}) of those.`;
  const cost = upgradeCost(s, key);
  if (s.coins < cost) return `Need ${cost} coins for the ${u.name}.`;
  s.coins -= cost;
  s.upgrades[key] = owned + 1;
  u.apply(s);
  s.log.push(`Bought the ${u.name} for ${cost} coins.`);
  return null;
}

function randPlot(s) { return Math.floor(Math.random() * s.plots.length); }

// A crop drinks its bed dry over the day; a thirsty crop stalls, and a
// crop left thirsty two days running withers. Rain skips the drinking:
// it soaks every bed to 100 instead.
function drinkMoisture(s, weather) {
  for (const p of s.plots) {
    if (!p.crop) {
      // Bare soil dries slowly — banked rain fades, it does not vanish.
      p.moisture = Math.max(0, p.moisture - 10);
      continue;
    }
    if (weather.key === 'rain') p.moisture = 100; // rain soaks the bed
    else p.moisture = Math.max(0, p.moisture - weather.drink);
    if (p.moisture > 0) {
      const wasRipe = p.crop.grown >= CROPS[p.crop.type].days;
      p.crop.grown = Math.min(p.crop.grown + 1, CROPS[p.crop.type].days);
      // A crop that just ripened has a 1-in-10 chance of turning golden:
      // the jackpot is decided the moment it ripens, never after, so a
      // golden crop is always visible on the bed before it is picked.
      if (!wasRipe && p.crop.grown >= CROPS[p.crop.type].days && !p.crop.golden && Math.random() < 0.1) {
        p.crop.golden = true;
        s.log.push(`★ A golden ${CROPS[p.crop.type].name} grew! Worth triple!`);
        s.toasts.push({ msg: `★ Golden ${CROPS[p.crop.type].name}! Triple price!`, t: 0, life: 3 });
      }
      p.crop.dryDays = 0;
    } else {
      p.crop.dryDays++;
      if (p.crop.pest) p.crop.grown = Math.max(0, p.crop.grown - 1); // aphids eat progress
    }
  }
}

function witherCrop(s, weather) {
  // A heatwave withers on the first thirsty day; otherwise two in a row.
  const limit = weather.key === 'heatwave' ? 1 : 2;
  for (const p of s.plots) {
    if (p.crop && !p.crop.withered && p.crop.dryDays >= limit) {
      p.crop.withered = true;
      s.log.push(`A ${CROPS[p.crop.type].name} withered from thirst!`);
    }
  }
}

function spreadWeeds(s) {
  const season = seasonOf(s.day);
  const weedChance = season.key === 'winter' ? 0.45 : 0.25;
  if (Math.random() < weedChance) {
    const p = s.plots[randPlot(s)];
    if (!p.crop && !p.weed) p.weed = true;
  }
  // Weeds creep into neighbouring empty beds.
  for (let i = 0; i < s.plots.length; i++) {
    if (!s.plots[i].weed) continue;
    if (Math.random() >= 0.3) continue;
    const open = neighbours(i).filter((j) => !s.plots[j].crop && !s.plots[j].weed);
    if (open.length) s.plots[open[Math.floor(Math.random() * open.length)]].weed = true;
  }
}

function spreadAphids(s) {
  if (s.scarecrowDays > 0) return; // the scarecrow is watching
  if (Math.random() < 0.3) {
    const grown = s.plots.filter((p) => p.crop && !p.crop.pest && !p.crop.withered);
    if (grown.length) grown[Math.floor(Math.random() * grown.length)].crop.pest = true;
  }
  for (let i = 0; i < s.plots.length; i++) {
    const p = s.plots[i];
    if (!p.crop || !p.crop.pest) continue;
    if (Math.random() >= 0.25) continue;
    const open = neighbours(i).filter((j) => s.plots[j].crop && !s.plots[j].crop.pest && !s.plots[j].crop.withered);
    if (open.length) s.plots[open[Math.floor(Math.random() * open.length)]].crop.pest = true;
  }
}

export function festivalProgress(s) {
  return {
    earned: s.earned,
    target: FESTIVAL_TARGET,
    day: FESTIVAL_DAY,
    daysLeft: Math.max(0, FESTIVAL_DAY - s.day),
    pct: Math.min(1, s.earned / FESTIVAL_TARGET),
  };
}

function resolveFestival(s) {
  if (s.day !== FESTIVAL_DAY + 1 || s.festivalResult) return;
  const e = s.earned;
  s.festivalResult = e >= FESTIVAL_TARGET ? 'gold' : e >= 5000 ? 'silver' : e >= 2500 ? 'bronze' : 'missed';
  const label = { gold: 'GOLD', silver: 'SILVER', bronze: 'BRONZE', missed: 'no medal' }[s.festivalResult];
  const bram = rivalEarned(FESTIVAL_DAY);
  s.log.push(`Harvest Festival! You earned ${e} coins — ${label}. ${RIVAL_NAME} earned ${bram} — ${e >= bram ? 'you beat him!' : `he beat you by ${bram - e}.`}`);
  s.toasts.push({ msg: s.festivalResult === 'missed'
    ? `Harvest Festival came and went — ${e} coins. Keep growing!`
    : `🏆 Harvest Festival — ${label}! ${e} coins earned!`, t: 0, life: 5 });
}

export function endDay(s) {
  const weather = weatherFor(s.day);
  drinkMoisture(s, weather);
  witherCrop(s, weather);
  spreadWeeds(s);
  spreadAphids(s);
  if (s.scarecrowDays > 0) s.scarecrowDays--;
  s.can = s.canMax; // the can refills every morning
  if (s.upgrades.sprinkler) {
    // the sprinkler waters the top row as the new day begins
    for (let i = 0; i < COLS; i++) s.plots[i].moisture = 100;
  }
  s.day++;
  const season = seasonOf(s.day);
  const prev = seasonOf(s.day - 1);
  if (season.key !== prev.key) s.log.push(`${season.name} arrives! ${season.bonus}.`);
  else s.log.push(`Day ${s.day} — ${season.name}, ${weatherFor(s.day).name.toLowerCase()} today.`);
  resolveFestival(s);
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
  if (g.id === 'earn500') done = s.earned >= 500;
  if (g.id === 'festival') done = s.day >= FESTIVAL_DAY;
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
