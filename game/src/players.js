// Players: creation, formations, movement, stamina and dribbling.
// Each team fields five: a goalkeeper, two defenders and two attackers.
// Home (Garuda Merah) attacks right, away (Biru Samudra) attacks left.
import { PITCH, PLAYER_RADIUS, WALK_SPEED, SPRINT_SPEED, STAMINA_MAX, STAMINA_DRAIN, STAMINA_REGEN } from './config.js';

const HOME_SPOTS = [
  { role: 'GK', fx: 0.04, fy: 0.5 },
  { role: 'DF', fx: 0.2, fy: 0.28 },
  { role: 'DF', fx: 0.2, fy: 0.72 },
  { role: 'FW', fx: 0.42, fy: 0.32 },
  { role: 'FW', fx: 0.42, fy: 0.68 },
];

const NUMBERS = { GK: 1, DF: 4, FW: 9 };

export function createPlayer(team, index, formation) {
  const spot = formation[index];
  const p = {
    id: `${team.short}-${index}`,
    team,
    role: spot.role,
    number: NUMBERS[spot.role] + (index % 2),
    homeX: PITCH.x + PITCH.w * spot.fx,
    homeY: PITCH.y + PITCH.h * spot.fy,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    speed: WALK_SPEED,
    stamina: STAMINA_MAX,
    hasBall: false,
    kickCooldown: 0,
    // Animation state the renderer reads: facing angle, run-cycle phase,
    // goalkeeper dive (seconds left + direction) and a dodge burst for AI.
    face: team.attackDir > 0 ? 0 : Math.PI,
    runPhase: Math.random() * Math.PI * 2,
    dive: 0,
    diveDir: 1,
    dodgeT: 0,
    dodgeX: 0,
    dodgeY: 0,
  };
  // The goalkeeper wears a bright yellow kit so he reads at a glance.
  if (spot.role === 'GK') {
    p.kit = '#ffd43b';
    p.kitDark = '#8a6d00';
  } else {
    p.kit = team.kit;
    p.kitDark = team.kitDark;
  }
  return p;
}

export function createTeam(team, mirror) {
  const spots = HOME_SPOTS.map((s) => ({
    role: s.role,
    fx: mirror ? 1 - s.fx : s.fx,
    fy: s.fy,
  }));
  const players = spots.map((_, i) => createPlayer(team, i, spots));
  resetTeamToFormation(players);
  return players;
}

export function resetTeamToFormation(players) {
  for (const p of players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
    p.stamina = STAMINA_MAX;
  }
}

function clampToPitch(p) {
  p.x = Math.max(PITCH.x + PLAYER_RADIUS, Math.min(PITCH.x + PITCH.w - PLAYER_RADIUS, p.x));
  p.y = Math.max(PITCH.y + PLAYER_RADIUS, Math.min(PITCH.y + PITCH.h - PLAYER_RADIUS, p.y));
}

// Move a player by a unit direction for dt seconds; sprint costs stamina.
export function movePlayer(p, dirX, dirY, dt, sprinting) {
  const wantSprint = sprinting && p.stamina > 1 && (dirX !== 0 || dirY !== 0);
  const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
  p.x += dirX * speed * dt;
  p.y += dirY * speed * dt;
  p.vx = dirX * speed;
  p.vy = dirY * speed;
  if (dirX !== 0 || dirY !== 0) {
    p.face = Math.atan2(dirY, dirX);
    p.runPhase += (speed / 26) * dt;
  }
  if (wantSprint) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
  else p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * dt);
  clampToPitch(p);
}

// Steer a player toward a target point at a given speed (AI movement).
export function steerPlayer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const step = Math.min(dist, speed * dt);
  p.x += (dx / dist) * step;
  p.y += (dy / dist) * step;
  p.vx = (dx / dist) * speed;
  p.vy = (dy / dist) * speed;
  p.face = Math.atan2(dy, dx);
  p.runPhase += (speed / 26) * dt;
  clampToPitch(p);
}

export function tickCooldowns(players, dt) {
  for (const p of players) {
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
    if (p.dive > 0) p.dive -= dt;
    if (p.dodgeT > 0) p.dodgeT -= dt;
  }
}

// Keep players from overlapping each other.
export function separatePlayers(all) {
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 2;
      if (dist > 0 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        clampToPitch(a);
        clampToPitch(b);
      }
    }
  }
}
