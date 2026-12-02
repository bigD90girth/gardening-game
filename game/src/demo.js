// Sprout Hollow — screenshot scenes.
// ?scene=cover|tend|shop|dusk sets up a real garden through the game's
// own rules (plant/water/endDay), so every screenshot is the game
// itself, just further along. Returns a fake cursor for the watering can.

import { plantAt, waterAt, endDay } from './garden.js';

function fill(s, plan) {
  // plan: array of [plotIndex, cropKey, wateredDays]
  s.seeds = { radish: 99, carrot: 99, tomato: 99, pumpkin: 99 };
  for (const [i, key, grown] of plan) {
    s.selectedSeed = key;
    plantAt(s, i);
    const p = s.plots[i];
    if (p.crop) {
      p.crop.grown = grown;
      if (grown >= 1) waterAt(s, i);
    }
  }
  // tidy the seed pouch for display after the demo planting
  s.seeds = { radish: 3, carrot: 2, tomato: 1, pumpkin: 1 };
}

export function applyScene(s, name) {
  if (name === 'cover') {
    // Day 3, spring: beds at every stage, can in hand.
    s.coins = 86;
    fill(s, [
      [0, 'radish', 1], [1, 'radish', 0], [2, 'carrot', 1], [3, 'carrot', 2],
      [6, 'tomato', 1], [7, 'tomato', 2], [8, 'pumpkin', 2], [9, 'pumpkin', 1],
      [12, 'radish', 1], [13, 'carrot', 0], [14, 'tomato', 1], [19, 'carrot', 2],
    ]);
    s.day = 3;
    s.tool = 'water';
    s.selectedSeed = 'tomato';
    s.log.push('Spring, Day 3 — the beds are coming alive.');
    return { x: 480, y: 240 };
  }
  if (name === 'tend') {
    // Day 6: ripe crops, a weed, aphids — the tending moment.
    s.coins = 54;
    s.earned = 132;
    s.harvestedTotal = 6;
    s.harvested.radish = 4;
    s.harvested.carrot = 2;
    fill(s, [
      [0, 'radish', 1], [1, 'carrot', 2], [2, 'tomato', 2], [3, 'pumpkin', 3],
      [6, 'tomato', 3], [7, 'radish', 1], [8, 'carrot', 2], [9, 'pumpkin', 4],
      [12, 'carrot', 2], [13, 'tomato', 3], [14, 'pumpkin', 2], [20, 'radish', 1],
    ]);
    s.plots[4].weed = true;
    s.plots[15].weed = true;
    if (s.plots[6].crop) s.plots[6].crop.pest = true;
    s.day = 6;
    s.tool = 'harvest';
    s.selectedSeed = 'pumpkin';
    s.log.push('Day 6 — tomatoes are ripe! Watch the weeds and aphids.');
    return { x: 620, y: 300 };
  }
  if (name === 'shop') {
    // Day 5: shop open, a healthy purse, seeds in stock.
    s.coins = 148;
    s.earned = 210;
    s.harvestedTotal = 9;
    fill(s, [
      [0, 'radish', 1], [1, 'carrot', 1], [2, 'tomato', 2],
      [6, 'pumpkin', 1], [7, 'carrot', 2], [8, 'tomato', 1],
    ]);
    s.seeds = { radish: 3, carrot: 2, tomato: 1, pumpkin: 1 };
    s.day = 5;
    s.shopOpen = true;
    s.log.push('Day 5 — time to stock up for summer.');
    return { x: 480, y: 320 };
  }
  if (name === 'dusk') {
    // Day 9, summer evening: big harvest, pumpkins ripening.
    s.coins = 240;
    s.earned = 380;
    s.harvestedTotal = 16;
    s.harvested = { radish: 6, carrot: 5, tomato: 3, pumpkin: 2 };
    fill(s, [
      [0, 'pumpkin', 4], [1, 'pumpkin', 3], [2, 'tomato', 3], [3, 'tomato', 3],
      [6, 'carrot', 2], [7, 'carrot', 2], [8, 'radish', 1], [9, 'radish', 1],
      [12, 'tomato', 2], [13, 'pumpkin', 4], [14, 'carrot', 2], [18, 'radish', 1],
    ]);
    s.day = 9;
    s.tool = 'harvest';
    s.selectedSeed = 'pumpkin';
    s.log.push('Summer, Day 9 — the pumpkin patch is paying off.');
    return { x: 300, y: 220 };
  }
  return null;
}
