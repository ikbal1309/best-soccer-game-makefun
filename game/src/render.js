// Canvas rendering: night stadium under floodlights, striped pitch with
// full markings, goals with nets, the crowd, players, the ball (with a
// shadow that shrinks as a shot rises), the scoreboard, banners and the
// title / half-time / full-time screens. Everything is drawn in code.
import { CANVAS_W, CANVAS_H, PITCH, GOAL_HALF, GOAL_DEPTH, PLAYER_RADIUS, BALL_RADIUS, TEAM_HOME, TEAM_AWAY } from './config.js';
import { clockText, halfText, PHASE_GOAL, PHASE_HALFTIME, PHASE_FULLTIME, PHASE_KICKOFF } from './match.js';
import { fanJump } from './crowd.js';

const SCOREBOARD = { x: CANVAS_W / 2 - 330, y: 10, w: 660, h: 64 };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;

  function drawStadium(crowd) {
    // Night sky and floodlight glow.
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    sky.addColorStop(0, '#0a1230');
    sky.addColorStop(0.55, '#101b45');
    sky.addColorStop(1, '#0a1230');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    for (const [lx, ly] of [[70, 60], [CANVAS_W - 70, 60], [70, CANVAS_H - 60], [CANVAS_W - 70, CANVAS_H - 60]]) {
      const glow = ctx.createRadialGradient(lx, ly, 10, lx, ly, 260);
      glow.addColorStop(0, 'rgba(255, 244, 200, 0.28)');
      glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 260, ly - 260, 520, 520);
      ctx.fillStyle = '#fff6cf';
      ctx.fillRect(lx - 16, ly - 4, 32, 8);
      ctx.fillRect(lx - 4, ly - 16, 8, 32);
    }
    // Stands: dark tiers with a lighter front edge.
    ctx.fillStyle = '#1b2340';
    roundRect(18, 74, CANVAS_W - 36, PITCH.y - 92, 14);
    ctx.fill();
    roundRect(18, PITCH.y + PITCH.h + 10, CANVAS_W - 36, CANVAS_H - PITCH.y - PITCH.h - 26, 14);
    ctx.fill();
    roundRect(18, PITCH.y - 8, PITCH.x - 34, PITCH.h + 16, 14);
    ctx.fill();
    roundRect(PITCH.x + PITCH.w + 16, PITCH.y - 8, CANVAS_W - PITCH.x - PITCH.w - 34, PITCH.h + 16, 14);
    ctx.fill();
    // The crowd, jumping with excitement.
    for (const fan of crowd.fans) {
      const jump = fanJump(crowd, fan);
      ctx.fillStyle = fan.color;
      ctx.beginPath();
      ctx.arc(fan.x, fan.y - jump, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Advertising boards around the pitch.
    drawBoards();
  }

  function drawBoards() {
    const ads = [
      { text: 'GARUDA COLA', color: '#e5322d' },
      { text: 'SAMUDRA BANK', color: '#1f6fe5' },
      { text: 'STADION NUSANTARA', color: '#f2c230' },
      { text: 'KOPI PAGI', color: '#37b24d' },
    ];
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const w = PITCH.w / 4;
      const x = PITCH.x + i * w;
      ctx.fillStyle = ads[i].color;
      ctx.fillRect(x + 2, PITCH.y - 12, w - 4, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(ads[i].text, x + w / 2, PITCH.y - 7);
      ctx.fillStyle = ads[i].color;
      ctx.fillRect(x + 2, PITCH.y + PITCH.h + 2, w - 4, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(ads[i].text, x + w / 2, PITCH.y + PITCH.h + 7);
    }
  }

  function drawPitch() {
    // Mowing stripes.
    const stripes = 10;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
      ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
    }
    // Subtle floodlight wash across the grass.
    const wash = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H / 2, 80, CANVAS_W / 2, CANVAS_H / 2, 700);
    wash.addColorStop(0, 'rgba(255,255,220,0.10)');
    wash.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = wash;
    ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
    ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, six-yard boxes and arcs, both ends.
    for (const dir of [1, -1]) {
      const edgeX = dir === 1 ? PITCH.x : PITCH.x + PITCH.w;
      const bx = (w) => (dir === 1 ? PITCH.x + w : PITCH.x + PITCH.w - w);
      ctx.strokeRect(Math.min(bx(150), bx(0)), PITCH.y + 110, 150, PITCH.h - 220);
      ctx.strokeRect(Math.min(bx(58), bx(0)), PITCH.y + PITCH.h / 2 - 105, 58, 210);
      ctx.beginPath();
      ctx.arc(bx(150), PITCH.y + PITCH.h / 2, 62, dir === 1 ? -Math.PI / 3 : Math.PI * 2 / 3, dir === 1 ? Math.PI / 3 : Math.PI * 4 / 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(edgeX, PITCH.y + PITCH.h / 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Corner arcs.
    for (const [cx, cy, a0] of [
      [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
      [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 12, a0, a0 + Math.PI / 2);
      ctx.stroke();
    }
    drawGoal('left');
    drawGoal('right');
  }

  function drawGoal(side) {
    const cy = PITCH.y + PITCH.h / 2;
    const x0 = side === 'left' ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
    const x1 = side === 'left' ? PITCH.x : PITCH.x + PITCH.w + GOAL_DEPTH;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(Math.min(x0, x1), cy - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let gx = Math.min(x0, x1); gx <= Math.max(x0, x1); gx += 7) {
      ctx.beginPath();
      ctx.moveTo(gx, cy - GOAL_HALF);
      ctx.lineTo(gx, cy + GOAL_HALF);
      ctx.stroke();
    }
    for (let gy = cy - GOAL_HALF; gy <= cy + GOAL_HALF; gy += 7) {
      ctx.beginPath();
      ctx.moveTo(Math.min(x0, x1), gy);
      ctx.lineTo(Math.max(x0, x1), gy);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side === 'left' ? PITCH.x : PITCH.x + PITCH.w, cy - GOAL_HALF);
    ctx.lineTo(side === 'left' ? PITCH.x : PITCH.x + PITCH.w, cy + GOAL_HALF);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0, cy - GOAL_HALF);
    ctx.lineTo(x1, cy - GOAL_HALF);
    ctx.moveTo(x0, cy + GOAL_HALF);
    ctx.lineTo(x1, cy + GOAL_HALF);
    ctx.stroke();
  }

  function drawPlayer(p, isControlled) {
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Kit: a circle body with trim ring and shirt number.
    ctx.fillStyle = p.team.kitDark;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.team.kit;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 0.5);
    // Stamina ring under the controlled player, plus a marker.
    if (isControlled) {
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_RADIUS + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (p.stamina / 100));
      ctx.stroke();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - PLAYER_RADIUS - 16);
      ctx.lineTo(p.x - 7, p.y - PLAYER_RADIUS - 26);
      ctx.lineTo(p.x + 7, p.y - PLAYER_RADIUS - 26);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawBall(ball) {
    const scale = 1 + ball.z / 260;
    const shadowR = BALL_RADIUS * (1 - Math.min(0.5, ball.z / 500));
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(ball.x + 3, ball.y + BALL_RADIUS - 1, shadowR, shadowR * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    const by = ball.y - ball.z * 0.55;
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.arc(ball.x, by, BALL_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#343a40';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Pentagon patches so the ball reads at speed.
    ctx.fillStyle = '#212529';
    ctx.beginPath();
    ctx.arc(ball.x - 2.5, by - 2, 2.2, 0, Math.PI * 2);
    ctx.arc(ball.x + 3, by + 2.5, 2.2, 0, Math.PI * 2);
    ctx.arc(ball.x + 2, by - 3.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScoreboard(match) {
    const s = SCOREBOARD;
    ctx.fillStyle = 'rgba(8, 12, 28, 0.92)';
    roundRect(s.x, s.y, s.w, s.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 2;
    roundRect(s.x, s.y, s.w, s.h, 10);
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = TEAM_HOME.kit;
    ctx.fillText(TEAM_HOME.name.toUpperCase(), s.x + 218, s.y + 34);
    ctx.textAlign = 'left';
    ctx.fillStyle = TEAM_AWAY.kit;
    ctx.fillText(TEAM_AWAY.name.toUpperCase(), s.x + s.w - 218, s.y + 34);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText(`${match.scoreHome} - ${match.scoreAway}`, s.x + s.w / 2, s.y + 34);
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillStyle = '#ffd43b';
    ctx.fillText(clockText(match), s.x + s.w / 2, s.y + 57);
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillStyle = '#adb5bd';
    ctx.fillText(halfText(match), s.x + s.w / 2, s.y + 12);
  }

  function drawBanner(text, subtext) {
    ctx.fillStyle = 'rgba(8, 12, 28, 0.78)';
    ctx.fillRect(0, CANVAS_H / 2 - 78, CANVAS_W, 116);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 64px Arial, sans-serif';
    ctx.fillText(text, CANVAS_W / 2, CANVAS_H / 2 - 26);
    if (subtext) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px Arial, sans-serif';
      ctx.fillText(subtext, CANVAS_W / 2, CANVAS_H / 2 + 28);
    }
  }

  function drawHintBar(match) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const hints = 'WASD / Arrows — move    •    SPACE — pass to a teammate    •    CLICK — shoot toward the mouse    •    SHIFT — sprint (stamina)    •    P — pause    •    M — mute';
    ctx.fillText(hints, CANVAS_W / 2, CANVAS_H - 22);
    if (match.lastEvent) {
      ctx.fillStyle = '#ffd43b';
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(match.lastEvent, 24, 92);
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function draw(match, crowd, screen, confetti) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    drawStadium(crowd);
    drawPitch();
    const all = [...match.home, ...match.away].sort((a, b) => a.y - b.y);
    for (const p of all) drawPlayer(p, p === match.controlled && screen === 'play');
    drawBall(match.ball);
    drawConfetti(confetti);
    drawScoreboard(match);
    drawHintBar(match);
    if (match.phase === PHASE_GOAL) {
      drawBanner('GOAL!', `${match.goalScorer.name} — ${match.scoreHome} : ${match.scoreAway}`);
    } else if (match.phase === PHASE_KICKOFF) {
      drawBanner('KICK-OFF', match.half === 1 ? 'Garuda Merah vs Biru Samudra' : 'Second half');
    } else if (match.phase === PHASE_HALFTIME) {
      drawBanner('HALF TIME', `${TEAM_HOME.short} ${match.scoreHome} — ${match.scoreAway} ${TEAM_AWAY.short}`);
    } else if (match.phase === PHASE_FULLTIME) {
      const winner = match.scoreHome === match.scoreAway
        ? 'Honours even'
        : `${match.scoreHome > match.scoreAway ? TEAM_HOME.name : TEAM_AWAY.name} win the match!`;
      drawBanner('FULL TIME', `${TEAM_HOME.short} ${match.scoreHome} — ${match.scoreAway} ${TEAM_AWAY.short}   •   ${winner}`);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press R to play again', CANVAS_W / 2, CANVAS_H / 2 + 66);
    }
    if (screen === 'title') {
      ctx.fillStyle = 'rgba(8, 12, 28, 0.82)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd43b';
      ctx.font = 'bold 72px Arial, sans-serif';
      ctx.fillText('STADION NUSANTARA', CANVAS_W / 2, 240);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px Arial, sans-serif';
      ctx.fillText('Garuda Merah  vs  Biru Samudra', CANVAS_W / 2, 310);
      ctx.font = '20px Arial, sans-serif';
      ctx.fillStyle = '#ced4da';
      ctx.fillText('A complete 90-minute match: pass, sprint, shoot — first to the final whistle wins.', CANVAS_W / 2, 356);
      ctx.fillStyle = '#ffd43b';
      ctx.font = 'bold 26px Arial, sans-serif';
      ctx.fillText('Press ENTER to kick off', CANVAS_W / 2, 440);
      ctx.fillStyle = '#adb5bd';
      ctx.font = '18px Arial, sans-serif';
      ctx.fillText('WASD / Arrows move  •  SPACE pass  •  CLICK shoot  •  SHIFT sprint  •  P pause  •  M mute', CANVAS_W / 2, 490);
    } else if (screen === 'paused') {
      ctx.fillStyle = 'rgba(8, 12, 28, 0.6)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      drawBanner('PAUSED', 'Press P to resume');
    }
  }

  function drawConfetti(particles) {
    if (!particles) return;
    for (const pt of particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, 5, 8);
    }
  }

  return { draw };
}
