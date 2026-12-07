// config.js — every tunable number, club, ground, formation and feat of LANTERN CUP.
// One job: data. No logic lives here, so tuning the game never touches the engine.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;
export const HUD_H = 64;

// The pitch lives below the HUD. Goals sit on the left (home) and right (away) lines.
export const PITCH = { x: 48, y: 96, w: 1184, h: 664 };
export const GOAL_HALF = 78; // half the mouth height, in pitch pixels
export const GOAL_DEPTH = 34;
export const CROSSBAR_Z = 26; // a shot must be under this height to count

export const MATCH_SECONDS = 150; // real seconds for a full 90 match-minutes
export const HALF_SECONDS = MATCH_SECONDS / 2;
export const PLAYER_R = 13;
export const BALL_R = 8;
export const SPRINT_DRAIN = 26; // stamina per second while sprinting
export const STAMINA_REGEN = 14;

export const PLAYER_SPEED = 168; // base run speed, px per second
export const SPRINT_MULT = 1.42;
export const TIRED_MULT = 0.78;
export const BALL_FRICTION = 0.982; // kept per 1/60s step, scaled by dt
export const SHOT_POWER = 620;
export const PASS_POWER = 430;

// Eight festival clubs. The player picks one; the other seven fill the cup draw.
export const CLUBS = [
  { id: 'ember', name: 'Ember Lanterns', short: 'EMB', home: '#ff7a1a', away: '#ffd23f', town: 'Lantern Row' },
  { id: 'harbor', name: 'Harbor Gulls', short: 'HAR', home: '#0e7490', away: '#e0f2fe', town: 'Old Quay' },
  { id: 'orchard', name: 'Orchard Foxes', short: 'ORC', home: '#dc2626', away: '#fde68a', town: 'Cider Hill' },
  { id: 'marsh', name: 'Marsh Herons', short: 'MAR', home: '#15803d', away: '#fef3c7', town: 'Reed Bank' },
  { id: 'copper', name: 'Copper Kites', short: 'COP', home: '#b45309', away: '#111827', town: 'Kite Field' },
  { id: 'tide', name: 'Tide Rovers', short: 'TID', home: '#1d4ed8', away: '#f8fafc', town: 'Salt Steps' },
  { id: 'plum', name: 'Plum Comets', short: 'PLU', home: '#7e22ce', away: '#fbcfe8', town: 'Plum Lane' },
  { id: 'willow', name: 'Willow Wasps', short: 'WIL', home: '#ca8a04', away: '#1c1917', town: 'Willow Green' },
];

// Four festival grounds. Each changes the ball and the crowd, never the rules.
export const GROUNDS = [
  { id: 'lantern-row', name: 'Lantern Row', note: 'Dry night, fast ball', ballGrip: 1.0, crowd: 1.0, sky: '#0b1026' },
  { id: 'old-quay', name: 'Old Quay', note: 'Sea wind bends long balls', ballGrip: 0.94, crowd: 0.9, sky: '#0a1a2e' },
  { id: 'cider-hill', name: 'Cider Hill', note: 'Drizzle slows the roll', ballGrip: 0.86, crowd: 0.8, sky: '#14201a' },
  { id: 'reed-bank', name: 'Reed Bank', note: 'Festival roar, sticky turf', ballGrip: 0.9, crowd: 1.25, sky: '#1a1426' },
];

// Three shapes a manager can pick before kick-off. Anchors are fractions of the pitch.
export const FORMATIONS = {
  'lantern-433': {
    name: 'Lantern 4-3-3', blurb: 'Three up top, press high',
    spots: [[0.08, 0.5], [0.28, 0.2], [0.28, 0.8], [0.42, 0.38], [0.42, 0.62], [0.62, 0.5], [0.78, 0.22], [0.78, 0.78], [0.9, 0.5]],
  },
  'lantern-442': {
    name: 'Lantern 4-4-2', blurb: 'Two banks of four, solid',
    spots: [[0.08, 0.5], [0.3, 0.18], [0.3, 0.82], [0.48, 0.35], [0.48, 0.65], [0.66, 0.2], [0.66, 0.8], [0.82, 0.38], [0.82, 0.62]],
  },
  'lantern-352': {
    name: 'Lantern 3-5-2', blurb: 'Own the middle, spring wide',
    spots: [[0.08, 0.5], [0.3, 0.25], [0.3, 0.5], [0.3, 0.75], [0.55, 0.15], [0.55, 0.85], [0.62, 0.5], [0.8, 0.3], [0.8, 0.7]],
  },
};
export const FORMATION_IDS = ['lantern-433', 'lantern-442', 'lantern-352'];

// Twenty feats. Each names a moment worth chasing; the full-time screen lists the ones earned.
export const FEATS = [
  { id: 'first-blood', name: 'First Blood', desc: 'Score the first goal of a match' },
  { id: 'flow-five', name: 'Flow Master', desc: 'Reach Flow 5 with five straight passes' },
  { id: 'long-ranger', name: 'Long Ranger', desc: 'Score from outside the penalty box' },
  { id: 'hat-trick', name: 'Hat-Trick Hero', desc: 'One player scores three in a match' },
  { id: 'clean-sheet', name: 'Clean Sheet', desc: 'Win a match without conceding' },
  { id: 'wall', name: 'The Wall', desc: 'Your keeper makes 5 saves in a match' },
  { id: 'comeback', name: 'Comeback King', desc: 'Win after trailing at any point' },
  { id: 'giant-killer', name: 'Giant Killer', desc: 'Beat a club ranked above yours' },
  { id: 'semi-finalist', name: 'Semi-Finalist', desc: 'Reach the Lantern Cup semi-final' },
  { id: 'finalist', name: 'Finalist', desc: 'Reach the Lantern Cup final' },
  { id: 'champion', name: 'Lantern Champion', desc: 'Lift the Lantern Cup' },
  { id: 'brace', name: 'Brace', desc: 'One player scores twice in a match' },
  { id: 'press-machine', name: 'Press Machine', desc: 'Win the ball back 8 times in a match' },
  { id: 'iron-lungs', name: 'Iron Lungs', desc: 'Finish a match with every player above 50 stamina' },
  { id: 'dead-ball', name: 'Dead-Ball Artist', desc: 'Score directly from a kick-off move' },
  { id: 'derby-day', name: 'Derby Day', desc: 'Beat Harbor Gulls or Orchard Foxes' },
  { id: 'five-star', name: 'Five-Star Night', desc: 'Score 5 goals in one match' },
  { id: 'last-gasp', name: 'Last-Gasp Winner', desc: 'Score the winner after 80:00' },
  { id: 'road-warrior', name: 'Road Warrior', desc: 'Win away at Old Quay or Reed Bank' },
  { id: 'perfect-flow', name: 'Perfect Flow', desc: 'Complete 10 passes in a row without losing the ball' },
];

// The cup: three rounds, single leg, win and you go on.
export const CUP_ROUNDS = ['Quarter-final', 'Semi-final', 'Lantern Final'];
