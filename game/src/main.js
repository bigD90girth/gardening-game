// Sprout Hollow — boot and game loop.
// Own code: a cozy garden game. Plant seeds, water them, end the day,
// harvest for coins, mind the weeds and aphids, chase the goal chain
// through the seasons. No network, no libraries, canvas only.

import { newGame, checkGoals } from './garden.js';
import { render, W, H } from './render.js';
import { handleClick, handleKey } from './input.js';
import { applyScene } from './demo.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = newGame();

let mouse = { x: W / 2, y: 300 };
let fakeMouse = null;

const params = new URLSearchParams(location.search);
const scene = params.get('scene');
if (scene) {
  const fm = applyScene(state, scene);
  if (fm) fakeMouse = fm;
  // staged scenes set day/earned directly: advance the goal chain to match
  checkGoals(state);
}

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * W,
    y: ((e.clientY - r.top) / r.height) * H,
  };
}

canvas.addEventListener('mousemove', (e) => { mouse = toGame(e); });
canvas.addEventListener('click', (e) => {
  const p = toGame(e);
  mouse = p;
  handleClick(state, p.x, p.y);
});
window.addEventListener('keydown', (e) => {
  if (e.key === ' ') e.preventDefault();
  handleKey(state, e.key);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const p of state.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const t of state.toasts) t.t += dt;
  state.toasts = state.toasts.filter((t) => t.t < t.life);
  const m = fakeMouse || mouse;
  render(ctx, state, m.x, m.y, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
