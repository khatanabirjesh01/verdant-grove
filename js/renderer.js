/**
 * Botanical Canvas 2D renderer and responsive DPR scaling.
 */
(function (VG) {
  'use strict';

  const cfg = VG.config;
  const dom = VG.dom;
  const ctx = dom.ctx;
  const state = VG.state;
  const view = VG.view;
  const helpers = VG.helpers;

  const BRICK_STYLES = {
    ironbark:  { fill: '#5c3a21', stroke: '#d97706' },
    granite:   { fill: '#334155', stroke: '#94a3b8' },
    spore:     { fill: '#0f3d33', stroke: '#34d399' },
    root:      { fill: '#1a3a2a', stroke: '#a3e635' },
    firefly:   { fill: '#423811', stroke: '#f6d860' },
    blossom:   { fill: '#4a1d35', stroke: '#f9a8d4' },
    dragonfly: { fill: '#11423e', stroke: '#2dd4bf' }
  };

  function drawRoundedRect(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawBackground() {
    const biome = helpers.getCurrentBiome();
    const grad = ctx.createLinearGradient(0, 0, 0, cfg.WORLD_H);
    grad.addColorStop(0, biome.top);
    grad.addColorStop(0.55, biome.mid);
    grad.addColorStop(1, biome.bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cfg.WORLD_W, cfg.WORLD_H);

    // Volumetric sunlight rays
    for (let i = 0; i < 4; i++) {
      const sway = Math.sin(state.time * 0.4 + i * 1.5) * 30;
      const xTop = 120 + i * 200 + sway;
      const rGrad = ctx.createLinearGradient(xTop, 0, xTop - 95, cfg.WORLD_H * 0.85);
      rGrad.addColorStop(0, biome.ray);
      rGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.moveTo(xTop - 35, 0);
      ctx.lineTo(xTop + 55, 0);
      ctx.lineTo(xTop - 40, cfg.WORLD_H * 0.9);
      ctx.lineTo(xTop - 150, cfg.WORLD_H * 0.9);
      ctx.closePath();
      ctx.fill();
    }

    // Ambient pollen motes
    for (let i = 0; i < state.ambientMotes.length; i++) {
      const m = state.ambientMotes[i];
      const p = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 1.7 + m.phase));
      ctx.save();
      ctx.globalAlpha = m.isFirefly ? p * 0.6 : p * 0.25;
      ctx.fillStyle = m.isFirefly ? '#f6d860' : biome.mote;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Dew Focus shimmering vignette
    if (state.focusTimer > 0) {
      ctx.save();
      const v = ctx.createRadialGradient(cfg.WORLD_W / 2, cfg.WORLD_H / 2, 180, cfg.WORLD_W / 2, cfg.WORLD_H / 2, 500);
      v.addColorStop(0, 'transparent');
      v.addColorStop(1, 'rgba(45, 212, 191, 0.22)');
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, cfg.WORLD_W, cfg.WORLD_H);
      ctx.restore();
    }

    if (state.canopyFlash > 0.005) {
      ctx.save();
      ctx.globalAlpha = state.canopyFlash;
      ctx.fillStyle = state.canopyFlashColor;
      ctx.fillRect(0, 0, cfg.WORLD_W, cfg.WORLD_H);
      ctx.restore();
    }
  }

  function drawWinds() {
    for (let i = 0; i < state.winds.length; i++) {
      const w = state.winds[i];
      ctx.save();
      drawRoundedRect(w.x, w.y, w.w, w.h, 14);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.25)';
      ctx.setLineDash([8, 8]);
      ctx.stroke();
      ctx.setLineDash([]);

      const dir = w.fx >= 0 ? 1 : -1;
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.35)';
      ctx.lineWidth = 1.6;
      for (let r = 0; r < 3; r++) {
        const ry = w.y + 18 + r * 20;
        const offset = ((state.time * 120 * dir) % w.w + w.w) % w.w;
        const rx = w.x + offset;
        ctx.beginPath();
        ctx.moveTo(rx - 22 * dir, ry);
        ctx.quadraticCurveTo(rx, ry - 5, rx + 22 * dir, ry);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawPortals() {
    for (let i = 0; i < state.portals.length; i++) {
      const pt = state.portals[i];
      [[pt.ax, pt.ay], [pt.bx, pt.by]].forEach(([px, py]) => {
        ctx.save();
        ctx.shadowColor = '#2dd4bf';
        ctx.shadowBlur = 16;
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, py, pt.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(45, 212, 191, 0.22)';
        ctx.fill();
        ctx.strokeStyle = '#ccfbf1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, pt.r * (0.45 + 0.2 * Math.sin(state.time * 5)), 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.restore();
      });
    }
  }

  function drawBricks() {
    for (let i = 0; i < state.bricks.length; i++) {
      const b = state.bricks[i];
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      ctx.save();

      let fill = '#1e6b3b';
      let stroke = '#4ade80';
      if (b.type === 'moss' && b.hits === 2) {
        fill = '#166534';
        stroke = '#86efac';
      } else if (BRICK_STYLES[b.type]) {
        fill = BRICK_STYLES[b.type].fill;
        stroke = BRICK_STYLES[b.type].stroke;
      }

      drawRoundedRect(b.x, b.y, b.w, b.h, 6);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = stroke;
      ctx.stroke();

      if (b.type === 'ironbark' && b.hits < b.maxHits) {
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - 12, b.y + 3);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + 10, b.y + b.h - 3);
        ctx.stroke();
      }

      ctx.fillStyle = stroke;
      if (b.type === 'granite') {
        ctx.fillRect(cx - 10, cy - 2, 20, 4);
      } else if (b.type === 'spore') {
        ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fill();
      } else if (b.type === 'root') {
        const p = 0.7 + 0.3 * Math.sin(state.time * 6);
        ctx.beginPath(); ctx.arc(cx, cy, 5 * p, 0, Math.PI * 2); ctx.fill();
      } else if (b.type === 'firefly') {
        [-7, 0, 7].forEach((dx) => { ctx.beginPath(); ctx.arc(cx + dx, cy, 2.2, 0, Math.PI * 2); ctx.fill(); });
      } else if (b.type === 'blossom') {
        ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
      } else if (b.type === 'dragonfly') {
        ctx.fillRect(cx - 9, cy - 1.5, 18, 3);
      }
      ctx.restore();
    }
  }

  function drawPlatformsAndBumpers() {
    for (let i = 0; i < state.platforms.length; i++) {
      const pl = state.platforms[i];
      ctx.save();
      drawRoundedRect(pl.x, pl.y, pl.w, pl.h, 7);
      ctx.fillStyle = '#78350f';
      ctx.fill();
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < state.bumpers.length; i++) {
      const bm = state.bumpers[i];
      const rad = bm.r + bm.hitAnim * 5;
      ctx.save();
      ctx.shadowColor = '#a3e635';
      ctx.shadowBlur = 12 + bm.hitAnim * 10;
      ctx.fillStyle = '#1a2e05';
      ctx.strokeStyle = '#bef264';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bm.x, bm.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f6d860';
      ctx.beginPath();
      ctx.arc(bm.x, bm.y, rad * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBrambleAndPaddle() {
    if (state.brambleHits > 0) {
      ctx.save();
      ctx.strokeStyle = '#4ade80';
      ctx.shadowColor = '#4ade80';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= cfg.WORLD_W; x += 20) {
        const wy = cfg.WORLD_H - 10 + Math.sin(x * 0.04 + state.time * 4) * 3;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
      ctx.restore();
    }

    const p = state.paddle;
    ctx.save();
    drawRoundedRect(p.x, p.y, p.w, p.h, 8);
    ctx.fillStyle = '#5c3a21';
    ctx.fill();
    drawRoundedRect(p.x + 2, p.y, p.w - 4, 5, 4);
    ctx.fillStyle = state.thornPenaltyTimer > 0 ? '#fb7185' : '#4ade80';
    ctx.fill();

    const sw = p.w * 0.24;
    ctx.fillStyle = '#fde047';
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 10;
    drawRoundedRect(p.x + (p.w - sw) / 2, p.y + 1, sw, 4, 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDropsAndOrganisms() {
    for (let i = 0; i < state.drops.length; i++) {
      const d = state.drops[i];
      ctx.save();
      const col = d.kind === 'thorn' ? '#f43f5e' : d.kind === 'solar' ? '#fde047' : d.kind === 'split' ? '#34d399' : '#86efac';
      ctx.shadowColor = col;
      ctx.shadowBlur = 12;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#051009';
      ctx.font = '800 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.kind === 'thorn' ? '✕' : d.kind[0].toUpperCase(), d.x, d.y + 0.5);
      ctx.restore();
    }

    for (let i = 0; i < state.organisms.length; i++) {
      const o = state.organisms[i];
      ctx.save();
      if (o.kind === 'firefly') {
        ctx.shadowColor = '#f6d860';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(o.x, o.y, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (o.kind === 'butterfly') {
        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath();
        ctx.ellipse(o.x - 4, o.y, 5, 3.5, -0.3, 0, Math.PI * 2);
        ctx.ellipse(o.x + 4, o.y, 5, 3.5, 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (o.kind === 'dragonfly') {
        ctx.shadowColor = '#2dd4bf';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(o.x - 9, o.y - 2, 18, 4);
      }
      ctx.restore();
    }
  }

  function drawBalls() {
    for (let bi = 0; bi < state.balls.length; bi++) {
      const b = state.balls[bi];
      const isSolar = state.solarTimer > 0 || b.sunstrikeTimer > 0;
      for (let t = 0; t < b.trail.length; t++) {
        const pt = b.trail[t];
        const ratio = (t + 1) / b.trail.length;
        ctx.save();
        ctx.globalAlpha = ratio * 0.38;
        ctx.fillStyle = isSolar ? '#fde047' : (t % 2 === 0 ? '#4ade80' : '#f6d860');
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, b.radius * (0.3 + ratio * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      ctx.shadowColor = isSolar ? '#fde047' : '#4ade80';
      ctx.shadowBlur = isSolar ? 22 : 16;
      const g = ctx.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, b.radius);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, isSolar ? '#fde047' : '#fef08a');
      g.addColorStop(1, isSolar ? '#f97316' : '#22c55e');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawEffectsAndBanners() {
    for (let i = 0; i < state.rings.length; i++) {
      const r = state.rings[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size, pt.size * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < state.callouts.length; i++) {
      const c = state.callouts[i];
      ctx.save();
      ctx.globalAlpha = Math.min(1, (c.life / c.maxLife) * 1.5);
      ctx.font = '800 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = c.color;
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 6;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }

    if (state.bannerTimer > 0 && state.mode !== 'START' && state.mode !== 'GAMEOVER') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.bannerTimer);
      ctx.textAlign = 'center';
      ctx.font = '800 20px Inter, sans-serif';
      ctx.fillStyle = '#f6d860';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 10;
      ctx.fillText(state.bannerTitle, cfg.WORLD_W / 2, cfg.WORLD_H * 0.56);
      ctx.font = '600 12.5px Inter, sans-serif';
      ctx.fillStyle = '#d1fae5';
      ctx.fillText(state.bannerSub, cfg.WORLD_W / 2, cfg.WORLD_H * 0.61);
      ctx.restore();
    }

    if (state.mode === 'READY') {
      ctx.save();
      ctx.font = '700 12.5px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#bbf7d0';
      ctx.fillText('CLICK, TAP, OR PRESS SPACE TO LAUNCH', cfg.WORLD_W / 2, cfg.WORLD_H * 0.72);
      ctx.restore();
    }
  }

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#06120b';
    ctx.fillRect(0, 0, view.canvasW, view.canvasH);

    let sx = 0;
    let sy = 0;
    if (state.shakeTime > 0) {
      sx = (Math.random() * 2 - 1) * state.shakeMag;
      sy = (Math.random() * 2 - 1) * state.shakeMag;
    }

    ctx.setTransform(
      view.scale * view.dpr, 0, 0, view.scale * view.dpr,
      (view.offsetX + sx * view.scale) * view.dpr,
      (view.offsetY + sy * view.scale) * view.dpr
    );

    drawBackground();
    drawWinds();
    drawPortals();
    drawBricks();
    drawPlatformsAndBumpers();
    drawBrambleAndPaddle();
    drawDropsAndOrganisms();
    drawBalls();
    drawEffectsAndBanners();
  }

  function resizeCanvas() {
    const rect = dom.stageWrapper.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.dpr = dpr;
    view.canvasW = Math.max(1, Math.floor(rect.width * dpr));
    view.canvasH = Math.max(1, Math.floor(rect.height * dpr));
    dom.canvas.width = view.canvasW;
    dom.canvas.height = view.canvasH;
    view.scale = Math.min(rect.width / cfg.WORLD_W, rect.height / cfg.WORLD_H);
    view.offsetX = (rect.width - cfg.WORLD_W * view.scale) / 2;
    view.offsetY = (rect.height - cfg.WORLD_H * view.scale) / 2;
    render();
  }

  function clientXToWorldX(cx) {
    const rect = dom.canvas.getBoundingClientRect();
    return (cx - rect.left - view.offsetX) / view.scale;
  }

  VG.renderer = {
    render,
    resizeCanvas,
    clientXToWorldX
  };
})(window.VerdantGrove = window.VerdantGrove || {});
