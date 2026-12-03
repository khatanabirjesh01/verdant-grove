/**
 * Sub-stepped physics simulation, collisions, portal warps, wind zones, and living organisms.
 */
(function (VG) {
  'use strict';

  const cfg = VG.config;
  const audio = VG.audio;
  const state = VG.state;
  const keys = VG.keys;
  const helpers = VG.helpers;

  function updateAmbientAndEffects(dt) {
    for (let i = 0; i < state.ambientMotes.length; i++) {
      const m = state.ambientMotes[i];
      m.x += (m.vx + Math.sin(state.time * 1.1 + m.phase) * 10) * dt;
      m.y += m.vy * dt;
      if (m.y < -10) { m.y = cfg.WORLD_H + 10; m.x = Math.random() * cfg.WORLD_W; }
      if (m.x < -10) m.x = cfg.WORLD_W + 10;
      if (m.x > cfg.WORLD_W + 10) m.x = -10;
    }

    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.canopyFlash > 0) state.canopyFlash = Math.max(0, state.canopyFlash - dt * 0.7);
    if (state.paddle.glowTimer > 0) state.paddle.glowTimer = Math.max(0, state.paddle.glowTimer - dt);
    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
      if (state.shakeTime === 0) state.shakeMag = 0;
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'leaf' || p.kind === 'petal') p.vy += 45 * dt;
      p.vx *= 0.97;
      p.vy *= 0.97;
      p.rot += p.vrot * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.rings.length - 1; i >= 0; i--) {
      const r = state.rings[i];
      r.life -= dt;
      r.r = 8 + (1 - Math.max(0, r.life / r.maxLife)) * (r.maxR - 8);
      if (r.life <= 0) state.rings.splice(i, 1);
    }

    for (let i = state.callouts.length - 1; i >= 0; i--) {
      const c = state.callouts[i];
      c.y -= 28 * dt;
      c.life -= dt;
      if (c.life <= 0) state.callouts.splice(i, 1);
    }
  }

  function updatePaddleAndTimers(dt) {
    if (state.focusTimer > 0) {
      state.focusTimer = Math.max(0, state.focusTimer - dt);
      VG.ui.updateHUD();
    }
    if (state.solarTimer > 0) state.solarTimer = Math.max(0, state.solarTimer - dt);
    if (state.overgrowthTimer > 0) {
      state.overgrowthTimer = Math.max(0, state.overgrowthTimer - dt);
      if (state.overgrowthTimer === 0 && state.thornPenaltyTimer === 0) state.paddle.targetW = cfg.PADDLE_BASE_W;
    }
    if (state.thornPenaltyTimer > 0) {
      state.thornPenaltyTimer = Math.max(0, state.thornPenaltyTimer - dt);
      if (state.thornPenaltyTimer === 0 && state.overgrowthTimer === 0) state.paddle.targetW = cfg.PADDLE_BASE_W;
    }

    // Smooth width interpolation & velocity tracking (for Wind English spin)
    const oldCenter = state.paddle.x + state.paddle.w / 2;
    state.paddle.w += (state.paddle.targetW - state.paddle.w) * Math.min(1, dt * 8);
    state.paddle.x = oldCenter - state.paddle.w / 2;

    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (dir !== 0) state.paddle.x += dir * cfg.PADDLE_SPEED * dt;
    helpers.clampPaddle();
    state.paddle.vx = (state.paddle.x - state.paddle.prevX) / Math.max(0.001, dt);
    state.paddle.prevX = state.paddle.x;
  }

  function updateWorldObstacles(dt, simDt) {
    for (let i = 0; i < state.platforms.length; i++) {
      const pl = state.platforms[i];
      pl.x += pl.vx * simDt;
      if (pl.x <= pl.minX) { pl.x = pl.minX; pl.vx = Math.abs(pl.vx); }
      if (pl.x + pl.w >= pl.maxX) { pl.x = pl.maxX - pl.w; pl.vx = -Math.abs(pl.vx); }
    }

    for (let i = 0; i < state.bumpers.length; i++) {
      if (state.bumpers[i].hitAnim > 0) {
        state.bumpers[i].hitAnim = Math.max(0, state.bumpers[i].hitAnim - dt * 4);
      }
    }

    if (state.mode === 'PLAYING') {
      for (let i = 0; i < state.bricks.length; i++) {
        const br = state.bricks[i];
        if (br.type !== 'root') continue;
        br.regenTimer -= simDt;
        if (br.regenTimer <= 0) {
          br.regenTimer = 9.0;
          const ny = br.y + br.h + 7;
          if (ny < 230 && !state.bricks.some((o) => Math.abs(o.x - br.x) < 10 && Math.abs(o.y - ny) < 10)) {
            state.bricks.push({
              x: br.x, y: ny, w: br.w, h: br.h,
              type: 'moss', hits: 1, maxHits: 1, points: 100,
              pulse: 0, regenTimer: 9
            });
            VG.effects.spawnParticles(br.x + br.w / 2, ny + br.h / 2, 8, '#4ade80', 'leaf');
          }
        }
      }
    }

    for (let i = state.drops.length - 1; i >= 0; i--) {
      const d = state.drops[i];
      d.y += d.vy * simDt;
      const p = state.paddle;
      if (d.y + d.r >= p.y && d.y - d.r <= p.y + p.h && d.x + d.r >= p.x && d.x - d.r <= p.x + p.w) {
        VG.effects.applyDrop(d);
        state.drops.splice(i, 1);
        continue;
      }
      if (d.y - d.r > cfg.WORLD_H + 10) state.drops.splice(i, 1);
    }
  }

  function updateOrganisms(dt) {
    for (let i = state.organisms.length - 1; i >= 0; i--) {
      const o = state.organisms[i];
      o.life -= dt;
      if (o.life <= 0) { state.organisms.splice(i, 1); continue; }

      if (o.kind === 'firefly') {
        let target = null;
        let best = Infinity;
        for (let j = 0; j < state.bricks.length; j++) {
          const br = state.bricks[j];
          if (br.type === 'granite') continue;
          const d = Math.hypot(br.x + br.w / 2 - o.x, br.y + br.h / 2 - o.y);
          if (d < best) { best = d; target = br; }
        }
        if (target) {
          const ang = Math.atan2(target.y + target.h / 2 - o.y, target.x + target.w / 2 - o.x);
          o.vx += Math.cos(ang) * 540 * dt;
          o.vy += Math.sin(ang) * 540 * dt;
        }
        const spd = Math.hypot(o.vx, o.vy) || 1;
        if (spd > 290) { o.vx = (o.vx / spd) * 290; o.vy = (o.vy / spd) * 290; }
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.trail.push({ x: o.x, y: o.y });
        if (o.trail.length > 7) o.trail.shift();

        for (let j = state.bricks.length - 1; j >= 0; j--) {
          const br = state.bricks[j];
          if (br.type !== 'granite' && o.x > br.x && o.x < br.x + br.w && o.y > br.y && o.y < br.y + br.h) {
            VG.effects.damageBrick(br, j, true);
            state.organisms.splice(i, 1);
            break;
          }
        }
      } else if (o.kind === 'butterfly') {
        o.x += (o.vx + Math.sin(state.time * 5 + o.phase) * 55) * dt;
        o.y += o.vy * dt;
        o.pollenTimer += dt;
        if (o.pollenTimer > 0.22) {
          o.pollenTimer = 0;
          VG.effects.addEssence(3);
          state.score += 15;
          VG.effects.spawnParticles(o.x, o.y, 1, '#f9a8d4', 'pollen');
          VG.ui.updateHUD();
        }
        if (o.y > cfg.WORLD_H) state.organisms.splice(i, 1);
      } else if (o.kind === 'dragonfly') {
        o.x += o.vx * dt;
        for (let j = state.bricks.length - 1; j >= 0; j--) {
          const br = state.bricks[j];
          if (br.type !== 'granite' && o.x > br.x && o.x < br.x + br.w && o.y > br.y - 6 && o.y < br.y + br.h + 6) {
            VG.effects.damageBrick(br, j, true);
          }
        }
        if (o.x < -30 || o.x > cfg.WORLD_W + 30) state.organisms.splice(i, 1);
      }
    }
  }

  function stepBallSubstep(b, stepDt, targetSpd) {
    const prevX = b.x;
    b.x += b.vx * stepDt;
    b.y += b.vy * stepDt;

    // Arena walls
    if (b.x - b.radius <= 0) { b.x = b.radius; b.vx = Math.abs(b.vx); audio.woodTap(); }
    else if (b.x + b.radius >= cfg.WORLD_W) { b.x = cfg.WORLD_W - b.radius; b.vx = -Math.abs(b.vx); audio.woodTap(); }
    if (b.y - b.radius <= 0) { b.y = b.radius; b.vy = Math.abs(b.vy); audio.woodTap(); }

    // Living Bramble safety vine
    if (state.brambleHits > 0 && b.vy > 0 && b.y + b.radius >= cfg.WORLD_H - 10) {
      b.y = cfg.WORLD_H - 10 - b.radius;
      b.vy = -Math.abs(b.vy);
      state.brambleHits -= 1;
      audio.waterDrop();
      VG.effects.spawnRing(b.x, cfg.WORLD_H - 10, '#4ade80', 46);
    }

    if (b.y - b.radius > cfg.WORLD_H + 12) return true; // Ball lost

    // Paddle collision + Wind English + Sunstrike Sweet-Spot
    const p = state.paddle;
    if (b.vy > 0 && b.y + b.radius >= p.y && b.y - b.radius <= p.y + p.h && b.x + b.radius >= p.x && b.x - b.radius <= p.x + p.w) {
      const hitPos = Math.max(-1, Math.min(1, (b.x - (p.x + p.w / 2)) / (p.w / 2)));
      const bounceAng = hitPos * (64 * Math.PI / 180);
      const english = Math.max(-110, Math.min(110, p.vx * 0.16));
      b.vx = Math.sin(bounceAng) * targetSpd + english;
      b.vy = -Math.cos(bounceAng) * targetSpd;
      b.y = p.y - b.radius - 0.5;
      p.glowTimer = 0.3;

      if (Math.abs(hitPos) < 0.22) {
        b.sunstrikeTimer = 2.0;
        audio.sunstrike();
        VG.effects.spawnRing(b.x, p.y, '#fde047', 48);
        VG.effects.spawnParticles(b.x, p.y, 10, '#fde047', 'pollen');
        VG.effects.addEssence(6);
      } else {
        audio.waterDrop();
        VG.effects.spawnRing(b.x, p.y, '#4ade80', 36);
      }
      VG.ui.updateHUD();
    }

    // Moving Driftwood Platforms
    for (let pi = 0; pi < state.platforms.length; pi++) {
      const pl = state.platforms[pi];
      if (b.x + b.radius > pl.x && b.x - b.radius < pl.x + pl.w && b.y + b.radius > pl.y && b.y - b.radius < pl.y + pl.h) {
        const hitSide = prevX + b.radius <= pl.x || prevX - b.radius >= pl.x + pl.w;
        if (hitSide) b.vx = -b.vx;
        else b.vy = -b.vy;
        audio.ironbark();
        VG.effects.spawnParticles(b.x, b.y, 5, '#b45309', 'leaf');
      }
    }

    // Circular Thorn Bumpers
    for (let k = 0; k < state.bumpers.length; k++) {
      const bm = state.bumpers[k];
      const dx = b.x - bm.x;
      const dy = b.y - bm.y;
      const d = Math.hypot(dx, dy);
      if (d < b.radius + bm.r) {
        const nx = dx / (d || 1);
        const ny = dy / (d || 1);
        b.x = bm.x + nx * (b.radius + bm.r + 1);
        b.y = bm.y + ny * (b.radius + bm.r + 1);
        b.vx = nx * targetSpd * 1.15;
        b.vy = ny * targetSpd * 1.15;
        bm.hitAnim = 1.0;
        state.score += Math.floor(75 * state.momentum);
        VG.effects.addEssence(4);
        audio.bumper();
        VG.effects.spawnRing(bm.x, bm.y, '#a3e635', 45);
        VG.ui.updateHUD();
      }
    }

    // Paired Dewdrop Portals
    if (b.portalCooldown <= 0) {
      for (let k = 0; k < state.portals.length; k++) {
        const pt = state.portals[k];
        const pairs = [[pt.ax, pt.ay, pt.bx, pt.by], [pt.bx, pt.by, pt.ax, pt.ay]];
        let warped = false;
        for (let end = 0; end < pairs.length; end++) {
          const [sx, sy, tx, ty] = pairs[end];
          if (Math.hypot(b.x - sx, b.y - sy) < pt.r) {
            b.x = tx;
            b.y = ty;
            b.portalCooldown = 0.55;
            audio.portal();
            VG.effects.spawnRing(sx, sy, '#2dd4bf', 40);
            VG.effects.spawnRing(tx, ty, '#2dd4bf', 50);
            warped = true;
            break;
          }
        }
        if (warped) break;
      }
    }

    // Bricks
    for (let i = state.bricks.length - 1; i >= 0; i--) {
      const br = state.bricks[i];
      if (b.x + b.radius > br.x && b.x - b.radius < br.x + br.w && b.y + b.radius > br.y && b.y - b.radius < br.y + br.h) {
        const isSolar = state.solarTimer > 0;
        const destroyed = VG.effects.damageBrick(br, i, false, isSolar);
        if (!(isSolar && destroyed && br.type === 'moss')) {
          const hitSide = prevX + b.radius <= br.x || prevX - b.radius >= br.x + br.w;
          if (hitSide) b.vx = -b.vx;
          else b.vy = -b.vy;
        }
        break;
      }
    }

    return false;
  }

  function update(dt) {
    state.time += dt;
    updateAmbientAndEffects(dt);

    if (state.mode !== 'PLAYING' && state.mode !== 'READY') return;

    // Dew Focus Slow-Mo factor (ball & hazards slow by 45%, paddle stays 100% agile)
    const simScale = state.focusTimer > 0 ? 0.55 : 1.0;
    const simDt = dt * simScale;

    updatePaddleAndTimers(dt);
    updateWorldObstacles(dt, simDt);
    updateOrganisms(simDt);

    if (state.mode === 'READY') {
      if (state.balls[0]) {
        state.balls[0].x = state.paddle.x + state.paddle.w / 2;
        state.balls[0].y = state.paddle.y - cfg.BALL_RADIUS - 2;
      }
      return;
    }

    // Sub-stepped ball simulation (prevents tunneling at high momentum)
    for (let bi = state.balls.length - 1; bi >= 0; bi--) {
      const b = state.balls[bi];
      if (b.portalCooldown > 0) b.portalCooldown = Math.max(0, b.portalCooldown - dt);
      if (b.sunstrikeTimer > 0) b.sunstrikeTimer = Math.max(0, b.sunstrikeTimer - dt);

      b.trail.push({ x: b.x, y: b.y });
      const maxTrail = Math.min(20, Math.floor(10 + state.momentum * 6));
      while (b.trail.length > maxTrail) b.trail.shift();

      const targetSpd = b.baseSpeed * state.momentum * (b.sunstrikeTimer > 0 ? 1.12 : 1.0);
      const curSpd = Math.hypot(b.vx, b.vy) || targetSpd;
      b.vx = (b.vx / curSpd) * targetSpd;
      b.vy = (b.vy / curSpd) * targetSpd;

      for (let wi = 0; wi < state.winds.length; wi++) {
        const w = state.winds[wi];
        if (b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h) {
          b.vx += w.fx * simDt;
          b.vy += w.fy * simDt;
        }
      }

      const dist = Math.hypot(b.vx * simDt, b.vy * simDt);
      const steps = Math.max(1, Math.ceil(dist / (b.radius * 0.45)));
      const stepDt = simDt / steps;
      let lost = false;

      for (let s = 0; s < steps; s++) {
        if (stepBallSubstep(b, stepDt, targetSpd)) {
          lost = true;
          break;
        }
      }

      if (lost) state.balls.splice(bi, 1);
    }

    if (state.balls.length === 0) {
      state.lives -= 1;
      audio.lifeLost();
      VG.effects.triggerCanopyFlash('#f43f5e', 0.24);
      VG.effects.triggerShake(6, 0.16);
      VG.ui.updateHUD();
      if (state.lives <= 0) VG.ui.triggerGameOver();
      else VG.ui.resetBallOnPaddle();
      return;
    }

    const remainingBreakable = state.bricks.some((b) => b.type !== 'granite');
    if (!remainingBreakable) VG.ui.advanceLevel();
  }

  VG.physics = {
    update,
    updateOrganisms
  };
})(window.VerdantGrove = window.VerdantGrove || {});
