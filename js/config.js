/**
 * Game constants, difficulty tiers, forest biomes, and 10 handcrafted canopy stages.
 */
(function (VG) {
  'use strict';

  const WORLD_W = 840;
  const WORLD_H = 580;

  VG.config = {
    STORAGE_BEST: 'verdant_deep_best_v2',
    WORLD_W,
    WORLD_H,

    PADDLE_BASE_W: 114,
    PADDLE_WIDE_W: 172,
    PADDLE_NARROW_W: 76,
    PADDLE_H: 15,
    PADDLE_Y: WORLD_H - 34,
    PADDLE_SPEED: 700,

    BALL_RADIUS: 8,
    MAX_LIVES: 3,

    DIFFICULTIES: {
      grove: { name: 'Grove', speedMult: 1.0, scoreMult: 1.0, hazardChance: 0.14 },
      wild:  { name: 'Wild',  speedMult: 1.22, scoreMult: 1.35, hazardChance: 0.24 },
      apex:  { name: 'Apex',  speedMult: 1.42, scoreMult: 1.75, hazardChance: 0.35 }
    },

    BIOMES: [
      { name: 'Sunlit Glade',         top: '#0f2b1c', mid: '#091b11', bot: '#05100a', ray: 'rgba(246,216,96,0.08)', mote: '#a7f3d0' },
      { name: 'Mossy Ravine',         top: '#0b2923', mid: '#071a16', bot: '#040f0d', ray: 'rgba(45,212,191,0.07)', mote: '#99f6e4' },
      { name: 'Amber Canopy',         top: '#26210d', mid: '#171408', bot: '#0c0a04', ray: 'rgba(251,191,36,0.09)', mote: '#fde68a' },
      { name: 'Twilight Hollow',      top: '#121d2b', mid: '#0a121c', bot: '#05090f', ray: 'rgba(129,140,248,0.07)', mote: '#c7d2fe' },
      { name: 'Bioluminescent Grove', top: '#092429', mid: '#05151a', bot: '#030b0e', ray: 'rgba(52,211,153,0.09)', mote: '#6ee7b7' },
      { name: 'Ancient Heartwood',    top: '#261710', mid: '#160d09', bot: '#0a0604', ray: 'rgba(253,224,71,0.08)', mote: '#fcd34d' }
    ],

    // Brick codes:
    // m: Moss(1HP), M: Thick Moss(2HP), I: Ironbark(3HP), H: Heavy Ironbark(4HP), G: Granite(Indestructible)
    // P: Explosive Spore Pod, R: Regenerating Root Core, F: Firefly Hive, B: Blossom Cocoon, D: Dragonfly Reed
    LEVELS: [
      {
        name: 'Sunlit Clearing',
        biome: 0,
        intro: 'Firefly Hives & Blossom Cocoons awaken in the sunlit glade.',
        layout: [
          '..m.F.m.P.m.F.m..',
          '.m.M.m.B.m.M.m.',
          'm.m.D.m.m.m.D.m',
          '.m.m.M.m.M.m.m.'
        ],
        bumpers: [], platforms: [], portals: [], winds: []
      },
      {
        name: 'Mossy Gateways',
        biome: 1,
        intro: 'Ancient Granite Monoliths force creative bank shots.',
        layout: [
          'm.F.m.P.m.P.m.F.m',
          'M.G.M.B.M.B.M.G.M',
          'm.G.m.D.m.D.m.G.m',
          'm.m.M.m.m.m.M.m.m'
        ],
        bumpers: [], platforms: [], portals: [], winds: []
      },
      {
        name: 'Bramble Pinball',
        biome: 0,
        intro: 'Living Thorn Bumpers & 3-HP Ironbark guard the grove.',
        layout: [
          'I.F.I.P.I.P.I.F.I',
          'm.M.m.B.m.B.m.M.m',
          'm.m.I.m.D.m.I.m.m',
          '..m.m.m.m.m.m.m..'
        ],
        bumpers: [{ x: 250, y: 275, r: 22 }, { x: 590, y: 275, r: 22 }],
        platforms: [], portals: [], winds: []
      },
      {
        name: 'Drifting Canopy',
        biome: 2,
        intro: 'Patrolling Driftwood Barriers shield the upper Dragonfly Reeds.',
        layout: [
          'D.I.F.I.P.I.F.I.D',
          'M.m.B.M.m.M.B.m.M',
          'm.I.m.m.I.m.m.I.m',
          'm.m.M.m.m.m.M.m.m'
        ],
        bumpers: [],
        platforms: [{ x: 260, y: 240, w: 120, h: 14, minX: 90, maxX: 630, vx: 135 }],
        portals: [], winds: []
      },
      {
        name: 'Dewdrop Sanctum',
        biome: 4,
        intro: 'Paired Dewdrop Portals warp your orb with a surge of speed!',
        layout: [
          'G.I.F.P.B.P.F.I.G',
          'G.M.m.I.D.I.m.M.G',
          'M.m.M.m.m.m.M.m.M',
          '.m.m.M.m.m.M.m.m.'
        ],
        bumpers: [{ x: 420, y: 260, r: 20 }],
        platforms: [],
        portals: [{ ax: 115, ay: 310, bx: 725, by: 105, r: 22 }],
        winds: []
      },
      {
        name: 'Gale Ravine',
        biome: 1,
        intro: 'Swirling Gale Wind Zones bend and accelerate orb flight.',
        layout: [
          'I.P.I.F.B.F.I.P.I',
          'M.I.m.D.M.D.m.I.M',
          'm.M.G.m.P.m.G.M.m',
          'm.m.m.M.m.M.m.m.m'
        ],
        bumpers: [],
        platforms: [],
        portals: [],
        winds: [{ x: 180, y: 230, w: 480, h: 72, fx: 210, fy: -45 }]
      },
      {
        name: 'Spore Catacombs',
        biome: 3,
        intro: 'Regenerating Root Cores sprout new moss until shattered!',
        layout: [
          'H.I.R.P.I.P.R.I.H',
          'I.G.M.F.B.F.M.G.I',
          'M.P.m.I.D.I.m.P.M',
          'm.M.m.m.M.m.m.M.m'
        ],
        bumpers: [{ x: 210, y: 295, r: 20 }, { x: 630, y: 295, r: 20 }],
        platforms: [], portals: [], winds: []
      },
      {
        name: 'Thornwood Spiral',
        biome: 2,
        intro: 'Watch for falling crimson Thorn-Burs from cracked Ironbark!',
        layout: [
          'H.F.H.R.P.R.H.F.H',
          'I.B.G.I.D.I.G.B.I',
          'M.I.P.m.I.m.P.I.M',
          'm.M.m.I.m.I.m.M.m'
        ],
        bumpers: [{ x: 420, y: 285, r: 22 }],
        platforms: [{ x: 140, y: 228, w: 110, h: 14, minX: 70, maxX: 660, vx: 170 }],
        portals: [], winds: []
      },
      {
        name: 'Amber Citadel',
        biome: 5,
        intro: 'Portals, Gales, Granite & Root Cores converge in the Citadel.',
        layout: [
          'G.H.R.P.F.P.R.H.G',
          'I.D.I.B.H.B.I.D.I',
          'H.G.P.M.I.M.P.G.H',
          'M.I.m.M.P.M.m.I.M'
        ],
        bumpers: [{ x: 260, y: 315, r: 20 }, { x: 580, y: 315, r: 20 }],
        platforms: [],
        portals: [{ ax: 110, ay: 270, bx: 730, by: 270, r: 22 }],
        winds: [{ x: 240, y: 215, w: 360, h: 64, fx: -220, fy: -30 }]
      },
      {
        name: 'Heart of the Ancient Grove',
        biome: 5,
        intro: 'The Living Sanctuary Core! Shatter the heartwood to ascend.',
        layout: [
          'G.H.F.R.P.R.F.H.G',
          'H.P.G.H.D.H.G.P.H',
          'I.B.I.R.H.R.I.B.I',
          'M.I.P.I.B.I.P.I.M',
          '.m.M.m.I.I.m.M.m.'
        ],
        bumpers: [{ x: 220, y: 325, r: 22 }, { x: 620, y: 325, r: 22 }],
        platforms: [{ x: 350, y: 270, w: 130, h: 14, minX: 120, maxX: 590, vx: 195 }],
        portals: [{ ax: 95, ay: 230, bx: 745, by: 105, r: 22 }],
        winds: []
      }
    ]
  };
})(window.VerdantGrove = window.VerdantGrove || {});
