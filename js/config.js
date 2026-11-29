// Tunables shared by every other script.
const W = 360, H = 440, TAU = Math.PI * 2;
const PATH = [[30, 400], [30, 90], [330, 90], [330, 400]];   // enemy path, walked in order
const GX = 60, GY = 120, CELL = 60;                          // 4x4 hero board
const RANGE = 160, COST = 10, FIRE_CD = 0.8, SHOT_SPEED = 520;

// One entry per merge level. Colors feed both the sprite and its aura.
const HEROES = [
  { dmg: 6,   aura: '#a3e635', body: '#f3dcb2', belly: '#fff8ea', ear: 'floppy', earCol: '#c8996a' },
  { dmg: 14,  aura: '#38bdf8', body: '#b7794a', belly: '#f3d9b8', ear: 'floppy', earCol: '#7a4a2a', collar: '#ef4444' },
  { dmg: 32,  aura: '#fb923c', body: '#f28c28', belly: '#fff4e6', ear: 'pointy', earCol: '#3b2416' },
  { dmg: 75,  aura: '#a78bfa', body: '#7c8aa5', belly: '#e2e8f0', ear: 'pointy', earCol: '#475569' },
  { dmg: 170, aura: '#facc15', body: '#f2c14e', belly: '#fff3c4', ear: 'round',  earCol: '#d99a2b', mane: '#b45309' },
  { dmg: 400, aura: '#f472b6', body: '#8b5cf6', belly: '#ddd6fe', ear: 'none',   horns: '#fde68a', wings: '#6d28d9' },
];
