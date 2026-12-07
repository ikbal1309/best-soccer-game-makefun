// Match state: clock, score, phases (kickoff, play, goal, half-time,
// full-time), kickoff resets, throw-ins and goal kicks, and the pass /
// shoot actions of the player-controlled home footballer.
import { PITCH, GOAL_HALF, HALF_SECONDS, MATCH_SECONDS, GOAL_CELEBRATION_SECONDS, HALFTIME_SECONDS, KICKOFF_PAUSE_SECONDS, PASS_SPEED, SHOT_SPEED, DRIBBLE_OFFSET, TEAM_HOME, TEAM_AWAY } from './config.js';
import { createTeam, resetTeamToFormation } from './players.js';
import { createBall, resetBallToCentre, kickBall, updateBall, crossedGoalLine, isOutOfPlay } from './ball.js';
import { choosePassTarget } from './ai.js';

export const PHASE_KICKOFF = 'kickoff';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_HALFTIME = 'halftime';
export const PHASE_FULLTIME = 'fulltime';

export function createMatch(random) {
  const match = {
    random,
    homeTeam: TEAM_HOME,
    awayTeam: TEAM_AWAY,
    home: createTeam(TEAM_HOME, false),
    away: createTeam(TEAM_AWAY, true),
    ball: createBall(),
    scoreHome: 0,
    scoreAway: 0,
    clock: 0, // real seconds elapsed; one second = one match minute
    phase: PHASE_KICKOFF,
    phaseTimer: KICKOFF_PAUSE_SECONDS,
    controlled: null,
    goalScorer: null,
    celebrant: null, // scorer whose arms go up while the crowd roars
    lastEvent: 'Kick-off! Garuda Merah start the match.',
    half: 1,
    kickoffTeam: TEAM_HOME,
    outTimer: 0,
  };
  match.controlled = match.home[3];
  resetBallToCentre(match.ball);
  return match;
}

export function resetMatch(match) {
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.clock = 0;
  match.half = 1;
  match.kickoffTeam = TEAM_HOME;
  match.phase = PHASE_KICKOFF;
  match.phaseTimer = KICKOFF_PAUSE_SECONDS;
  match.goalScorer = null;
  match.celebrant = null;
  match.lastEvent = 'Kick-off! Garuda Merah start the match.';
  resetTeamToFormation(match.home);
  resetTeamToFormation(match.away);
  resetBallToCentre(match.ball);
  match.controlled = match.home[3];
}

function setupKickoff(match, team) {
  resetTeamToFormation(match.home);
  resetTeamToFormation(match.away);
  resetBallToCentre(match.ball);
  const taker = team === TEAM_HOME ? match.home[3] : match.away[3];
  match.ball.x = PITCH.x + PITCH.w / 2;
  match.ball.y = PITCH.y + PITCH.h / 2;
  match.ball.owner = taker;
  taker.hasBall = true;
  match.kickoffTeam = team;
  match.phase = PHASE_KICKOFF;
  match.phaseTimer = KICKOFF_PAUSE_SECONDS;
  if (team === TEAM_HOME) match.controlled = match.home[3];
}

// Match clock shown as MM:SS of match minutes (90 real seconds = 90:00).
export function clockText(match) {
  const totalSeconds = Math.floor(match.clock * 60);
  const mm = Math.floor(totalSeconds / 60);
  const ss = totalSeconds % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export function halfText(match) {
  if (match.phase === PHASE_FULLTIME) return 'FULL TIME';
  if (match.phase === PHASE_HALFTIME) return 'HALF TIME';
  return match.half === 1 ? '1ST HALF' : '2ND HALF';
}

function awardGoal(match, side, sounds) {
  if (side === 'right') {
    match.scoreHome += 1;
    match.goalScorer = TEAM_HOME;
  } else {
    match.scoreAway += 1;
    match.goalScorer = TEAM_AWAY;
  }
  match.lastEvent = `GOAL! ${match.goalScorer.name} score!`;
  match.celebrant = match.ball.lastTouch && match.ball.lastTouch.team ? match.ball.lastTouch : null;
  match.phase = PHASE_GOAL;
  match.phaseTimer = GOAL_CELEBRATION_SECONDS;
  sounds.playWhistle(1);
  sounds.playCheer(1);
}

// A dead ball: throw-in from the touchline or goal kick / corner reset.
function restartDeadBall(match) {
  const ball = match.ball;
  const cy = PITCH.y + PITCH.h / 2;
  const concedingHome = ball.lastTouch && ball.lastTouch.team === TEAM_HOME;
  if (ball.y <= PITCH.y + 4 || ball.y >= PITCH.y + PITCH.h - 4) {
    // Throw-in: the other team takes it from the touchline.
    const takers = concedingHome ? match.away : match.home;
    const taker = takers[3];
    ball.x = Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.w - 40, ball.x));
    ball.y = ball.y <= PITCH.y + 4 ? PITCH.y + 24 : PITCH.y + PITCH.h - 24;
    ball.vx = 0;
    ball.vy = 0;
    ball.owner = taker;
    taker.hasBall = true;
    taker.x = ball.x;
    taker.y = ball.y;
    match.lastEvent = 'Throw-in.';
  } else {
    // Over the goal line outside the mouth: goal kick when the attackers
    // touched it last, corner when the defenders did.
    const leftSide = ball.x <= PITCH.x + 4;
    const attackersTouchedLast = ball.lastTouch && (
      (leftSide && ball.lastTouch.team === TEAM_AWAY) ||
      (!leftSide && ball.lastTouch.team === TEAM_HOME)
    );
    if (attackersTouchedLast) {
      const defenders = leftSide ? match.home : match.away;
      const keeper = defenders[0];
      ball.x = leftSide ? PITCH.x + 90 : PITCH.x + PITCH.w - 90;
      ball.y = cy;
      ball.vx = 0;
      ball.vy = 0;
      ball.owner = keeper;
      keeper.hasBall = true;
      keeper.x = ball.x;
      keeper.y = ball.y;
      match.lastEvent = 'Goal kick.';
    } else {
      const takers = leftSide ? match.away : match.home;
      const taker = takers[4];
      ball.x = leftSide ? PITCH.x + 30 : PITCH.x + PITCH.w - 30;
      ball.y = ball.y < cy ? PITCH.y + 26 : PITCH.y + PITCH.h - 26;
      ball.vx = 0;
      ball.vy = 0;
      ball.owner = taker;
      taker.hasBall = true;
      taker.x = ball.x;
      taker.y = ball.y;
      match.lastEvent = 'Corner kick.';
    }
  }
  match.phaseTimer = 0.4;
}

export function updateMatch(match, dt, sounds) {
  const ball = match.ball;
  if (match.phase === PHASE_KICKOFF) {
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) {
      match.phase = PHASE_PLAY;
      sounds.playWhistle(1);
    }
    return;
  }
  if (match.phase === PHASE_GOAL) {
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) {
      setupKickoff(match, match.goalScorer === TEAM_HOME ? TEAM_AWAY : TEAM_HOME);
    }
    return;
  }
  if (match.phase === PHASE_HALFTIME) {
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) {
      match.half = 2;
      setupKickoff(match, TEAM_AWAY);
      match.lastEvent = 'Second half — Biru Samudra kick off.';
      sounds.playWhistle(1);
    }
    return;
  }
  if (match.phase !== PHASE_PLAY) return;

  match.clock += dt;
  if (match.clock >= MATCH_SECONDS) {
    match.clock = MATCH_SECONDS;
    match.phase = PHASE_FULLTIME;
    match.lastEvent = match.scoreHome === match.scoreAway
      ? 'Full time — honours even!'
      : `${match.scoreHome > match.scoreAway ? TEAM_HOME.name : TEAM_AWAY.name} win it!`;
    sounds.playWhistle(3);
    sounds.playCheer(0.8);
    return;
  }
  if (match.half === 1 && match.clock >= HALF_SECONDS) {
    match.phase = PHASE_HALFTIME;
    match.phaseTimer = HALFTIME_SECONDS;
    match.lastEvent = 'Half time.';
    sounds.playWhistle(2);
    return;
  }

  // Dribbling: the ball rides just ahead of its owner's run.
  if (ball.owner) {
    const o = ball.owner;
    const dx = o.vx;
    const dy = o.vy;
    const len = Math.hypot(dx, dy);
    if (len > 10) {
      ball.x = o.x + (dx / len) * DRIBBLE_OFFSET;
      ball.y = o.y + (dy / len) * DRIBBLE_OFFSET;
    } else {
      ball.x = o.x + o.team.attackDir * DRIBBLE_OFFSET;
      ball.y = o.y;
    }
    ball.z = 0;
  }

  // A goalkeeper's save: a fast loose ball heading for his goal, close
  // enough to reach, is parried back into play instead of going in.
  // The save is decided ONCE per shot, from where the ball will cross the
  // line against where the keeper stands: a placed corner shot beats him,
  // a straight one does not. He dives at it either way, so a goal still
  // looks earned and a save reads as a save, not a glitch.
  if (!ball.owner && ball.z < 60) {
    const cy = PITCH.y + PITCH.h / 2;
    const speed = Math.hypot(ball.vx, ball.vy);
    const attacksRight = ball.vx > 0;
    const nearGoal = attacksRight
      ? ball.x > PITCH.x + PITCH.w - 90
      : ball.x < PITCH.x + 90;
    if (speed > 300 && nearGoal && Math.abs(ball.y - cy) < GOAL_HALF + 40) {
      const keeper = attacksRight ? match.away[0] : match.home[0];
      if (!ball.saveDecided) {
        ball.saveDecided = true;
        const goalX = attacksRight ? PITCH.x + PITCH.w : PITCH.x;
        const t = Math.max(0, (goalX - ball.x) / ball.vx);
        const projY = ball.y + ball.vy * t;
        const reach = Math.abs(projY - keeper.y);
        ball.willSave = reach < 44 && Math.random() < 1 - reach / 55;
        if (ball.willSave) {
          keeper.dive = 0.55;
          keeper.diveDir = Math.sign(projY - keeper.y) || 1;
        }
      }
      if (ball.willSave) {
        const d = Math.hypot(keeper.x - ball.x, keeper.y - ball.y);
        if (d < 44) {
          keeper.dive = 0.55;
          keeper.diveDir = Math.sign(ball.y - keeper.y) || 1;
          ball.vx = -ball.vx * 0.45;
          ball.vy = (Math.random() - 0.5) * 320;
          ball.vz = 190;
          ball.lastTouch = keeper;
          ball.willSave = false;
          match.lastEvent = `Great save by the ${keeper.team.name} keeper!`;
          sounds.playKick(0.6);
        }
      }
    }
  }

  const goalSide = crossedGoalLine(ball);
  if (goalSide) {
    awardGoal(match, goalSide, sounds);
    return;
  }
  if (!ball.owner && isOutOfPlay(ball)) {
    match.outTimer += dt;
    if (match.outTimer > 0.5) {
      match.outTimer = 0;
      restartDeadBall(match);
    }
  } else {
    match.outTimer = 0;
  }
}

// Player actions on the controlled home footballer.
export function playerPass(match, sounds) {
  const p = match.controlled;
  const ball = match.ball;
  if (!p || ball.owner !== p || p.kickCooldown > 0) return false;
  const target = choosePassTarget(p, match.home, match.away);
  if (!target) return false;
  kickBall(ball, p.x, p.y, target.x, target.y, PASS_SPEED, 0);
  ball.lastTouch = p;
  p.hasBall = false;
  p.kickCooldown = 0.45;
  match.controlled = target;
  sounds.playKick(0.5);
  return true;
}

export function playerShoot(match, targetX, targetY, sounds) {
  const p = match.controlled;
  const ball = match.ball;
  if (!p || ball.owner !== p || p.kickCooldown > 0) return false;
  const goalX = PITCH.x + PITCH.w;
  const goalY = PITCH.y + PITCH.h / 2;
  // Aim at the click, but bias toward the goal mouth when the click is
  // roughly goal-ward so shots stay dangerous.
  let tx = targetX;
  let ty = targetY;
  if (targetX > PITCH.x + PITCH.w * 0.6) {
    tx = goalX;
    ty = Math.max(goalY - GOAL_HALF + 8, Math.min(goalY + GOAL_HALF - 8, targetY));
  }
  const dist = Math.hypot(tx - p.x, ty - p.y);
  const power = Math.min(1, dist / 500);
  kickBall(ball, p.x, p.y, tx, ty, SHOT_SPEED * (0.55 + 0.45 * power), 150 + 120 * power);
  // The keeper reads the shot and dives at it: even a goal looks earned.
  const keeper = match.away[0];
  keeper.dive = 0.55;
  keeper.diveDir = Math.sign(ty - keeper.y) || 1;
  ball.lastTouch = p;
  p.hasBall = false;
  p.kickCooldown = 0.8;
  sounds.playKick(1);
  return true;
}

// Switch control to the home player nearest the ball (after a pass or a
// turnover), keeping the goalkeeper out of it.
export function autoSwitchControl(match) {
  if (match.ball.owner && match.ball.owner.team === TEAM_HOME && match.ball.owner.role !== 'GK') {
    match.controlled = match.ball.owner;
    return;
  }
  let best = null;
  let bestD = Infinity;
  for (const p of match.home) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) match.controlled = best;
}

export { updateBall };
