// The ball: position, velocity, height (for lofted shots), friction,
// bounces off the pitch walls, and goal-mouth detection.
import { PITCH, GOAL_HALF, GOAL_DEPTH, BALL_RADIUS, BALL_FRICTION, BALL_MAX_SPEED } from './config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    z: 0, // height above the ground; lofted shots rise and fall
    vz: 0,
    vx: 0,
    vy: 0,
    owner: null, // player currently dribbling it, or null when loose
    lastTouch: null,
    shot: false, // a shot (lofted kick) nobody but a keeper can trap outright
    saveDecided: false, // this shot's save has been decided once already
    willSave: false, // the keeper decided he gets to this shot
    spin: 0, // rotation of the patches, so a fast ball reads as spinning
    trail: [], // recent ground positions, drawn as a fading motion trail
  };
}

export function resetBallToCentre(ball) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.z = 0;
  ball.vz = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.owner = null;
  ball.lastTouch = null;
  ball.shot = false;
  ball.saveDecided = false;
  ball.willSave = false;
  ball.spin = 0;
  ball.trail.length = 0;
}

export function kickBall(ball, fromX, fromY, targetX, targetY, speed, lift) {
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const dist = Math.hypot(dx, dy) || 1;
  const v = Math.min(speed, BALL_MAX_SPEED);
  ball.vx = (dx / dist) * v;
  ball.vy = (dy / dist) * v;
  ball.vz = lift || 0;
  ball.owner = null;
  ball.shot = (lift || 0) > 0;
  ball.saveDecided = false;
  ball.willSave = false;
}

export function updateBall(ball, dt) {
  if (ball.owner) return; // glued to the dribbler's feet
  const decay = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const speed = Math.hypot(ball.vx, ball.vy);
  ball.spin += (speed / 60) * dt;
  if (speed < 200) ball.shot = false; // a spent shot is a loose ball again
  // A fast ball leaves a short trail so its speed reads in a still frame.
  if (speed > 260) {
    ball.trail.push({ x: ball.x, y: ball.y - ball.z * 0.55 });
    if (ball.trail.length > 7) ball.trail.shift();
  } else if (ball.trail.length > 0) {
    ball.trail.shift();
  }
  // Height: gravity pulls a lofted ball back down.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 520 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
      ball.vx *= 0.7; // bounce scrubs speed
      ball.vy *= 0.7;
    }
  }
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // No wall bounces: a ball that leaves the pitch is a throw-in, goal kick
  // or corner, handled by the match. Only stop it drifting far away while
  // the match waits to restart it.
  keepBallNearPitch(ball);
}

function keepBallNearPitch(ball) {
  const MARGIN = 70;
  if (ball.x < PITCH.x - MARGIN) {
    ball.x = PITCH.x - MARGIN;
    ball.vx = Math.abs(ball.vx) * 0.3;
  }
  if (ball.x > PITCH.x + PITCH.w + MARGIN) {
    ball.x = PITCH.x + PITCH.w + MARGIN;
    ball.vx = -Math.abs(ball.vx) * 0.3;
  }
  if (ball.y < PITCH.y - MARGIN) {
    ball.y = PITCH.y - MARGIN;
    ball.vy = Math.abs(ball.vy) * 0.3;
  }
  if (ball.y > PITCH.y + PITCH.h + MARGIN) {
    ball.y = PITCH.y + PITCH.h + MARGIN;
    ball.vy = -Math.abs(ball.vy) * 0.3;
  }
}

// Which goal, if any, the ball has crossed: 'left' | 'right' | null.
export function crossedGoalLine(ball) {
  const cy = PITCH.y + PITCH.h / 2;
  if (Math.abs(ball.y - cy) >= GOAL_HALF) return null;
  if (ball.x <= PITCH.x - 4) return 'left';
  if (ball.x >= PITCH.x + PITCH.w + 4) return 'right';
  return null;
}

// True when the ball has left the pitch through a touchline or goal line.
export function isOutOfPlay(ball) {
  return (
    ball.y <= PITCH.y + 2 ||
    ball.y >= PITCH.y + PITCH.h - 2 ||
    ball.x <= PITCH.x + 2 ||
    ball.x >= PITCH.x + PITCH.w - 2
  );
}
