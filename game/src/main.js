// Boot and the one loop: input is read every frame, the match advances in
// fixed 1/60 s steps, and the renderer paints what is there. Screens:
// title, play, paused. ?shot=kickoff|attack|goal|fulltime stages a scene
// for a screenshot instead of running the loop.
import { CANVAS_W, CANVAS_H } from './config.js';
import { createRandom } from './random.js';
import { createSoundBank } from './audio.js';
import { createInput, ACTION_PASS, ACTION_RESTART, ACTION_PAUSE, ACTION_MUTE, ACTION_CONFIRM } from './input.js';
import { createMatch, resetMatch, updateMatch, playerPass, playerShoot, autoSwitchControl, PHASE_PLAY, PHASE_FULLTIME } from './match.js';
import { movePlayer, separatePlayers, tickCooldowns } from './players.js';
import { updateBall } from './ball.js';
import { updateAwayAI, updateHomeSupport, tryTrapBall } from './ai.js';
import { createCrowd, updateCrowd, exciteCrowd } from './crowd.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const random = createRandom(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const sounds = createSoundBank();
const match = createMatch(random);
const crowd = createCrowd(random);
const renderer = createRenderer(canvas);
const confetti = [];
let screen = 'title';
// Exposed for automated smoke tests only; the game never reads it.
window.__match = match;

function burstConfetti() {
  const colors = ['#ffd43b', '#e5322d', '#1f6fe5', '#37b24d', '#ffffff'];
  for (let i = 0; i < 160; i++) {
    confetti.push({
      x: CANVAS_W / 2 + (Math.random() - 0.5) * 700,
      y: 120 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 60,
      vy: 40 + Math.random() * 90,
      color: colors[i % colors.length],
      life: 2.5 + Math.random(),
    });
  }
}

function updateConfetti(dt) {
  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) confetti.splice(i, 1);
  }
}

function setStatus(text) {
  status.textContent = text;
}

function runShot(name) {
  const scene = stageShot(name, match, crowd);
  if (scene.confetti) burstConfetti();
  let painted = 0;
  function paint() {
    updateConfetti(1 / 60);
    renderer.draw(match, crowd, scene.screen, confetti);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();
  let prevPhase = match.phase;
  let prevScoreHome = match.scoreHome;
  let prevScoreAway = match.scoreAway;

  function step(dt) {
    // Pause / mute / restart keys.
    if (input.wasPressed(ACTION_MUTE)) {
      const muted = sounds.toggleMute();
      match.lastEvent = muted ? 'Sound muted.' : 'Sound on.';
    }
    if (screen === 'play' && input.wasPressed(ACTION_PAUSE)) {
      screen = 'paused';
      setStatus('Paused.');
      return;
    }
    if (screen === 'paused') {
      if (input.wasPressed(ACTION_PAUSE) || input.wasPressed(ACTION_CONFIRM)) screen = 'play';
      return;
    }
    if (screen === 'title') {
      if (input.wasPressed(ACTION_CONFIRM)) {
        screen = 'play';
        sounds.unlock();
        sounds.playClick();
        setStatus('Kick-off! Garuda Merah versus Biru Samudra.');
      }
      return;
    }
    // screen === 'play'
    if (match.phase === PHASE_FULLTIME) {
      if (input.wasPressed(ACTION_RESTART)) {
        resetMatch(match);
        sounds.playWhistle(1);
        setStatus('Kick-off! Garuda Merah versus Biru Samudra.');
      }
      updateCrowd(crowd, dt);
      updateConfetti(dt);
      return;
    }
    if (match.phase !== PHASE_PLAY) {
      // Kick-off pause, goal celebration or half time: timers still run,
      // the ball still rolls, the crowd still reacts.
      updateBall(match.ball, dt);
      updateMatch(match, dt, sounds);
      updateCrowd(crowd, dt);
      updateConfetti(dt);
      if (match.phase === 'goal' && prevPhase !== 'goal') {
        exciteCrowd(crowd, 0.75);
        burstConfetti();
      }
      prevPhase = match.phase;
      prevScoreHome = match.scoreHome;
      prevScoreAway = match.scoreAway;
      return;
    }

    const controlled = match.controlled;
    const move = input.moveVector();
    const sprinting = input.isDown('sprint');
    movePlayer(controlled, move.x, move.y, dt, sprinting);

    const shootAt = input.shootRequested();
    if (shootAt) playerShoot(match, shootAt.x, shootAt.y, sounds);
    if (input.wasPressed(ACTION_PASS)) playerPass(match, sounds);

    updateAwayAI(match, dt, sounds);
    updateHomeSupport(match, dt);
    updateBall(match.ball, dt);
    updateMatch(match, dt, sounds);

    // Trapping: any player touching a loose ball takes it.
    if (!match.ball.owner && match.ball.z < 40) {
      for (const p of [...match.home, ...match.away]) {
        if (tryTrapBall(p, match.ball)) {
          match.ball.lastTouch = p;
          if (p.team === match.homeTeam) autoSwitchControl(match);
          break;
        }
      }
    }
    // A steal: the ball carrier loses it when an opponent gets too close.
    if (match.ball.owner) {
      const owner = match.ball.owner;
      const opponents = owner.team === match.homeTeam ? match.away : match.home;
      for (const o of opponents) {
        const d = Math.hypot(o.x - match.ball.x, o.y - match.ball.y);
        if (d < 16 && Math.random() < dt * 1.4) {
          owner.hasBall = false;
          match.ball.owner = o;
          o.hasBall = true;
          match.ball.lastTouch = o;
          if (o.team === match.homeTeam) autoSwitchControl(match);
          break;
        }
      }
    }
    tickCooldowns([...match.home, ...match.away], dt);
    separatePlayers([...match.home, ...match.away]);
    updateCrowd(crowd, dt);
    updateConfetti(dt);

    // Goal celebration: crowd roars and confetti falls.
    if (match.phase === 'goal' && prevPhase !== 'goal') {
      exciteCrowd(crowd, 0.75);
      burstConfetti();
    }
    if ((match.scoreHome !== prevScoreHome || match.scoreAway !== prevScoreAway) && match.phase === 'goal') {
      setStatus(`Goal! ${match.scoreHome} - ${match.scoreAway}.`);
    }
    prevPhase = match.phase;
    prevScoreHome = match.scoreHome;
    prevScoreAway = match.scoreAway;
  }

  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += elapsed;
    let guard = 0;
    while (accumulator >= STEP && guard < 8) {
      step(STEP);
      accumulator -= STEP;
      guard += 1;
    }
    if (guard === 8) accumulator = 0;
    renderer.draw(match, crowd, screen, confetti);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
