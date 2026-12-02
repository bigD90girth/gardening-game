// Sprout Hollow — crop and season definitions.
// One crop, one schedule: each crop pays off on a different clock and
// earns double in its favourite season, so the choice is always
// "plant now" vs "wait for what the season rewards".

export const CROPS = {
  radish: {
    key: 'radish', name: 'Radish', cost: 5, days: 1, sell: 8,
    season: 'spring', color: '#e24545', leaf: '#3f9e4d',
    blurb: 'Fast and cheap. Ready tomorrow.',
  },
  carrot: {
    key: 'carrot', name: 'Carrot', cost: 10, days: 2, sell: 18,
    season: 'summer', color: '#f07f13', leaf: '#57a83c',
    blurb: 'Two watered days. Steady earner.',
  },
  tomato: {
    key: 'tomato', name: 'Tomato', cost: 18, days: 3, sell: 32,
    season: 'summer', color: '#d92b2b', leaf: '#2f7d32',
    blurb: 'Three days on the vine. Worth the wait.',
  },
  pumpkin: {
    key: 'pumpkin', name: 'Pumpkin', cost: 30, days: 4, sell: 60,
    season: 'autumn', color: '#ff8c1a', leaf: '#2e7d32',
    blurb: 'Four days, one giant prize.',
  },
};

export const CROP_ORDER = ['radish', 'carrot', 'tomato', 'pumpkin'];

export const SEASONS = [
  { key: 'spring', name: 'Spring', sky: '#aee3f5', grass: '#c4e8a8', grass2: '#8fc97a', tint: null, bonus: 'Radish x2' },
  { key: 'summer', name: 'Summer', sky: '#8fd0f0', grass: '#cfe8b8', grass2: '#8fbf6f', tint: null, bonus: 'Carrot & Tomato x2' },
  { key: 'autumn', name: 'Autumn', sky: '#f5c98a', grass: '#ecd28a', grass2: '#c08a3e', tint: 'rgba(214,124,32,0.12)', bonus: 'Pumpkin x2' },
  { key: 'winter', name: 'Winter', sky: '#cdd9e5', grass: '#dfe6ea', grass2: '#a7b8b0', tint: 'rgba(150,180,210,0.20)', bonus: 'No bonus — weeds spread' },
];

export const SEASON_LEN = 7; // days per season

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / SEASON_LEN) % 4];
}

export function dayInSeason(day) {
  return ((day - 1) % SEASON_LEN) + 1;
}

export function sellPrice(cropKey, day) {
  const c = CROPS[cropKey];
  return c.season === seasonOf(day).key ? c.sell * 2 : c.sell;
}
