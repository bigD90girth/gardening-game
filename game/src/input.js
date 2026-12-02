// Sprout Hollow — mouse and keyboard input.
// Clicks resolve top-down: overlay buttons, toolbar, seed chips, plots.

import { plotAt, BUTTONS, SEED_CHIPS, burst, toast } from './render.js';
import { plantAt, waterAt, harvestAt, shovelAt, buySeed, buyUpgrade, endDay } from './garden.js';
import { CROP_ORDER } from './crops.js';
import { playSfx } from './sound.js';

function hit(map, x, y) {
  for (const k of Object.keys(map)) {
    const b = map[k];
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return k;
  }
  return null;
}

function say(s, msg, sfx) {
  if (msg) toast(s, msg);
  if (sfx) playSfx(s, sfx);
}

export function handleClick(s, x, y) {
  // the festival banner takes one click to dismiss, then play resumes
  if (s.festivalResult) { s.festivalResult = null; return; }

  // overlays first
  if (s.shopOpen) {
    const k = hit(BUTTONS, x, y);
    if (k === 'shop:close') { s.shopOpen = false; return; }
    if (k && k.startsWith('shop:buy')) {
      const [, , n, key] = k.split(':');
      const msg = buySeed(s, key, parseInt(n, 10));
      say(s, msg || `Bought ${n}x seed.`, msg ? 'bad' : 'coin');
    }
    if (k && k.startsWith('shop:upg:')) {
      const key = k.slice('shop:upg:'.length);
      const msg = buyUpgrade(s, key);
      say(s, msg || 'Upgrade bought!', msg ? 'bad' : 'coin');
    }
    return;
  }
  if (s.goalsOpen) {
    if (hit(BUTTONS, x, y) === 'goals:close') s.goalsOpen = false;
    return;
  }
  if (s.helpOpen) {
    if (hit(BUTTONS, x, y) === 'help:close') s.helpOpen = false;
    return;
  }

  const b = hit(BUTTONS, x, y);
  if (b) {
    if (b.startsWith('tool:')) { s.tool = b.slice(5); playSfx(s, 'click'); return; }
    if (b === 'act:endday') { doEndDay(s); return; }
    if (b === 'act:shop') { s.shopOpen = true; playSfx(s, 'click'); return; }
    if (b === 'act:goals') { s.goalsOpen = true; playSfx(s, 'click'); return; }
    if (b === 'act:help') { s.helpOpen = true; playSfx(s, 'click'); return; }
    if (b === 'act:sound') { s.muted = !s.muted; return; }
  }
  const chip = hit(SEED_CHIPS, x, y);
  if (chip) { s.selectedSeed = chip; s.tool = 'plant'; playSfx(s, 'click'); return; }

  const i = plotAt(x, y);
  if (i < 0) return;
  if (s.tool === 'plant') {
    const msg = plantAt(s, i);
    if (!msg) { burstAtPlot(s, i, '#7ddb6a', 10); say(s, null, 'plant'); }
    else say(s, msg, 'bad');
  } else if (s.tool === 'water') {
    const msg = waterAt(s, i);
    if (!msg) { burstAtPlot(s, i, '#4da3ff', 14); say(s, null, 'water'); }
    else say(s, msg, 'bad');
  } else if (s.tool === 'harvest') {
    const msg = harvestAt(s, i);
    if (!msg) { burstAtPlot(s, i, '#ffd94d', 16); say(s, null, 'coin'); }
    else say(s, msg, 'bad');
  } else if (s.tool === 'shovel') {
    const msg = shovelAt(s, i);
    if (!msg) { burstAtPlot(s, i, '#a9805a', 8); say(s, null, 'dig'); }
    else say(s, msg, 'bad');
  }
}

function burstAtPlot(s, i, color, n) {
  const cx = 35 + (i % 6) * 150 + 70;
  const cy = 72 + Math.floor(i / 6) * 120 + 60;
  burst(s, cx, cy, color, n);
}

export function doEndDay(s) {
  endDay(s);
  playSfx(s, 'day');
  toast(s, `Day ${s.day} begins.`);
}

export function handleKey(s, key) {
  const k = key.toLowerCase();
  if (k === '1') s.tool = 'plant';
  else if (k === '2') s.tool = 'water';
  else if (k === '3') s.tool = 'harvest';
  else if (k === '4') s.tool = 'shovel';
  else if (k === 'z') s.selectedSeed = CROP_ORDER[0];
  else if (k === 'x') s.selectedSeed = CROP_ORDER[1];
  else if (k === 'c') s.selectedSeed = CROP_ORDER[2];
  else if (k === 'v') s.selectedSeed = CROP_ORDER[3];
  else if (k === ' ') { doEndDay(s); }
  else if (k === 's') { s.shopOpen = !s.shopOpen; s.goalsOpen = false; s.helpOpen = false; }
  else if (k === 'g') { s.goalsOpen = !s.goalsOpen; s.shopOpen = false; s.helpOpen = false; }
  else if (k === 'h') { s.helpOpen = !s.helpOpen; s.shopOpen = false; s.goalsOpen = false; }
  else if (k === 'm') { s.muted = !s.muted; }
  else if (k === 'escape') { s.shopOpen = false; s.goalsOpen = false; s.helpOpen = false; }
  if (['1', '2', '3', '4', 'z', 'x', 'c', 'v'].includes(k)) playSfx(s, 'click');
}
