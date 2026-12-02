// Sprout Hollow — shop upgrades.
// One job: define the things coins buy besides seeds. Each is a single
// purchase with an immediate, visible effect, so the shop is a decision,
// not a vending machine: a bigger can, a scarecrow that keeps aphids
// away, fertilizer that pushes every growing crop a stage, and a
// sprinkler that waters the top row every morning. The can's price
// doubles each time you buy one, so money keeps mattering late.

import { CROPS } from './crops.js';

export const UPGRADES = {
  bigcan: {
    key: 'bigcan', name: 'Big Watering Can', cost: 80, scale: 2, repeat: true, max: 3,
    blurb: '+4 water a day, forever. Price doubles each time.',
    apply(s) { s.canMax += 4; s.can = Math.min(s.can + 4, s.canMax); },
  },
  scarecrow: {
    key: 'scarecrow', name: 'Scarecrow', cost: 50, repeat: true, max: 99,
    blurb: 'No aphids for the next 3 days.',
    apply(s) { s.scarecrowDays = 3; },
  },
  fertilizer: {
    key: 'fertilizer', name: 'Fertilizer', cost: 25, repeat: true, max: 99,
    blurb: 'Every growing crop jumps one stage, right now.',
    apply(s) {
      for (const p of s.plots) {
        if (p.crop && !p.crop.withered) {
          p.crop.grown = Math.min(p.crop.grown + 1, CROPS[p.crop.type].days);
        }
      }
    },
  },
  sprinkler: {
    key: 'sprinkler', name: 'Sprinkler', cost: 400, repeat: false, max: 1,
    blurb: 'Waters the top row every morning, free.',
    apply(s) { /* the flag is the upgrade: endDay waters row 0 */ },
  },
};

export const UPGRADE_ORDER = ['bigcan', 'scarecrow', 'fertilizer', 'sprinkler'];

// What this upgrade costs right now, with the can's doubling applied.
export function upgradeCost(s, key) {
  const u = UPGRADES[key];
  const owned = s.upgrades[key] || 0;
  return u.cost * Math.pow(u.scale || 1, owned);
}
