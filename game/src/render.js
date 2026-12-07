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
    // Tifosi banners across the middle of the long stands.
    drawStandBanner(430, 96, 420, 26, '#c81e1e', '★ GARUDA MERAH ★');
    drawStandBanner(430, CANVAS_H - 92, 420, 26, '#1450b8', '★ BIRU SAMUDRA ★');
    // The crowd, jumping with excitement: shirt, head, and a few flags.
    for (const fan of crowd.fans) {
      const jump = fanJump(crowd, fan);
      const fy = fan.y - jump;
      ctx.fillStyle = fan.color;
      ctx.beginPath();
      ctx.arc(fan.x, fy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fan.skin;
      ctx.beginPath();
      ctx.arc(fan.x, fy - 4.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
      if (fan.flag) {
        const wave = Math.sin(crowd.time * 3 + fan.phase) * 3;
        ctx.strokeStyle = '#d9d9d9';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(fan.x, fy - 2);
        ctx.lineTo(fan.x, fy - 13);
        ctx.stroke();
        ctx.fillStyle = fan.flag;
        ctx.beginPath();
        ctx.moveTo(fan.x, fy - 13);
        ctx.lineTo(fan.x + 9 + wave, fy - 10);
        ctx.lineTo(fan.x, fy - 7);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Advertising boards around the pitch.
    drawBoards();
  }

  function drawStandBanner(x, y, w, h, bg, text) {
    ctx.fillStyle = bg;
    roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    roundRect(x, y, w, h, 6);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + 1);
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
    // Corner arcs, with a flag at each corner.
    for (const [cx, cy, a0, ix, iy] of [
      [PITCH.x, PITCH.y, 0, 1, 1], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2, -1, 1],
      [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI, -1, -1], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2, 1, -1],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 12, a0, a0 + Math.PI / 2);
      ctx.stroke();
      ctx.strokeStyle = '#f2c230';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + ix * 13, cy + iy * 13);
      ctx.stroke();
      ctx.fillStyle = '#f2c230';
      ctx.beginPath();
      ctx.moveTo(cx + ix * 13, cy + iy * 13);
      ctx.lineTo(cx + ix * 13, cy + iy * 13 - 8);
      ctx.lineTo(cx + ix * 22, cy + iy * 13 - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 3;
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

  function drawPlayer(p, isControlled, celebrating) {
    const fx = Math.cos(p.face);
    const fy = Math.sin(p.face);
    const px = -fy;
    const py = fx;
    const speed = Math.hypot(p.vx, p.vy);
    const running = speed > 30;
    const stride = running ? Math.sin(p.runPhase) * 5 : 0;
    const bob = running ? Math.abs(Math.sin(p.runPhase)) * 1.5 : 0;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (p.role === 'GK' && p.dive > 0) {
      // Diving save: body stretched along the dive, arms reaching for the ball.
      const d = p.diveDir;
      ctx.fillStyle = p.kit;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + d * 9, 10, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.kitDark;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = '#e8b98a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x - 6, p.y + d * 12);
      ctx.lineTo(p.x - 4, p.y + d * 24);
      ctx.moveTo(p.x + 6, p.y + d * 12);
      ctx.lineTo(p.x + 4, p.y + d * 24);
      ctx.stroke();
      ctx.fillStyle = '#e8b98a';
      ctx.beginPath();
      ctx.arc(p.x, p.y + d * 22, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b2118';
      ctx.beginPath();
      ctx.arc(p.x, p.y + d * 20, 6, Math.PI, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Boots: two feet swinging fore and aft with the run cycle.
    ctx.fillStyle = '#212529';
    for (const s of [1, -1]) {
      const bx = p.x + fx * stride * s + px * 5 * s;
      const by = p.y + fy * stride * s + py * 5 * s;
      ctx.beginPath();
      ctx.ellipse(bx, by, 3.6, 3, p.face, 0, Math.PI * 2);
      ctx.fill();
    }
    // Kit: torso in the team colour with a trim stripe and shirt number.
    const ty = p.y - bob;
    ctx.fillStyle = p.kitDark;
    ctx.beginPath();
    ctx.arc(p.x, ty, PLAYER_RADIUS + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.kit;
    ctx.beginPath();
    ctx.arc(p.x, ty, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.team.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - px * (PLAYER_RADIUS - 2), ty - py * (PLAYER_RADIUS - 2));
    ctx.lineTo(p.x + px * (PLAYER_RADIUS - 2), ty + py * (PLAYER_RADIUS - 2));
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, ty + 0.5);
    // Arms: swinging against the legs, or thrown up in celebration.
    ctx.strokeStyle = p.kitDark;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const s of [1, -1]) {
      const ax = p.x + px * 12 * s;
      const ay = ty + py * 12 * s;
      let ex;
      let ey;
      if (celebrating) {
        ex = ax + px * 6 * s;
        ey = ay - 15;
      } else {
        ex = ax - fx * stride * s;
        ey = ay - fy * stride * s;
      }
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    // Head, turned toward the run, with a dark hair cap at the back.
    const hx = p.x + fx * 9;
    const hy = ty + fy * 9 - bob;
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(hx, hy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.arc(hx - fx * 2, hy - fy * 2, 6.5, p.face + Math.PI / 2, p.face + (Math.PI * 3) / 2);
    ctx.fill();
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
    // Fading trail behind a fast ball so its speed reads in a still frame.
    const n = ball.trail.length;
    for (let i = 0; i < n; i++) {
      const t = ball.trail[i];
      ctx.fillStyle = `rgba(255,255,255,${0.06 + (0.30 * (i + 1)) / n})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, BALL_RADIUS * (0.45 + (0.45 * i) / n), 0, Math.PI * 2);
      ctx.fill();
    }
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
    // Pentagon patches that rotate with the ball's spin.
    ctx.fillStyle = '#212529';
    for (let k = 0; k < 3; k++) {
      const a = ball.spin + (k * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(ball.x + Math.cos(a) * 3.4, by + Math.sin(a) * 3.4, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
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
    for (const p of all) {
      drawPlayer(p, p === match.controlled && screen === 'play', match.phase === PHASE_GOAL && p === match.celebrant);
    }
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
