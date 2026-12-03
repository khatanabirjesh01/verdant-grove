/**
 * Shared DOM references, mutable game state, viewport scaling, and core state helpers.
 */
(function (VG) {
  'use strict';

  const cfg = VG.config;
  const canvas = document.getElementById('game-canvas');

  VG.dom = {
    canvas,
    ctx: canvas.getContext('2d'),
    stageWrapper: document.getElementById('stage-wrapper'),

    hudScoreEl: document.getElementById('hud-score'),
    hudBestEl: document.getElementById('hud-best'),
    hudLevelEl: document.getElementById('hud-level'),
    hudLivesEl: document.getElementById('hud-lives'),
    hudSpeedEl: document.getElementById('hud-speed'),
    hudComboEl: document.getElementById('hud-combo'),

    btnFocus: document.getElementById('btn-focus'),
    focusFill: document.getElementById('focus-fill'),
    focusLabel: document.getElementById('focus-label'),
    btnGuide: document.getElementById('btn-guide'),
    btnSound: document.getElementById('btn-sound'),
    btnPause: document.getElementById('btn-pause'),

    overlayStart: document.getElementById('overlay-start'),
    overlayGuide: document.getElementById('overlay-guide'),
    overlayPause: document.getElementById('overlay-pause'),
    overlayGameOver: document.getElementById('overlay-gameover'),
    levelGridEl: document.getElementById('level-grid'),
    diffBtns: document.querySelectorAll('.diff-btn'),

    btnStart: document.getElementById('btn-start'),
    btnOpenGuideStart: document.getElementById('btn-open-guide-start'),
    btnCloseGuide: document.getElementById('btn-close-guide'),
    btnResume: document.getElementById('btn-resume'),
    btnGuidePause: document.getElementById('btn-guide-pause'),
    btnMenuPause: document.getElementById('btn-menu-pause'),
    btnPlayAgain: document.getElementById('btn-play-again'),
    btnMenuOver: document.getElementById('btn-menu-over'),
    gameoverSubtitle: document.getElementById('gameover-subtitle'),
    finalScoreEl: document.getElementById('final-score'),
    finalBestEl: document.getElementById('final-best')
  };

  const state = {
    mode: 'START', // 'START' | 'READY' | 'PLAYING' | 'PAUSED' | 'GUIDE' | 'GAMEOVER'
    prevMode: 'READY',
    difficulty: 'grove',
    selectedStartLevel: 0,
    score: 0,
    bestScore: 0,
    levelIndex: 0,
    ascension: 0,
    lives: cfg.MAX_LIVES,
    combo: 0,
    momentum: 1.0, // 1.00x to 1.85x
    essence: 0,    // 0 to 100
    focusTimer: 0, // 3.5s slow-mo
    time: 0,

    paddle: {
      x: (cfg.WORLD_W - cfg.PADDLE_BASE_W) / 2,
      prevX: (cfg.WORLD_W - cfg.PADDLE_BASE_W) / 2,
      vx: 0,
      y: cfg.PADDLE_Y,
      w: cfg.PADDLE_BASE_W,
      targetW: cfg.PADDLE_BASE_W,
      h: cfg.PADDLE_H,
      glowTimer: 0
    },

    balls: [],
    bricks: [],
    bumpers: [],
    platforms: [],
    portals: [],
    winds: [],
    drops: [],     // Falling Spell Seeds & Thorn-Burs
    organisms: [], // Fireflies, Butterflies, Dragonflies
    particles: [],
    rings: [],
    callouts: [],
    ambientMotes: [],

    brambleHits: 0,
    solarTimer: 0,
    overgrowthTimer: 0,
    thornPenaltyTimer: 0,
    canopyFlash: 0,
    canopyFlashColor: '#4ade80',
    shakeTime: 0,
    shakeMag: 0,
    bannerTimer: 0,
    bannerTitle: '',
    bannerSub: ''
  };

  const keys = { left: false, right: false };
  const view = { dpr: 1, canvasW: cfg.WORLD_W, canvasH: cfg.WORLD_H, scale: 1, offsetX: 0, offsetY: 0 };

  function formatScore(n) {
    return String(Math.max(0, Math.floor(n))).padStart(5, '0');
  }

  function loadBest() {
    try {
      const v = parseInt(localStorage.getItem(cfg.STORAGE_BEST), 10);
      if (!isNaN(v) && v > 0) state.bestScore = v;
    } catch (e) {}
  }

  function saveBest() {
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      try {
        localStorage.setItem(cfg.STORAGE_BEST, String(state.bestScore));
      } catch (e) {}
    }
  }

  function getCurrentBiome() {
    const lvl = cfg.LEVELS[state.levelIndex % cfg.LEVELS.length];
    return cfg.BIOMES[lvl.biome % cfg.BIOMES.length];
  }

  function getStageDisplayNum() {
    return state.levelIndex + 1 + state.ascension * cfg.LEVELS.length;
  }

  function getBaseBallSpeed() {
    const diff = cfg.DIFFICULTIES[state.difficulty];
    return Math.min(620, (395 + state.levelIndex * 18 + state.ascension * 45) * diff.speedMult);
  }

  function createBall(x, y, vx, vy) {
    return {
      x,
      y,
      vx,
      vy,
      baseSpeed: getBaseBallSpeed(),
      radius: cfg.BALL_RADIUS,
      portalCooldown: 0,
      sunstrikeTimer: 0,
      trail: []
    };
  }

  function clampPaddle() {
    if (state.paddle.x < 6) state.paddle.x = 6;
    if (state.paddle.x + state.paddle.w > cfg.WORLD_W - 6) {
      state.paddle.x = cfg.WORLD_W - 6 - state.paddle.w;
    }
  }

  VG.state = state;
  VG.keys = keys;
  VG.view = view;
  VG.helpers = {
    formatScore,
    loadBest,
    saveBest,
    getCurrentBiome,
    getStageDisplayNum,
    getBaseBallSpeed,
    createBall,
    clampPaddle
  };
})(window.VerdantGrove = window.VerdantGrove || {});
