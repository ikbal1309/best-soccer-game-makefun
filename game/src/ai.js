// Opponent AI (Biru Samudra) and support movement for the home team.
// The nearest away player presses the ball carrier, the next two cut off
// passing lanes, the goalkeeper guards the line, and the ball carrier
// dribbles, passes to a freer teammate or shoots when close.
import { PITCH, GOAL_HALF, AI_SPEED, GK_SPEED, PASS_SPEED, SHOT_SPEED, PLAYER_RADIUS } from './config.js';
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
      // Goalkeeper shuffles along the line, tracking the ball. He guards
      // the goal his team defends: the end opposite its attack direction.
      const gx = match.awayTeam.attackDir > 0 ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
      const gy = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.32;
      steerPlayer(p, gx, gy, GK_SPEED, dt);
      continue;
    }
    if (ball.owner === p) {
      // Ball carrier: dribble toward goal, pass if pressed, shoot if close.
      const dGoal = distToGoal(p, match.awayTeam);
      const { dist: pressD } = nearestTo(home, p.x, p.y);
      if (dGoal < 260) {
        // Place the shot in a corner, away from the keeper's reach.
        const corner = Math.random() < 0.5 ? -1 : 1;
        const aimY = goal.y + corner * (GOAL_HALF - 14);
        kickBall(ball, p.x, p.y, goal.x, aimY, SHOT_SPEED, 190);
        p.hasBall = false;
        p.kickCooldown = 0.7;
        const keeper = match.home[0];
        keeper.dive = 0.55;
        keeper.diveDir = Math.sign(aimY - keeper.y) || 1;
        sounds.playKick(1);
      } else if (pressD < 55) {
        const target = choosePassTarget(p, away, home);
        if (target) {
          kickBall(ball, p.x, p.y, target.x, target.y, PASS_SPEED, 0);
          p.hasBall = false;
          p.kickCooldown = 0.5;
          sounds.playKick(0.5);
        } else if (p.dodgeT <= 0 && Math.random() < dt * 1.6) {
          // Sidestep past the presser instead of running into him.
          const presser = nearestTo(home, p.x, p.y).player;
          const px = presser ? presser.x - p.x : 0;
          const py = presser ? presser.y - p.y : 1;
          const len = Math.hypot(px, py) || 1;
          const side = Math.random() < 0.5 ? -1 : 1;
          p.dodgeX = (-py / len) * side;
          p.dodgeY = (px / len) * side;
          p.dodgeT = 0.38;
          steerPlayer(p, p.x + p.dodgeX * 60, p.y + p.dodgeY * 60, AI_SPEED * 1.15, dt);
        } else if (p.dodgeT > 0) {
          steerPlayer(p, p.x + p.dodgeX * 60, p.y + p.dodgeY * 60, AI_SPEED * 1.15, dt);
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
    // In their own third a second man joins the press, so the ball carrier
    // cannot just wait the first presser out.
    const { player: closest, dist: closeD } = nearestTo(away, ball.x, ball.y);
    const inOwnThird = ball.x > PITCH.x + PITCH.w * 0.68;
    const sorted = [...away].filter((q) => q.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
    const second = sorted[1];
    if (p === closest || (inOwnThird && p === second)) {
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
// A shot in flight is nobody's to trap but the keeper's: outfield players
// cannot kill a shot dead, so a shot is never eaten by a teammate standing
// in its path, and a defender cannot pocket one either.
export function tryTrapBall(player, ball) {
  if (ball.owner || ball.z > 40) return false;
  if (ball.shot && player.role !== 'GK') return false;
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
