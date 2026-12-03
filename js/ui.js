/**
 * HUD management, level select UI, overlays, stage building, and game flow transitions.
 */
(function (VG) {
  'use strict';

  const cfg = VG.config;
  const audio = VG.audio;
  const dom = VG.dom;
  const state = VG.state;
  const helpers = VG.helpers;

  const BRICK_DEFS = {
    M: { type: 'moss', hits: 2, points: 150 },
    I: { type: 'ironbark', hits: 3, points: 240, ascensionBonus: true },
    H: { type: 'ironbark', hits: 4, points: 320, ascensionBonus: true },
    G: { type: 'granite', hits: 999, points: 400 },
    P: { type: 'spore', hits: 1, points: 260 },
    R: { type: 'root', hits: 2, points: 300 },
    F: { type: 'firefly', hits: 1, points: 220 },
    B: { type: 'blossom', hits: 1, points: 220 },
    D: { type: 'dragonfly', hits: 1, points: 250 }
  };

  function buildLevelSelectUI() {
    dom.levelGridEl.innerHTML = '';
    cfg.LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lvl-tile' + (idx === state.selectedStartLevel ? ' selected' : '');
      btn.innerHTML = `<span class="lvl-num">${String(idx + 1).padStart(2, '0')}</span><span class="lvl-name">${lvl.name}</span>`;
      btn.addEventListener('click', () => {
        state.selectedStartLevel = idx;
        document.querySelectorAll('.lvl-tile').forEach((t, i) => t.classList.toggle('selected', i === idx));
      });
      dom.levelGridEl.appendChild(btn);
    });
  }

  function bindDifficultyButtons() {
    dom.diffBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.difficulty = btn.dataset.diff;
        dom.diffBtns.forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });
  }

  function initAmbientMotes() {
    state.ambientMotes = [];
    for (let i = 0; i < 40; i++) {
      state.ambientMotes.push({
        x: Math.random() * cfg.WORLD_W,
        y: Math.random() * cfg.WORLD_H,
        r: 1 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        isFirefly: Math.random() < 0.35
      });
    }
  }

  function updateHUD() {
    dom.hudScoreEl.textContent = helpers.formatScore(state.score);
    dom.hudBestEl.textContent = helpers.formatScore(state.bestScore);
    const lvl = cfg.LEVELS[state.levelIndex % cfg.LEVELS.length];
    const ascTag = state.ascension > 0 ? ` [ASC ${state.ascension}]` : '';
    dom.hudLevelEl.textContent = `${String(helpers.getStageDisplayNum()).padStart(2, '0')} • ${lvl.name}${ascTag}`;
    dom.hudSpeedEl.textContent = `⚡ ${state.momentum.toFixed(2)}x`;

    if (state.combo >= 2) {
      dom.hudComboEl.style.display = 'inline-flex';
      dom.hudComboEl.textContent = `✦ ${state.combo}x`;
    } else {
      dom.hudComboEl.style.display = 'none';
    }

    // Lives
    dom.hudLivesEl.innerHTML = '';
    for (let i = 0; i < cfg.MAX_LIVES; i++) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('class', i < state.lives ? 'life-leaf' : 'life-leaf lost');
      svg.innerHTML = '<path fill="#4ade80" d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66l.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z"/>';
      dom.hudLivesEl.appendChild(svg);
    }

    // Dew Focus Essence Meter
    const pct = Math.min(100, Math.floor(state.essence));
    dom.focusFill.style.width = `${state.focusTimer > 0 ? (state.focusTimer / 3.5) * 100 : pct}%`;
    if (state.focusTimer > 0) {
      dom.btnFocus.classList.add('active');
      dom.btnFocus.classList.remove('ready');
      dom.focusLabel.textContent = `💧 FOCUS ${state.focusTimer.toFixed(1)}s`;
    } else if (pct >= 100) {
      dom.btnFocus.classList.add('ready');
      dom.btnFocus.classList.remove('active');
      dom.focusLabel.textContent = '💧 FOCUS READY!';
    } else {
      dom.btnFocus.classList.remove('ready', 'active');
      dom.focusLabel.textContent = `💧 FOCUS ${pct}%`;
    }
  }

  function buildLevel() {
    const lvl = cfg.LEVELS[state.levelIndex % cfg.LEVELS.length];
    const bricks = [];
    const padX = 6;
    const padY = 7;
    const topY = 52;
    const brickH = 24;

    for (let r = 0; r < lvl.layout.length; r++) {
      const tokens = lvl.layout[r].split('.').filter(Boolean);
      const cols = tokens.length;
      const margin = 30;
      const brickW = (cfg.WORLD_W - margin * 2 - padX * (cols - 1)) / cols;

      for (let c = 0; c < cols; c++) {
        const code = tokens[c];
        if (code === ' ' || code === '_') continue;
        const x = margin + c * (brickW + padX);
        const y = topY + r * (brickH + padY);
        const def = BRICK_DEFS[code];
        const type = def ? def.type : 'moss';
        const hits = def ? def.hits + (def.ascensionBonus && state.ascension > 0 ? 1 : 0) : 1;
        const points = def ? def.points : 100;

        bricks.push({
          x,
          y,
          w: brickW,
          h: brickH,
          type,
          hits,
          maxHits: hits,
          points,
          pulse: Math.random() * Math.PI * 2,
          regenTimer: 7.5 + Math.random() * 3
        });
      }
    }

    state.bricks = bricks;
    state.bumpers = lvl.bumpers.map((b) => ({ ...b, hitAnim: 0 }));
    state.platforms = lvl.platforms.map((p) => ({ ...p, vx: p.vx * (1 + state.ascension * 0.15) }));
    state.portals = lvl.portals.map((p) => ({ ...p }));
    state.winds = lvl.winds.map((w) => ({ ...w }));
    state.drops = [];
    state.organisms = [];

    state.bannerTitle = `STAGE ${String(helpers.getStageDisplayNum()).padStart(2, '0')} • ${lvl.name.toUpperCase()}`;
    state.bannerSub = lvl.intro;
    state.bannerTimer = 3.0;
  }

  function resetBallOnPaddle() {
    state.balls = [helpers.createBall(state.paddle.x + state.paddle.w / 2, state.paddle.y - cfg.BALL_RADIUS - 2, 0, 0)];
    state.combo = 0;
    state.momentum = 1.0;
    state.mode = 'READY';
    updateHUD();
  }

  function launchBall() {
    if (state.mode !== 'READY' || !state.balls[0]) return;
    audio.init();
    const b = state.balls[0];
    const ang = (Math.random() * 0.42 - 0.21) * Math.PI * 0.55;
    b.vx = Math.sin(ang) * b.baseSpeed;
    b.vy = -Math.cos(ang) * b.baseSpeed;
    state.mode = 'PLAYING';
    audio.waterDrop();
    VG.effects.spawnParticles(b.x, b.y, 8, '#86efac', 'leaf');
  }

  function activateDewFocus() {
    if (state.mode !== 'PLAYING' || state.essence < 100 || state.focusTimer > 0) return;
    audio.init();
    audio.focusStart();
    state.essence = 0;
    state.focusTimer = 3.5;
    VG.effects.addCallout(cfg.WORLD_W / 2, cfg.WORLD_H * 0.55, 'DEW FOCUS • SLOW MOTION', '#5eead4');
    VG.effects.triggerCanopyFlash('#2dd4bf', 0.22);
    updateHUD();
  }

  function hideOverlays() {
    dom.overlayStart.classList.remove('visible');
    dom.overlayGuide.classList.remove('visible');
    dom.overlayPause.classList.remove('visible');
    dom.overlayGameOver.classList.remove('visible');
    dom.stageWrapper.classList.remove('show-cursor');
    dom.btnPause.classList.remove('active-state');
    dom.btnPause.textContent = 'PAUSE';
  }

  function startNewGame() {
    audio.init();
    state.score = 0;
    state.levelIndex = state.selectedStartLevel;
    state.ascension = 0;
    state.lives = cfg.MAX_LIVES;
    state.combo = 0;
    state.momentum = 1.0;
    state.essence = 30;
    state.focusTimer = 0;
    state.brambleHits = 0;
    state.solarTimer = 0;
    state.overgrowthTimer = 0;
    state.thornPenaltyTimer = 0;
    state.particles = [];
    state.rings = [];
    state.callouts = [];
    state.paddle.w = cfg.PADDLE_BASE_W;
    state.paddle.targetW = cfg.PADDLE_BASE_W;
    state.paddle.x = (cfg.WORLD_W - cfg.PADDLE_BASE_W) / 2;

    buildLevel();
    resetBallOnPaddle();
    hideOverlays();
    updateHUD();
  }

  function advanceLevel() {
    audio.levelClear();
    state.levelIndex += 1;
    if (state.levelIndex >= cfg.LEVELS.length) {
      state.levelIndex = 0;
      state.ascension += 1;
    }
    state.score += Math.floor(500 * cfg.DIFFICULTIES[state.difficulty].scoreMult);
    helpers.saveBest();
    buildLevel();
    resetBallOnPaddle();
    updateHUD();
  }

  function togglePause() {
    if (state.mode === 'START' || state.mode === 'GAMEOVER' || state.mode === 'GUIDE') return;
    audio.init();
    if (state.mode === 'PAUSED') {
      state.mode = (state.balls.length === 1 && state.balls[0].vx === 0 && state.balls[0].vy === 0) ? 'READY' : 'PLAYING';
      hideOverlays();
    } else {
      state.mode = 'PAUSED';
      dom.overlayPause.classList.add('visible');
      dom.stageWrapper.classList.add('show-cursor');
      dom.btnPause.classList.add('active-state');
      dom.btnPause.textContent = 'RESUME';
    }
  }

  function openStartMenu() {
    hideOverlays();
    state.mode = 'START';
    dom.overlayStart.classList.add('visible');
    dom.stageWrapper.classList.add('show-cursor');
  }

  function openGuide() {
    if (state.mode === 'GUIDE') return;
    state.prevMode = state.mode;
    state.mode = 'GUIDE';
    dom.overlayGuide.classList.add('visible');
    dom.stageWrapper.classList.add('show-cursor');
  }

  function closeGuide() {
    dom.overlayGuide.classList.remove('visible');
    state.mode = state.prevMode;
    if (state.mode === 'PLAYING' || state.mode === 'READY') dom.stageWrapper.classList.remove('show-cursor');
  }

  function triggerGameOver() {
    state.mode = 'GAMEOVER';
    helpers.saveBest();
    updateHUD();
    dom.gameoverSubtitle.textContent = `Reached Stage ${helpers.getStageDisplayNum()} (${cfg.LEVELS[state.levelIndex % cfg.LEVELS.length].name}) on ${cfg.DIFFICULTIES[state.difficulty].name} Tier.`;
    dom.finalScoreEl.textContent = helpers.formatScore(state.score);
    dom.finalBestEl.textContent = helpers.formatScore(state.bestScore);
    dom.overlayGameOver.classList.add('visible');
    dom.stageWrapper.classList.add('show-cursor');
  }

  VG.ui = {
    buildLevelSelectUI,
    bindDifficultyButtons,
    initAmbientMotes,
    updateHUD,
    buildLevel,
    resetBallOnPaddle,
    launchBall,
    activateDewFocus,
    hideOverlays,
    startNewGame,
    advanceLevel,
    togglePause,
    openStartMenu,
    openGuide,
    closeGuide,
    triggerGameOver
  };
})(window.VerdantGrove = window.VerdantGrove || {});
