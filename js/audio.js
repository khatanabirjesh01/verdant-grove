/**
 * Procedural organic Web Audio API soundscape.
 */
(function (VG) {
  'use strict';

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
  let audioCtx = null;
  let muted = false;

  function init() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) {}
  }

  function playTone(freq, dur, type, vol, slideTo, delay = 0) {
    if (muted || !audioCtx) return;
    try {
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function playChord(freqs, dur, vol, stepDelay, slideMult = null) {
    freqs.forEach((f, i) => playTone(f, dur, 'sine', vol, slideMult ? f * slideMult : null, i * stepDelay));
  }

  VG.audio = {
    init,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    marimba(combo = 0) {
      const f = PENTATONIC[Math.min(PENTATONIC.length - 1, combo % PENTATONIC.length)];
      playTone(f, 0.15, 'sine', 0.1, f * 0.99);
      playTone(f * 2, 0.05, 'triangle', 0.03, f * 1.98);
    },
    ironbark() {
      playTone(165, 0.12, 'triangle', 0.12, 95);
      playTone(250, 0.06, 'sine', 0.05, 180);
    },
    granite() {
      playTone(420, 0.05, 'square', 0.04, 310);
      playTone(880, 0.04, 'triangle', 0.04, 620);
    },
    bumper() {
      playTone(380, 0.14, 'sine', 0.11, 740);
    },
    waterDrop() {
      playTone(340, 0.11, 'sine', 0.1, 610);
    },
    sunstrike() {
      playTone(587.33, 0.18, 'sine', 0.11, 880);
      playTone(1174.66, 0.14, 'triangle', 0.05, 1567.98, 0.03);
    },
    portal() {
      playChord([523.25, 783.99, 1046.5, 1318.51], 0.2, 0.055, 0.03, 1.05);
    },
    spell() {
      playChord([523.25, 659.25, 783.99, 1046.5, 1318.51], 0.26, 0.065, 0.04);
    },
    focusStart() {
      playTone(440, 0.45, 'sine', 0.09, 220);
      playTone(659.25, 0.4, 'sine', 0.05, 329.63, 0.05);
    },
    hazardHit() {
      playTone(210, 0.2, 'sawtooth', 0.07, 90);
    },
    woodTap() {
      playTone(220, 0.05, 'triangle', 0.05, 180);
    },
    lifeLost() {
      playTone(300, 0.35, 'sine', 0.09, 130);
    },
    levelClear() {
      playChord([392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51], 0.42, 0.075, 0.065);
    }
  };
})(window.VerdantGrove = window.VerdantGrove || {});
