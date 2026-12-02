// Sprout Hollow — the rival gardener.
// One job: say how much Bram, the gardener over the fence, has earned
// by a given day, so the HUD can show the race the player is in. Bram
// is a pure function of the day number — deterministic, no state, no
// randomness — so the race bar is the same every run and every
// screenshot staged on that day shows the same Bram.
//
// The curve: Bram earns slowly at first and faster as the festival
// nears, ending at 7,400 coins on Day 28 — just under the 8,000 gold
// target, so GOLD still means beating Bram. A player on the staged
// arc is ahead early and neck-and-neck by the festival eve:
// Day 5: 348, Day 8: 853, Day 11: 1,510, Day 16: 2,889, Day 27: 6,966.

export const RIVAL_NAME = 'Bram';
export const RIVAL_FESTIVAL_TOTAL = 7400;
export const FESTIVAL_GOLD_TARGET = 8000;

export function rivalEarned(day) {
  if (day <= 1) return 0;
  const d = Math.min(day, 28);
  return Math.round(RIVAL_FESTIVAL_TOTAL * Math.pow((d - 1) / 27, 1.6));
}

// The race as the HUD draws it: both totals, both shares of the gold
// target, and who is ahead right now.
export function rivalProgress(youEarned, day) {
  const bram = rivalEarned(day);
  return {
    you: youEarned,
    bram,
    target: FESTIVAL_GOLD_TARGET,
    youPct: Math.min(1, youEarned / FESTIVAL_GOLD_TARGET),
    bramPct: Math.min(1, bram / FESTIVAL_GOLD_TARGET),
    ahead: youEarned >= bram,
    gap: Math.abs(youEarned - bram),
  };
}
