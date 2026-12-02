// Sprout Hollow — screenshot scenes.
// ?scene=cover|tend|shop|festival sets up a real garden through the
// game's own rules (plant/water/endDay), so every screenshot is the game
// itself, just further along. Returns a fake cursor for the watering can.
// The four scenes are deliberately different: a full summer garden with
// rain on the forecast, a heatwave day with withered crops, the shop
// with its upgrades, and the Harvest Festival eve in autumn gold.

import { plantAt, waterAt, endDay, checkGoals } from './garden.js';

function fill(s, plan, seeds) {
  // plan: array of [plotIndex, cropKey, wateredDays]
  s.can = 99;
  s.canMax = 99;
  s.seeds = { radish: 99, carrot: 99, tomato: 99, pumpkin: 99 };
  for (const [i, key, grown] of plan) {
    s.selectedSeed = key;
    plantAt(s, i);
    const p = s.plots[i];
    if (p.crop) {
      p.crop.grown = grown;
      waterAt(s, i); // every staged crop is moist: thirst is a gameplay state, not a staging one
    }
  }
  s.seeds = seeds || { radish: 3, carrot: 2, tomato: 1, pumpkin: 1 };
  s.can = 8;
  s.canMax = 8;
}

export function applyScene(s, name) {
  if (name === 'cover') {
    // Day 11, summer: a full garden at every stage, rain tomorrow.
    s.coins = 186;
    s.earned = 1500;
    s.harvestedTotal = 14;
    s.harvested = { radish: 6, carrot: 4, tomato: 3, pumpkin: 1 };
    fill(s, [
      [0, 'radish', 1], [1, 'radish', 0], [2, 'carrot', 1], [3, 'carrot', 2],
      [4, 'tomato', 2], [5, 'pumpkin', 3],
      [6, 'tomato', 1], [7, 'tomato', 2], [8, 'pumpkin', 2], [9, 'pumpkin', 1],
      [10, 'carrot', 2], [11, 'radish', 1],
      [12, 'radish', 1], [13, 'carrot', 0], [14, 'tomato', 1], [15, 'pumpkin', 4],
      [18, 'carrot', 2], [19, 'tomato', 3],
    ], { radish: 4, carrot: 3, tomato: 2, pumpkin: 1 });
    s.day = 11;
    s.tool = 'water';
    s.selectedSeed = 'tomato';
    s.log.push('Summer, Day 11 — rain tomorrow. Water what matters today.');
    return { x: 480, y: 240 };
  }
  if (name === 'tend') {
    // Day 8, heatwave: thirsty beds, a withered radish, aphids spreading.
    s.coins = 96;
    s.earned = 900;
    s.harvestedTotal = 9;
    s.harvested = { radish: 5, carrot: 3, tomato: 1, pumpkin: 0 };
    fill(s, [
      [0, 'radish', 1], [1, 'carrot', 2], [2, 'tomato', 2], [3, 'pumpkin', 3],
      [6, 'tomato', 3], [7, 'radish', 1], [8, 'carrot', 2], [9, 'pumpkin', 4],
      [12, 'carrot', 2], [13, 'tomato', 3], [14, 'pumpkin', 2], [20, 'radish', 1],
    ]);
    // the heatwave dried everything out: moisture gone, one crop lost
    for (const p of s.plots) if (p.crop) { p.moisture = 0; p.crop.dryDays = 1; }
    if (s.plots[0].crop) { s.plots[0].crop.withered = true; s.plots[0].crop.dryDays = 2; }
    if (s.plots[6].crop) s.plots[6].crop.pest = true;
    if (s.plots[13].crop) s.plots[13].crop.pest = true;
    s.plots[4].weed = true;
    s.plots[15].weed = true;
    s.day = 8;
    s.tool = 'shovel';
    s.selectedSeed = 'pumpkin';
    s.log.push('Heatwave, Day 8 — the soil is dry and a radish withered!');
    return { x: 620, y: 300 };
  }
  if (name === 'shop') {
    // Day 5: shop open — seeds AND upgrades, a healthy purse.
    s.coins = 148;
    s.earned = 600;
    s.harvestedTotal = 9;
    fill(s, [
      [0, 'radish', 1], [1, 'carrot', 1], [2, 'tomato', 2],
      [6, 'pumpkin', 1], [7, 'carrot', 2], [8, 'tomato', 1],
    ]);
    s.seeds = { radish: 3, carrot: 2, tomato: 1, pumpkin: 1 };
    s.upgrades = { bigcan: 1 };
    s.canMax = 12;
    s.can = 12;
    s.day = 5;
    s.shopOpen = true;
    s.log.push('Day 5 — time to stock up for summer.');
    return { x: 480, y: 320 };
  }
  if (name === 'festival') {
    // Day 27, winter eve of the festival: gold bar nearly full, pumpkins ripe.
    s.coins = 340;
    s.earned = 6800;
    s.harvestedTotal = 41;
    s.harvested = { radish: 16, carrot: 12, tomato: 8, pumpkin: 5 };
    fill(s, [
      [0, 'pumpkin', 4], [1, 'pumpkin', 3], [2, 'tomato', 3], [3, 'tomato', 3],
      [4, 'carrot', 2], [5, 'radish', 1],
      [6, 'carrot', 2], [7, 'carrot', 2], [8, 'radish', 1], [9, 'radish', 1],
      [10, 'pumpkin', 4], [11, 'tomato', 3],
      [12, 'tomato', 2], [13, 'pumpkin', 4], [14, 'carrot', 2], [15, 'radish', 1],
      [18, 'radish', 1], [19, 'pumpkin', 3],
    ], { radish: 2, carrot: 2, tomato: 1, pumpkin: 1 });
    s.day = 27;
    s.tool = 'harvest';
    s.selectedSeed = 'pumpkin';
    s.log.push('Winter, Day 27 — one more day to the Harvest Festival!');
    return { x: 300, y: 220 };
  }
  return null;
}
