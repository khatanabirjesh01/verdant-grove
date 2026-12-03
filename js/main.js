/**
 * Input bindings, main 60 FPS loop, and application bootstrap.
 */
(function (VG) {
  'use strict';

  const audio = VG.audio;
  const dom = VG.dom;
  const state = VG.state;
  const keys = VG.keys;
  const helpers = VG.helpers;
  const ui = VG.ui;
  const physics = VG.physics;
  const renderer = VG.renderer;

  function bindInputListeners() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') ui.activateDewFocus();
      else if (e.code === 'Space') {
        e.preventDefault();
        if (state.mode === 'START') ui.startNewGame();
        else if (state.mode === 'READY') ui.launchBall();
        else if (state.mode === 'PLAYING') ui.activateDewFocus();
        else if (state.mode === 'PAUSED') ui.togglePause();
        else if (state.mode === 'GAMEOVER') ui.startNewGame();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (state.mode === 'GUIDE') ui.closeGuide();
        else ui.togglePause();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    });

    dom.canvas.addEventListener('mousemove', (e) => {
      if (state.mode !== 'PLAYING' && state.mode !== 'READY') return;
      state.paddle.x = renderer.clientXToWorldX(e.clientX) - state.paddle.w / 2;
      helpers.clampPaddle();
    });

    dom.canvas.addEventListener('mousedown', (e) => {
      audio.init();
      if (e.button === 2) ui.activateDewFocus();
      else if (state.mode === 'READY') ui.launchBall();
    });

    dom.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      ui.activateDewFocus();
    });

    dom.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      audio.init();
      if (state.mode !== 'PLAYING' && state.mode !== 'READY') return;
      if (e.touches[0]) {
        state.paddle.x = renderer.clientXToWorldX(e.touches[0].clientX) - state.paddle.w / 2;
        helpers.clampPaddle();
      }
      if (state.mode === 'READY') ui.launchBall();
    }, { passive: false });

    dom.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (state.mode !== 'PLAYING' && state.mode !== 'READY') return;
      if (e.touches[0]) {
        state.paddle.x = renderer.clientXToWorldX(e.touches[0].clientX) - state.paddle.w / 2;
        helpers.clampPaddle();
      }
    }, { passive: false });

    dom.btnStart.addEventListener('click', ui.startNewGame);
    dom.btnOpenGuideStart.addEventListener('click', ui.openGuide);
    dom.btnGuide.addEventListener('click', ui.openGuide);
    dom.btnGuidePause.addEventListener('click', ui.openGuide);
    dom.btnCloseGuide.addEventListener('click', ui.closeGuide);
    dom.btnPause.addEventListener('click', ui.togglePause);
    dom.btnResume.addEventListener('click', ui.togglePause);
    dom.btnMenuPause.addEventListener('click', ui.openStartMenu);
    dom.btnMenuOver.addEventListener('click', ui.openStartMenu);
    dom.btnPlayAgain.addEventListener('click', ui.startNewGame);
    dom.btnFocus.addEventListener('click', ui.activateDewFocus);
    dom.btnSound.addEventListener('click', () => {
      audio.init();
      const muted = audio.toggleMute();
      dom.btnSound.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
      dom.btnSound.classList.toggle('active-state', muted);
    });

    window.addEventListener('resize', renderer.resizeCanvas);
  }

  let lastTs = 0;
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    physics.update(dt);
    renderer.render();
    requestAnimationFrame(loop);
  }

  window.addEventListener('load', () => {
    helpers.loadBest();
    ui.initAmbientMotes();
    ui.buildLevelSelectUI();
    ui.bindDifficultyButtons();
    bindInputListeners();
    ui.buildLevel();
    ui.resetBallOnPaddle();
    state.mode = 'START';
    ui.updateHUD();
    renderer.resizeCanvas();
    requestAnimationFrame(loop);
  });
})(window.VerdantGrove = window.VerdantGrove || {});
