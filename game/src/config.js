// Pitch, teams, timing and tuning for Garuda Merah vs Biru Samudra.
// One real second of play equals one minute on the match clock, so a full
// match lasts 90 real seconds: two 45-second halves with a half-time break.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// The pitch rectangle inside the stands (goals sit on the left/right ends).
export const PITCH = { x: 150, y: 150, w: 980, h: 540 };
export const GOAL_HALF = 62; // half the width of a goal mouth, in pitch units
export const GOAL_DEPTH = 26;

export const HALF_SECONDS = 45;
export const MATCH_SECONDS = 90;

export const TEAM_HOME = {
  name: 'Garuda Merah',
  short: 'GRD',
  kit: '#e5322d',
  kitDark: '#8f1410',
  trim: '#ffffff',
  socks: '#e5322d',
  attackDir: 1, // attacks the right-hand goal
};

export const TEAM_AWAY = {
  name: 'Biru Samudra',
  short: 'BIR',
  kit: '#1f6fe5',
  kitDark: '#0d3d8f',
  trim: '#ffffff',
  socks: '#1f6fe5',
  attackDir: -1, // attacks the left-hand goal
};

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;

export const WALK_SPEED = 235;
export const SPRINT_SPEED = 330;
export const AI_SPEED = 225;
export const GK_SPEED = 205;

export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 34; // per second while sprinting
export const STAMINA_REGEN = 16; // per second while not sprinting

export const BALL_FRICTION = 0.42; // velocity lost per second (exponential)
export const BALL_MAX_SPEED = 980;
export const PASS_SPEED = 520;
export const SHOT_SPEED = 780;
export const DRIBBLE_OFFSET = 20;

export const GOAL_CELEBRATION_SECONDS = 3.2;
export const HALFTIME_SECONDS = 4;
export const KICKOFF_PAUSE_SECONDS = 1.2;
