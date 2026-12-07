// Opponent AI (Biru Samudra) and support movement for the home team.
// The nearest away player presses the ball carrier, the next two cut off
// passing lanes, the goalkeeper guards the line, and the ball carrier
// dribbles, passes to a freer teammate or shoots when close.
import { PITCH, AI_SPEED, GK_SPEED, PASS_SPEED, SHOT_SPEED, PLAYER_RADIUS } from './config.js';
import { steerPlayer } from './players.js';
import { kickBall } from './ball.js';

function nearestTo(players, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { player: best, dist: bestD };
}

function goalTarget(team) {
  const cy = PITCH.y + PITCH.h / 2;
  return team.attackDir > 0
    ? { x: PITCH.x + PITCH.w, y: cy }
    : { x: PITCH.x, y: cy };
}

function distToGoal(p, team) {
  const g = goalTarget(team);
  return Math.hypot(g.x - p.x, g.y - p.y);
}

// Pick the teammate best placed to receive a pass: ahead of the passer,
// not too close to an opponent, roughly in the given direction.
function choosePassTarget(passer, teammates, opponents) {
  let best = null;
  let bestScore = -Infinity;
  for (const t of teammates) {
    if (t === passer) continue;
    const dx = t.x - passer.x;
    const dy = t.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 60 || dist > 620) continue;
    const { dist: oppD } = nearestTo(opponents, t.x, t.y);
    const forward = passer.team.attackDir * dx;
    const score = forward * 0.6 + oppD * 1.4 - dist * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

export function updateAwayAI(match, dt, sounds) {
  const { away, home, ball } = match;
  const goal = goalTarget(match.awayTeam);
  const ownGoal = goalTarget(match.homeTeam);

  for (const p of away) {
    if (p.kickCooldown > 0) continue;
    if (p.role === 'GK') {
      // Goalkeeper shuffles along the line, tracking the ball.
      const gx = match.awayTeam.attackDir > 0 ? PITCH.x + PITCH.w - 26 : PITCH.x + 26;
      const gy = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.32;
      steerPlayer(p, gx, gy, GK_SPEED, dt);
      continue;
    }
    if (ball.owner === p) {
      // Ball carrier: dribble toward goal, pass if pressed, shoot if close.
      const dGoal = distToGoal(p, match.awayTeam);
      const { dist: pressD } = nearestTo(home, p.x, p.y);
      if (dGoal < 260) {
        const aimY = goal.y + (Math.random() - 0.5) * 70;
        kickBall(ball, p.x, p.y, goal.x, aimY, SHOT_SPEED, 190);
        p.hasBall = false;
        p.kickCooldown = 0.7;
        sounds.playKick(1);
      } else if (pressD < 55) {
        const target = choosePassTarget(p, away, home);
        if (target) {
          kickBall(ball, p.x, p.y, target.x, target.y, PASS_SPEED, 0);
          p.hasBall = false;
          p.kickCooldown = 0.5;
          sounds.playKick(0.5);
        } else {
          steerPlayer(p, goal.x, goal.y, AI_SPEED, dt);
        }
      } else {
        steerPlayer(p, goal.x, goal.y, AI_SPEED, dt);
      }
      continue;
    }
    if (ball.owner && ball.owner.team === match.awayTeam) {
      // Support run: spread out ahead of the ball.
      const tx = p.homeX + match.awayTeam.attackDir * 90;
      const ty = p.homeY + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.25;
      steerPlayer(p, tx, ty, AI_SPEED * 0.8, dt);
      continue;
    }
    // Defending: nearest presses, others hold a line between ball and goal.
    const { player: closest, dist: closeD } = nearestTo(away, ball.x, ball.y);
    if (p === closest) {
      steerPlayer(p, ball.x, ball.y, AI_SPEED, dt);
    } else {
      const tx = p.homeX + (ball.x - p.homeX) * 0.18;
      const ty = p.homeY + (ball.y - p.homeY) * 0.3;
      steerPlayer(p, tx, ty, AI_SPEED * 0.85, dt);
    }
  }
}

export function updateHomeSupport(match, dt) {
  const { home, away, ball, controlled } = match;
  for (const p of home) {
    if (p === controlled) continue;
    if (p.kickCooldown > 0) continue;
    if (p.role === 'GK') {
      const gx = PITCH.x + 26;
      const gy = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.32;
      steerPlayer(p, gx, gy, GK_SPEED, dt);
      continue;
    }
    if (ball.owner === p) {
      // A home teammate who somehow has the ball dribbles upfield.
      const goal = goalTarget(match.homeTeam);
      steerPlayer(p, goal.x, goal.y, AI_SPEED * 0.9, dt);
      continue;
    }
    if (ball.owner && ball.owner.team === match.homeTeam) {
      const tx = p.homeX + match.homeTeam.attackDir * 80;
      const ty = p.homeY + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.22;
      steerPlayer(p, tx, ty, AI_SPEED * 0.75, dt);
      continue;
    }
    // Without the ball: hold shape, drifting toward the play.
    const tx = p.homeX + (ball.x - p.homeX) * 0.15;
    const ty = p.homeY + (ball.y - p.homeY) * 0.25;
    steerPlayer(p, tx, ty, AI_SPEED * 0.7, dt);
  }
}

// Try to take possession: a player touching a loose ball traps it.
export function tryTrapBall(player, ball) {
  if (ball.owner || ball.z > 40) return false;
  const d = Math.hypot(ball.x - player.x, ball.y - player.y);
  if (d < PLAYER_RADIUS + 10) {
    ball.owner = player;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.z = 0;
    player.hasBall = true;
    return true;
  }
  return false;
}

export { choosePassTarget };
