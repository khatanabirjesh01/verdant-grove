/**
 * Visual effects, spell drops, Thorn-Bur hazards, living organism triggers, and brick damage.
 */
(function (VG) {
  'use strict';

  const cfg = VG.config;
  const audio = VG.audio;
  const state = VG.state;
  const helpers = VG.helpers;

  function addCallout(x, y, text, color = '#f6d860') {
    state.callouts.push({ x, y, text, color, life: 1.3, maxLife: 1.3 });
  }

  function spawnRing(x, y, color = '#4ade80', maxR = 55) {
    state.rings.push({ x, y, r: 8, maxR, color, life: 0.4, maxLife: 0.4 });
  }

  function spawnParticles(x, y, count = 10, color = '#4ade80', kind = 'leaf') {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 175;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: kind === 'pollen' ? 2.5 + Math.random() * 3 : 4 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 7,
        color,
        kind,
        life: 0.45 + Math.random() * 0.5,
        maxLife: 0.95
      });
    }
  }

  function triggerShake(mag = 3.5, dur = 0.08) {
    state.shakeMag = Math.max(state.shakeMag, mag);
    state.shakeTime = Math.max(state.shakeTime, dur);
  }

  function triggerCanopyFlash(color = '#4ade80', alpha = 0.16) {
    state.canopyFlashColor = color;
    state.canopyFlash = Math.max(state.canopyFlash, alpha);
  }

  function addEssence(amt) {
    if (state.focusTimer > 0) return;
    state.essence = Math.min(100, state.essence + amt);
  }

  function maybeSpawnDrop(x, y, brickType) {
    const diff = cfg.DIFFICULTIES[state.difficulty];
    // Ironbark can drop crimson Thorn-Bur hazards
    if (brickType === 'ironbark' && Math.random() < diff.hazardChance) {
      state.drops.push({ x, y, vy: 155, kind: 'thorn', r: 10 });
      return;
    }
    // Chance to drop glowing Botanical Spell Seeds
    if (Math.random() < 0.16) {
      const spells = ['bramble', 'solar', 'split', 'overgrowth'];
      const kind = spells[Math.floor(Math.random() * spells.length)];
      state.drops.push({ x, y, vy: 125, kind, r: 11 });
    }
  }

  function applyDrop(d) {
    const cx = state.paddle.x + state.paddle.w / 2;
    if (d.kind === 'thorn') {
      audio.hazardHit();
      state.thornPenaltyTimer = 6.0;
      state.overgrowthTimer = 0;
      state.paddle.targetW = cfg.PADDLE_NARROW_W;
      addCallout(cx, state.paddle.y - 16, 'THORN-BUR! PADDLE SHRUNK', '#fb7185');
      triggerShake(5, 0.14);
      spawnParticles(d.x, d.y, 12, '#f43f5e', 'pollen');
      return;
    }

    audio.spell();
    if (d.kind === 'bramble') {
      state.brambleHits = 2;
      addCallout(cx, state.paddle.y - 16, 'LIVING BRAMBLE (2 BOUNCES)', '#4ade80');
      triggerCanopyFlash('#4ade80', 0.2);
    } else if (d.kind === 'solar') {
      state.solarTimer = 8.0;
      addCallout(cx, state.paddle.y - 16, 'SOLAR BLOOM • PIERCE GRANITE!', '#fde047');
      triggerCanopyFlash('#fde047', 0.24);
    } else if (d.kind === 'split') {
      addCallout(cx, state.paddle.y - 16, 'MYCELIUM SPLIT!', '#34d399');
      if (state.balls.length < 5 && state.balls[0]) {
        const src = state.balls[0];
        const ang = Math.atan2(src.vy, src.vx);
        const spd = Math.hypot(src.vx, src.vy) || src.baseSpeed;
        [-0.32, 0.32].forEach((off) => {
          if (state.balls.length < 5) {
            state.balls.push(helpers.createBall(src.x, src.y, Math.cos(ang + off) * spd, Math.sin(ang + off) * spd));
          }
        });
      }
    } else if (d.kind === 'overgrowth') {
      state.overgrowthTimer = 11.0;
      state.thornPenaltyTimer = 0;
      state.paddle.targetW = cfg.PADDLE_WIDE_W;
      addCallout(cx, state.paddle.y - 16, 'OVERGROWTH!', '#a3e635');
      spawnParticles(cx, state.paddle.y, 14, '#f9a8d4', 'petal');
    }
  }

  function triggerSpecialBrick(brick) {
    const cx = brick.x + brick.w / 2;
    const cy = brick.y + brick.h / 2;

    if (brick.type === 'spore') {
      audio.spell();
      addCallout(cx, cy - 6, 'SPORE BLAST!', '#34d399');
      triggerShake(5.5, 0.14);
      spawnRing(cx, cy, '#34d399', 120);
      spawnParticles(cx, cy, 22, '#34d399', 'pollen');
      // 3x3 explosive radius (even cracks Granite!)
      for (let i = state.bricks.length - 1; i >= 0; i--) {
        const other = state.bricks[i];
        if (other === brick) continue;
        if (Math.hypot(other.x + other.w / 2 - cx, other.y + other.h / 2 - cy) <= 108) {
          damageBrick(other, i, true, true);
        }
      }
    } else if (brick.type === 'firefly') {
      audio.spell();
      addCallout(cx, cy - 6, 'FIREFLIES!', '#f6d860');
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI * 2 * i) / 3 + Math.random() * 0.4;
        state.organisms.push({
          kind: 'firefly',
          x: cx,
          y: cy,
          vx: Math.cos(a) * 160,
          vy: Math.sin(a) * 160,
          life: 4.5,
          phase: Math.random() * 6,
          trail: []
        });
      }
    } else if (brick.type === 'blossom') {
      audio.spell();
      addCallout(cx, cy - 6, 'ESSENCE BUTTERFLIES!', '#f9a8d4');
      for (let i = 0; i < 2; i++) {
        state.organisms.push({
          kind: 'butterfly',
          x: cx,
          y: cy,
          vx: (Math.random() - 0.5) * 130,
          vy: 50 + Math.random() * 40,
          life: 5.0,
          phase: Math.random() * 6,
          pollenTimer: 0
        });
      }
    } else if (brick.type === 'dragonfly') {
      audio.spell();
      addCallout(cx, cy - 6, 'DRAGONFLY SLICE!', '#2dd4bf');
      [-1, 1].forEach((dir) => {
        state.organisms.push({
          kind: 'dragonfly',
          x: cx,
          y: cy,
          vx: dir * 500,
          vy: 0,
          life: 2.0,
          phase: Math.random() * 6
        });
      });
    }
  }

  function damageBrick(brick, idx, fromSpell = false, canBreakGranite = false) {
    const cx = brick.x + brick.w / 2;
    const cy = brick.y + brick.h / 2;

    if (brick.type === 'granite' && !canBreakGranite) {
      if (!fromSpell) {
        audio.granite();
        spawnParticles(cx, cy, 5, '#94a3b8', 'pollen');
      }
      return false;
    }

    brick.hits = brick.type === 'granite' ? 0 : brick.hits - 1;
    const mult = cfg.DIFFICULTIES[state.difficulty].scoreMult * state.momentum;

    if (brick.hits <= 0) {
      state.bricks.splice(idx, 1);
      state.score += Math.floor((brick.points + state.combo * 15) * mult);
      helpers.saveBest();
      addEssence(brick.type === 'ironbark' ? 8 : 4);

      if (!fromSpell) {
        state.combo += 1;
        state.momentum = Math.min(1.85, state.momentum + 0.045);
        audio.marimba(state.combo);
        triggerShake(2.6, 0.06);
      }

      spawnRing(cx, cy, brick.type === 'granite' ? '#fde047' : '#86efac', 42);
      spawnParticles(cx, cy, 10, brick.type === 'ironbark' ? '#b45309' : '#4ade80', 'leaf');
      maybeSpawnDrop(cx, cy, brick.type);
      if (brick.type === 'spore' || brick.type === 'firefly' || brick.type === 'blossom' || brick.type === 'dragonfly') {
        triggerSpecialBrick(brick);
      }
      VG.ui.updateHUD();
      return true;
    }

    state.score += Math.floor(55 * mult);
    helpers.saveBest();
    addEssence(2);
    if (!fromSpell) {
      state.combo += 1;
      state.momentum = Math.min(1.85, state.momentum + 0.025);
      if (brick.type === 'ironbark') audio.ironbark();
      else audio.marimba(state.combo);
      triggerShake(1.8, 0.04);
    }
    spawnParticles(cx, cy, 6, '#d97706', 'leaf');
    VG.ui.updateHUD();
    return false;
  }

  VG.effects = {
    addCallout,
    spawnRing,
    spawnParticles,
    triggerShake,
    triggerCanopyFlash,
    addEssence,
    maybeSpawnDrop,
    applyDrop,
    triggerSpecialBrick,
    damageBrick
  };
})(window.VerdantGrove = window.VerdantGrove || {});
