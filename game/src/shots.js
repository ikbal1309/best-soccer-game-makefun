// Staged scenes for screenshots: ?shot=kickoff|attack|goal|fulltime
// (with &seed=N) places the match in that exact state, paints it twice and
// sets window.__shotReady so the screenshot script knows it is done.
// These scenes only arrange a state; they never change how the game plays.
import { PITCH, TEAM_HOME, TEAM_AWAY } from './config.js';
import { resetMatch, PHASE_GOAL, PHASE_FULLTIME, PHASE_PLAY } from './match.js';
import { resetTeamToFormation } from './players.js';
import { resetBallToCentre } from './ball.js';

export function stageShot(name, match, crowd) {
  resetMatch(match);
  const cy = PITCH.y + PITCH.h / 2;
  if (name === 'kickoff') {
    match.phase = 'kickoff';
    match.phaseTimer = 99; // hold the kick-off banner for the shot
    match.clock = 0;
    match.ball.owner = match.home[3];
    match.home[3].hasBall = true;
    // Ball just ahead of the taker's feet so it reads in the shot.
    match.ball.x = PITCH.x + PITCH.w / 2 + 24;
    match.ball.y = PITCH.y + PITCH.h / 2;
    return { screen: 'play' };
  }
  if (name === 'attack') {
    match.phase = PHASE_PLAY;
    match.clock = 23.4; // 23:24 on the match clock
    // Red forward has just shot: the ball flies at the goal with a trail,
    // the keeper dives for it, the defender closes in behind.
    const fw = match.home[4];
    fw.x = PITCH.x + PITCH.w - 330;
    fw.y = cy - 60;
    fw.face = 0;
    fw.runPhase = 1.2;
    fw.vx = 200;
    const df = match.away[2];
    df.x = PITCH.x + PITCH.w - 260;
    df.y = cy - 30;
    df.face = Math.PI;
    df.runPhase = 2.6;
    df.vx = -220;
    const gk = match.away[0];
    gk.x = PITCH.x + PITCH.w - 40;
    gk.y = cy + 20;
    gk.dive = 0.5;
    gk.diveDir = -1;
    match.ball.owner = null;
    match.ball.x = PITCH.x + PITCH.w - 130;
    match.ball.y = cy - 38;
    match.ball.vx = 720;
    match.ball.vy = -60;
    match.ball.z = 26;
    match.ball.vz = 60;
    match.ball.spin = 2.1;
    match.ball.trail = [
      { x: PITCH.x + PITCH.w - 310, y: cy - 52 },
      { x: PITCH.x + PITCH.w - 270, y: cy - 50 },
      { x: PITCH.x + PITCH.w - 230, y: cy - 47 },
      { x: PITCH.x + PITCH.w - 190, y: cy - 44 },
      { x: PITCH.x + PITCH.w - 155, y: cy - 41 },
    ];
    match.ball.lastTouch = fw;
    match.controlled = fw;
    match.lastEvent = 'Garuda Merah build down the right wing.';
    return { screen: 'play' };
  }
  if (name === 'goal') {
    match.phase = PHASE_GOAL;
    match.phaseTimer = 99; // hold the GOAL banner for the shot
    match.clock = 41.2;
    match.scoreHome = 1;
    match.scoreAway = 0;
    match.goalScorer = TEAM_HOME;
    match.lastEvent = 'GOAL! Garuda Merah score!';
    // Ball deep in the net, scorer sliding in behind it, crowd roaring.
    match.ball.owner = null;
    match.ball.x = PITCH.x + PITCH.w + 12;
    match.ball.y = cy + 10;
    match.ball.vx = 0;
    match.ball.vy = 0;
    const scorer = match.home[4];
    scorer.x = PITCH.x + PITCH.w - 120;
    scorer.y = cy + 60;
    scorer.face = 0;
    match.celebrant = scorer;
    match.controlled = scorer;
    const gk = match.away[0];
    gk.x = PITCH.x + PITCH.w - 60;
    gk.y = cy - 70;
    gk.dive = 0.4;
    gk.diveDir = 1;
    crowd.excitement = 1;
    return { screen: 'play', confetti: true };
  }
  if (name === 'fulltime') {
    match.phase = PHASE_FULLTIME;
    match.clock = 90;
    match.scoreHome = 2;
    match.scoreAway = 1;
    match.lastEvent = 'Full time — Garuda Merah win it!';
    return { screen: 'play' };
  }
  return { screen: 'title' };
}

export { TEAM_HOME, TEAM_AWAY, resetTeamToFormation, resetBallToCentre };
