// The crowd: thousands of supporters in the stands around the pitch.
// Each has a home spot, a shirt colour and a jump phase; excitement rises
// on goals and big moments, and the crowd jumps, waves and roars.
import { PITCH, CANVAS_W, CANVAS_H } from './config.js';

const SHIRT_COLORS = ['#e5322d', '#1f6fe5', '#f2c230', '#ffffff', '#ff7a1a', '#37b24d', '#f783ac', '#9c6bff'];

export function createCrowd(random) {
  const fans = [];
  // Stands ring: a band around the pitch, denser behind the goals.
  const bands = [
    { x0: 30, y0: 78, x1: CANVAS_W - 30, y1: PITCH.y - 14, rows: 4 }, // top stand
    { x0: 30, y0: PITCH.y + PITCH.h + 14, x1: CANVAS_W - 30, y1: CANVAS_H - 16, rows: 4 }, // bottom stand
    { x0: 26, y0: PITCH.y - 10, x1: PITCH.x - 14, y1: PITCH.y + PITCH.h + 10, rows: 3 }, // left stand
    { x0: PITCH.x + PITCH.w + 14, y0: PITCH.y - 10, x1: CANVAS_W - 26, y1: PITCH.y + PITCH.h + 10, rows: 3 }, // right stand
  ];
  for (const b of bands) {
    const cols = Math.floor((b.x1 - b.x0) / 11);
    for (let r = 0; r < b.rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = b.x0 + c * 11 + random.range(-2, 2);
        const y = b.y0 + r * 13 + random.range(-2, 2);
        fans.push({
          x,
          y,
          color: random.pick(SHIRT_COLORS),
          phase: random.range(0, Math.PI * 2),
          jumpSpeed: random.range(6, 11),
        });
      }
    }
  }
  return {
    fans,
    excitement: 0.25, // baseline buzz
    time: 0,
  };
}

// Excitement decays back to the baseline buzz after a big moment.
export function updateCrowd(crowd, dt) {
  crowd.time += dt;
  crowd.excitement += (0.25 - crowd.excitement) * 0.25 * dt;
}

export function exciteCrowd(crowd, amount) {
  crowd.excitement = Math.min(1, crowd.excitement + amount);
}

// How high a fan jumps right now: big on goals, a gentle sway otherwise.
export function fanJump(crowd, fan) {
  const e = crowd.excitement;
  const wave = Math.sin(crowd.time * fan.jumpSpeed + fan.phase);
  return wave * (1 + e * 7) * (0.4 + e);
}
