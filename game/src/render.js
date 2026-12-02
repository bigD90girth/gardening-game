// Sprout Hollow — all canvas drawing.
// One job: turn garden state into a readable picture. The garden beds
// are the hero; the HUD, calendar, toolbar and panels frame them.

import { CROPS, CROP_ORDER, SEASONS, seasonOf, dayInSeason, sellPrice } from './crops.js';
import { COLS, ROWS, GOALS, FESTIVAL_DAY, levelName, currentGoal, seasonProgress, festivalProgress } from './garden.js';
import { forecastFor } from './weather.js';
import { UPGRADES, UPGRADE_ORDER, upgradeCost } from './upgrades.js';
import { RIVAL_NAME, rivalEarned, rivalProgress } from './rival.js';

export const W = 960;
export const H = 640;
export const PLOT = { x0: 35, y0: 88, w: 140, h: 106, gx: 10, gy: 6 };

export function plotRect(i) {
  const c = i % COLS, r = Math.floor(i / COLS);
  return {
    x: PLOT.x0 + c * (PLOT.w + PLOT.gx),
    y: PLOT.y0 + r * (PLOT.h + PLOT.gy),
    w: PLOT.w, h: PLOT.h,
  };
}

export function plotAt(x, y) {
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, s, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.5, s * 0.32, s * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One crop, drawn recognisably at every stage.
function drawCrop(ctx, type, stage, cx, baseY, s, t, seed) {
  const c = CROPS[type];
  const sway = Math.sin(t / 700 + seed) * 0.06;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(sway);
  if (stage === 0) {
    leaf(ctx, -4, -6, 12, -0.5, c.leaf);
    leaf(ctx, 4, -6, 12, 0.5, c.leaf);
    ctx.fillStyle = '#7a5a3a';
    ctx.fillRect(-1, -8, 2, 8);
  } else if (stage === 1) {
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.stroke();
    leaf(ctx, -6, -14, 16, -0.6, c.leaf);
    leaf(ctx, 6, -18, 16, 0.6, c.leaf);
    leaf(ctx, 0, -26, 14, 0, '#6db35a');
  } else if (stage === 2) {
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    leaf(ctx, -10, -20, 20, -0.7, c.leaf);
    leaf(ctx, 10, -26, 20, 0.7, c.leaf);
    leaf(ctx, -4, -36, 16, -0.3, '#6db35a');
    leaf(ctx, 6, -38, 16, 0.3, '#6db35a');
    // a hint of the fruit to come
    ctx.fillStyle = c.color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(0, -30, 5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    if (type === 'radish') {
      ctx.fillStyle = c.color;
      ctx.beginPath(); ctx.arc(0, -12, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f7f7f7';
      ctx.beginPath(); ctx.arc(0, -2, 6, 0, Math.PI); ctx.fill();
      leaf(ctx, -8, -26, 18, -0.5, c.leaf);
      leaf(ctx, 8, -26, 18, 0.5, c.leaf);
      leaf(ctx, 0, -30, 16, 0, '#6db35a');
    } else if (type === 'carrot') {
      ctx.fillStyle = c.color;
      ctx.beginPath(); ctx.moveTo(-11, -14); ctx.lineTo(11, -14); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c85f0e'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(6, -8); ctx.moveTo(-4, -2); ctx.lineTo(4, -2); ctx.stroke();
      leaf(ctx, -7, -18, 18, -0.6, c.leaf);
      leaf(ctx, 7, -18, 18, 0.6, c.leaf);
      leaf(ctx, 0, -24, 16, 0, '#6db35a');
    } else if (type === 'tomato') {
      ctx.strokeStyle = c.leaf; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -36); ctx.stroke();
      leaf(ctx, -11, -22, 18, -0.7, c.leaf);
      leaf(ctx, 11, -28, 18, 0.7, c.leaf);
      ctx.fillStyle = c.color;
      for (const [dx, dy, r] of [[-9, -14, 9], [9, -20, 9], [0, -32, 8]]) {
        ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(-12, -17, 2.5, 0, Math.PI * 2); ctx.fill();
    } else { // pumpkin
      ctx.fillStyle = c.color;
      ctx.beginPath(); ctx.ellipse(0, -12, 24, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d96f0e'; ctx.lineWidth = 2;
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath(); ctx.ellipse(dx, -12, 5, 16, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      }
      ctx.strokeStyle = '#4a7a2e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(4, -36, 10, -34); ctx.stroke();
      leaf(ctx, -14, -28, 16, -0.8, c.leaf);
      leaf(ctx, 14, -30, 16, 0.8, c.leaf);
    }
  }
  ctx.restore();
}

function drawWeed(ctx, cx, baseY, t, seed) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.strokeStyle = '#2c6e2e'; ctx.lineWidth = 2.5;
  for (let k = -2; k <= 2; k++) {
    const h = 14 + ((seed + k * 7) % 10);
    ctx.beginPath();
    ctx.moveTo(k * 6, 0);
    ctx.quadraticCurveTo(k * 8 + Math.sin(t / 500 + seed + k) * 3, -h * 0.6, k * 7, -h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCan(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#3f7fd0';
  rr(ctx, -14, -12, 28, 22, 6); ctx.fill();
  ctx.fillStyle = '#2f66ad';
  ctx.beginPath(); ctx.moveTo(12, -6); ctx.lineTo(26, -14); ctx.lineTo(28, -8); ctx.lineTo(14, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7fb3ea';
  ctx.fillRect(24, -16, 6, 5);
  ctx.strokeStyle = '#2f66ad'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-14, 0, 8, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-4, -17, 8, 5);
  ctx.restore();
}

export function burst(s, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    s.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 120,
      life: 0.7 + Math.random() * 0.4, t: 0, color, size: 2 + Math.random() * 3,
    });
  }
}

export function toast(s, msg) {
  s.toasts.push({ msg, t: 0, life: 2.2 });
  if (s.toasts.length > 3) s.toasts.shift();
}

export const BUTTONS = {};
export const SEED_CHIPS = {};

export function render(ctx, s, mx, my, t) {
  const season = seasonOf(s.day);
  // sky + grass: every season gets its own palette, so the four
  // screenshots read as four different scenes at a glance.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.55, season.grass);
  sky.addColorStop(1, season.grass2);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i++) {
    const cx = ((t / 90 + i * 340) % 1100) - 80;
    const cy = 18 + i * 16;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26, cy + 4, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- HUD ----
  ctx.fillStyle = 'rgba(30,52,26,0.88)';
  rr(ctx, 0, 0, W, 58, 0); ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 Sprout Hollow', 16, 20);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`🪙 ${s.coins} coins   •   earned ${s.earned}   •   🌾 ${s.harvestedTotal} harvested`, 16, 44);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(`Day ${s.day} — ${season.name}`, W - 16, 20);
  const g = currentGoal(s);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText(g ? `${levelName(s.earned)} · Goal: ${g.text}` : `${levelName(s.earned)} · All goals done!`, W - 16, 44);
  ctx.textAlign = 'left';

  // season calendar strip
  const calX = 340, calY = 10, calW = 268, calH = 38;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, calX, calY, calW, calH, 8); ctx.fill();
  SEASONS.forEach((sn, i) => {
    const bx = calX + 6 + i * 66, by = calY + 5, bw = 60, bh = 28;
    const active = sn.key === season.key;
    ctx.fillStyle = active ? '#ffe9a8' : 'rgba(255,255,255,0.25)';
    rr(ctx, bx, by, bw, bh, 6); ctx.fill();
    ctx.fillStyle = active ? '#3a2c10' : '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sn.name, bx + bw / 2, by + 11);
    ctx.fillStyle = active ? '#7a5a1a' : 'rgba(255,255,255,0.8)';
    for (let d = 0; d < 7; d++) {
      ctx.beginPath();
      ctx.arc(bx + 9 + d * 7, by + 21, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = active && d < dayInSeason(s.day) ? '#3a2c10' : 'rgba(255,255,255,0.45)';
      ctx.fill();
    }
    ctx.textAlign = 'left';
  });

  // The race to the Harvest Festival, always on screen: your gold bar
  // against Bram's. Two bars, both labelled in bold, so the stakes read
  // at thumbnail scale in every screenshot, not just at the festival.
  const fest = festivalProgress(s);
  const race = rivalProgress(s.earned, s.day);
  const fc = forecastFor(s.day);
  const fmt = (n) => n.toLocaleString('en-US');
  const raceRow = (y, label, pct, fill, num) => {
    ctx.fillStyle = '#2e4a2f';
    ctx.fillRect(0, y, 52, 12);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 26, y + 7);
    ctx.fillStyle = '#6b543a';
    ctx.fillRect(56, y, W - 56, 12);
    ctx.fillStyle = fill;
    ctx.fillRect(56, y, (W - 56) * pct, 12);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'right';
    ctx.fillText(num, W - 8, y + 7);
    ctx.textAlign = 'left';
  };
  raceRow(58, 'YOU', race.youPct, '#ffd94d', `${fmt(race.you)} / ${fmt(fest.target)} · ${fest.daysLeft}d left`);
  raceRow(71, 'BRAM', race.bramPct, '#c65a3c', `${fmt(race.bram)} · ${race.ahead ? `you lead by ${fmt(race.gap)}` : `${RIVAL_NAME} leads by ${fmt(race.gap)}`}`);

  // ---- garden beds ----
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = plotRect(i);
    const p = s.plots[i];
    const hover = plotAt(mx, my) === i;
    ctx.fillStyle = p.crop && p.crop.water > 0 ? '#5d4023' : '#7a5230';
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = hover ? '#ffe9a8' : '#4a3018';
    ctx.lineWidth = hover ? 3 : 2;
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
    // soil rows
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1;
    for (let k = 1; k < 3; k++) {
      ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + (r.h / 3) * k); ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 3) * k); ctx.stroke();
    }
    const cx = r.x + r.w / 2, baseY = r.y + r.h - 18;
    // soil moisture bar — the soil remembers yesterday's water
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(r.x + 8, r.y + r.h - 10, r.w - 16, 5);
    ctx.fillStyle = '#4da3ff';
    ctx.fillRect(r.x + 8, r.y + r.h - 10, (r.w - 16) * (p.moisture / 100), 5);
    if (p.weed) drawWeed(ctx, cx - 30, baseY, t, i * 3 + 1);
    if (p.crop) {
      if (p.crop.withered) {
        // a withered crop: brown, drooping, and lost — the cost of neglect
        ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx - 8, baseY - 14, cx - 14, baseY - 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx + 8, baseY - 12, cx + 14, baseY - 6); ctx.stroke();
        ctx.fillStyle = '#c98a4b';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText('🥀 withered', r.x + 8, r.y + 14);
      } else {
        drawCrop(ctx, p.crop.type, Math.min(3, p.crop.grown), cx, baseY, 1, t, i * 7 + 2);
        if (p.crop.golden) {
          // the jackpot glows: a gold halo, sparkles and a gold frame
          // around the bed, so a golden crop reads at thumbnail scale
          ctx.save();
          ctx.globalAlpha = 0.30;
          ctx.fillStyle = '#ffd94d';
          ctx.beginPath(); ctx.arc(cx, baseY - 22, 36, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          ctx.fillStyle = '#fff3c4';
          for (const [dx, dy] of [[-26, -46], [24, -40], [6, -52]]) {
            ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, 2.5, 0, Math.PI * 2); ctx.fill();
          }
          ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
          rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8); ctx.stroke();
        }
      }
      if (!p.crop.withered) {
        if (p.crop.pest) {
          ctx.fillStyle = '#222';
          for (const [dx, dy] of [[-14, -34], [10, -26], [0, -40]]) {
            ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, 3, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText('🐛', cx + 22, baseY - 44);
        }
        // moisture + ripeness: a thirsty crop says so before it dies
        if (p.moisture > 0) {
          ctx.fillStyle = '#4da3ff';
          ctx.font = '13px sans-serif';
          ctx.fillText('💧', r.x + 6, r.y + 16);
        } else {
          ctx.fillStyle = '#ffb347';
          ctx.font = 'bold 11px sans-serif';
          ctx.fillText('THIRSTY', r.x + 8, r.y + 28);
        }
        if (p.crop.grown >= CROPS[p.crop.type].days) {
          ctx.fillStyle = p.crop.golden ? '#ffd94d' : '#ffe9a8';
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText(p.crop.golden ? '★ GOLD ★' : '✦ RIPE ✦', r.x + r.w / 2 - 26, r.y + 14);
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.font = '11px sans-serif';
          ctx.fillText(`${CROPS[p.crop.type].name} ${p.crop.grown}/${CROPS[p.crop.type].days}`, r.x + 8, r.y + 14);
        }
      }
    } else if (!p.weed) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed', cx, baseY - 8);
      ctx.textAlign = 'left';
    }
  }

  // ---- toolbar ----
  ctx.fillStyle = 'rgba(30,52,26,0.88)';
  rr(ctx, 0, 556, W, 84, 0); ctx.fill();
  const tools = [
    { key: 'plant', label: '🌱 Plant (1)', hint: 'plant selected seed' },
    { key: 'water', label: '💧 Water (2)', hint: 'water a crop' },
    { key: 'harvest', label: '🧺 Harvest (3)', hint: 'pick ripe crops' },
    { key: 'shovel', label: '🪏 Shovel (4)', hint: 'clear weeds & pests' },
  ];
  tools.forEach((tl, i) => {
    const bx = 16 + i * 132, by = 564, bw = 122, bh = 30;
    BUTTONS['tool:' + tl.key] = { x: bx, y: by, w: bw, h: bh };
    const active = s.tool === tl.key;
    // an empty can reads as empty: the water button goes dim
    const dim = tl.key === 'water' && s.can <= 0;
    ctx.fillStyle = active ? '#ffe9a8' : dim ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.16)';
    rr(ctx, bx, by, bw, bh, 7); ctx.fill();
    ctx.fillStyle = active ? '#3a2c10' : dim ? 'rgba(255,255,255,0.4)' : '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dim ? '💧 Empty' : tl.label, bx + bw / 2, by + bh / 2 + 1);
    ctx.textAlign = 'left';
  });
  // action buttons
  const acts = [
    { key: 'endday', label: '🌙 End Day', w: 104 },
    { key: 'shop', label: '🛒 Shop', w: 66 },
    { key: 'goals', label: '🎯 Goals', w: 72 },
    { key: 'help', label: '? Help', w: 56 },
    { key: 'sound', label: s.muted ? '🔇 Muted' : '🔊 Sound', w: 76 },
  ];
  let ax = 548;
  for (const a of acts) {
    const bx = ax, by = 564, bw = a.w, bh = 30;
    BUTTONS['act:' + a.key] = { x: bx, y: by, w: bw, h: bh };
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, bx, by, bw, bh, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(a.label, bx + bw / 2, by + bh / 2 + 1);
    ctx.textAlign = 'left';
    ax += bw + 6;
  }
  // seed picker row
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Seeds:', 16, 618);
  CROP_ORDER.forEach((key, i) => {
    const c = CROPS[key];
    const bx = 70 + i * 168, by = 602, bw = 158, bh = 30;
    SEED_CHIPS[key] = { x: bx, y: by, w: bw, h: bh };
    const active = s.selectedSeed === key;
    ctx.fillStyle = active ? '#ffe9a8' : 'rgba(255,255,255,0.16)';
    rr(ctx, bx, by, bw, bh, 7); ctx.fill();
    ctx.fillStyle = active ? '#3a2c10' : '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`${c.name} ${c.cost}c · own ${s.seeds[key] || 0}`, bx + 8, by + bh / 2 + 1);
  });
  ctx.fillStyle = '#cfe8b8';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`💧 ${s.can}/${s.canMax} · x2! · ${fc.today.icon}→${fc.tomorrow.icon}`, 740, 618);

  // toasts
  s.toasts.forEach((tt, i) => {
    ctx.globalAlpha = Math.max(0, 1 - tt.t / tt.life);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tt.msg, W / 2, 92 + i * 22);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  });

  // season tint
  if (season.tint) {
    ctx.fillStyle = season.tint;
    ctx.fillRect(0, 0, W, H);
  }

  // shop / goals / help overlays
  if (s.shopOpen) drawShop(ctx, s);
  if (s.goalsOpen) drawGoals(ctx, s);
  if (s.helpOpen) drawHelp(ctx, s);
  if (s.festivalResult) drawFestival(ctx, s);

  // watering can in hand
  if (s.tool === 'water' && !s.shopOpen && !s.goalsOpen && !s.helpOpen) {
    drawCan(ctx, mx, my - 6, 1.1);
  }

  // particles
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShop(ctx, s) {
  ctx.fillStyle = 'rgba(10,20,10,0.6)';
  ctx.fillRect(0, 0, W, H);
  const x = 220, y = 60, w = 520, h = 560;
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.fillStyle = '#3a2c10';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🛒 Seed Shop', x + w / 2, y + 40);
  ctx.font = '15px sans-serif';
  ctx.fillText(`You have ${s.coins} coins. Seeds go to your inventory.`, x + w / 2, y + 66);
  ctx.textAlign = 'left';
  BUTTONS['shop:close'] = { x: x + w - 46, y: y + 12, w: 34, h: 30 };
  ctx.fillStyle = '#d92b2b';
  rr(ctx, x + w - 46, y + 12, 34, 30, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✕', x + w - 29, y + 28);
  ctx.textAlign = 'left';
  CROP_ORDER.forEach((key, i) => {
    const c = CROPS[key];
    const ry = y + 86 + i * 60;
    ctx.fillStyle = i % 2 ? '#f3e9cf' : '#efe2c2';
    rr(ctx, x + 24, ry, w - 48, 52, 8); ctx.fill();
    ctx.fillStyle = '#3a2c10';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`${c.name} — ${c.cost}c each`, x + 40, ry + 16);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#6b543a';
    ctx.fillText(c.blurb, x + 40, ry + 33);
    const bonus = c.season === seasonOf(s.day).key ? 'x2 this season!' : `x2 in ${c.season}`;
    ctx.fillText(`Sells ${c.sell}c · ${bonus} · Owned: ${s.seeds[key] || 0}`, x + 40, ry + 47);
    const bx = x + w - 150;
    BUTTONS['shop:buy1:' + key] = { x: bx, y: ry + 8, w: 56, h: 34 };
    ctx.fillStyle = '#3f9e4d';
    rr(ctx, bx, ry + 8, 56, 34, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Buy 1', bx + 28, ry + 27);
    BUTTONS['shop:buy5:' + key] = { x: bx + 64, y: ry + 8, w: 56, h: 34 };
    ctx.fillStyle = '#2f7d32';
    rr(ctx, bx + 64, ry + 8, 56, 34, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText('Buy 5', bx + 92, ry + 27);
    ctx.textAlign = 'left';
  });
  // upgrades: the reason to save coins instead of spending them on seeds
  ctx.fillStyle = '#3a2c10';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('Upgrades', x + 24, y + 346);
  UPGRADE_ORDER.forEach((key, i) => {
    const u = UPGRADES[key];
    const owned = s.upgrades[key] || 0;
    const maxed = owned >= u.max;
    const cost = upgradeCost(s, key);
    const ry = y + 358 + i * 46;
    ctx.fillStyle = i % 2 ? '#e8dcc0' : '#e2d3ae';
    rr(ctx, x + 24, ry, w - 48, 40, 8); ctx.fill();
    ctx.fillStyle = '#3a2c10';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${u.name} — ${cost}c`, x + 40, ry + 14);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#6b543a';
    ctx.fillText(`${u.blurb} Owned: ${owned}${u.max < 99 ? '/' + u.max : ''}`, x + 40, ry + 31);
    const bx = x + w - 96;
    BUTTONS['shop:upg:' + key] = { x: bx, y: ry + 5, w: 72, h: 30 };
    ctx.fillStyle = maxed ? '#9a9a9a' : s.coins >= cost ? '#b8860b' : '#c9b896';
    rr(ctx, bx, ry + 5, 72, 30, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(maxed ? 'Max' : 'Buy', bx + 36, ry + 21);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#6b543a';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tip: plant what the season rewards — check the calendar up top.', x + w / 2, y + h - 14);
  ctx.textAlign = 'left';
}

function drawGoals(ctx, s) {
  ctx.fillStyle = 'rgba(10,20,10,0.6)';
  ctx.fillRect(0, 0, W, H);
  const x = 260, y = 130, w = 440, h = 400;
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  BUTTONS['goals:close'] = { x: x + w - 46, y: y + 12, w: 34, h: 30 };
  ctx.fillStyle = '#d92b2b';
  rr(ctx, x + w - 46, y + 12, 34, 30, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✕', x + w - 29, y + 28);
  ctx.fillStyle = '#3a2c10';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('🎯 Garden Goals', x + w / 2, y + 42);
  ctx.textAlign = 'left';
  GOALS.forEach((g, i) => {
    const ry = y + 66 + i * 36;
    const done = i < s.goalIndex;
    const cur = i === s.goalIndex;
    ctx.fillStyle = done ? '#cfe8b8' : cur ? '#ffe9a8' : '#efe2c2';
    rr(ctx, x + 24, ry, w - 48, 30, 7); ctx.fill();
    ctx.fillStyle = '#3a2c10';
    ctx.font = (done || cur ? 'bold ' : '') + '15px sans-serif';
    ctx.fillText(`${done ? '✓' : cur ? '►' : '○'} ${g.text}  (+${g.reward}c)`, x + 36, ry + 20);
  });
  ctx.fillStyle = '#6b543a';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Level: ${levelName(s.earned)} — earned ${s.earned} coins in total.`, x + w / 2, y + h - 18);
  ctx.textAlign = 'left';
}

function drawHelp(ctx, s) {
  ctx.fillStyle = 'rgba(10,20,10,0.6)';
  ctx.fillRect(0, 0, W, H);
  const x = 240, y = 140, w = 480, h = 340;
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  BUTTONS['help:close'] = { x: x + w - 46, y: y + 12, w: 34, h: 30 };
  ctx.fillStyle = '#d92b2b';
  rr(ctx, x + w - 46, y + 12, 34, 30, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✕', x + w - 29, y + 28);
  ctx.fillStyle = '#3a2c10';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('How to play', x + w / 2, y + 42);
  ctx.textAlign = 'left';
  ctx.font = '15px sans-serif';
  const lines = [
    '1. Pick a seed below, Plant it in an empty bed.',
    '2. Water it (💧) — the can holds 8 a day, it refills',
    '    each morning. Crops grow only on moist soil.',
    '3. Press End Day (Space). Rain soaks every bed free;',
    '    heatwaves dry them out and wither thirsty crops.',
    '4. Harvest (🧺) to sell. Pull weeds and aphids',
    '    with the Shovel (🪏) before they spread.',
    '5. Crops sell double in their favourite season.',
    '6. Day 28 is the Harvest Festival — earn 8,000',
    '    coins by then for GOLD. Upgrades live in the Shop.',
    'Keys: 1-4 tools · Z/X/C/V seeds · Space day · S shop',
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, x + 30, y + 80 + i * 26));
}

function drawFestival(ctx, s) {
  // The Day 28 verdict, gold on green, dismissible with one click.
  const x = 230, y = 220, w = 500, h = 150;
  ctx.fillStyle = 'rgba(10,20,10,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff3c4';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  BUTTONS['festival:close'] = { x: x + w - 46, y: y + 12, w: 34, h: 30 };
  ctx.fillStyle = '#d92b2b';
  rr(ctx, x + w - 46, y + 12, 34, 30, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✕', x + w - 29, y + 28);
  const medal = { gold: '🏆 GOLD', silver: '🥈 SILVER', bronze: '🥉 BRONZE', missed: 'No medal' }[s.festivalResult];
  ctx.fillStyle = '#3a2c10';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('🎃 Harvest Festival!', x + w / 2, y + 56);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${medal} — ${s.earned} coins earned`, x + w / 2, y + 92);
  const bram = rivalEarned(FESTIVAL_DAY);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#7a5a1a';
  ctx.fillText(s.earned >= bram
    ? `${RIVAL_NAME} earned ${bram} — you beat him by ${s.earned - bram}!`
    : `${RIVAL_NAME} earned ${bram} — he beat you by ${bram - s.earned}.`,
    x + w / 2, y + 114);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#6b543a';
  ctx.fillText(s.festivalResult === 'missed'
    ? 'The festival came and went. The garden goes on — grow on!'
    : 'The village feasts on your harvest. The garden goes on!',
    x + w / 2, y + 136);
  ctx.textAlign = 'left';
}
