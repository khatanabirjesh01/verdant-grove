# Verdant Grove: Deep Canopy

A botanical-themed HTML5 Canvas arcade brick-breaker game with procedural Web Audio soundscapes, 10 handcrafted forest sanctums, Endless Ascension, and zero external dependencies.

**[Play Online via GitHub Pages](https://khatanabirjesh01.github.io/verdant-grove/)**

> **Note on playing on GitHub:** GitHub disables JavaScript and `<canvas>` execution inside repository code pages and README previews. Use the **GitHub Pages** link above to play directly in your browser, or run `index.html` locally.

---

## Features

- **10 Handcrafted Canopy Stages & Endless Ascension** across 6 forest biomes (`Sunlit Glade`, `Mossy Ravine`, `Amber Canopy`, `Twilight Hollow`, `Bioluminescent Grove`, `Ancient Heartwood`). Clearing Stage 10 loops into higher Ascension tiers with faster orbs, faster Driftwood platforms, and tougher Ironbark.
- **3 Difficulty Tiers:** `Grove` (1.0x speed, balanced), `Wild` (1.22x speed, 1.35x score), and `Apex` (1.42x speed, 1.75x score).
- **Dew Focus (Slow-Mo):** Charge Essence to 100% by shattering blocks, hitting bumpers, or collecting Butterfly pollen, then trigger 3.5 seconds of slow-motion (`0.55x` simulation speed while keeping the paddle at full agility).
- **Rally Momentum, Wind English & Sunstrike:** Consecutive hits ramp ball speed up to `1.85x`. Moving the paddle adds lateral spin ("Wind English"), and center-paddle hits trigger a golden **Sunstrike** boost.
- **Botanical Bricks, Organisms & Hazards:**
  - **Moss / Thick Moss / Ironbark / Granite Monoliths** (indestructible except via Solar Bloom or Spore Pods)
  - **Spore Pods** (3×3 blast), **Root Cores** (sprout new moss), **Firefly Hives** (homing fireflies), **Blossom Cocoons** (Essence-granting butterflies), **Dragonfly Reeds** (horizontal row slice)
  - **Thorn Bumpers**, **Moving Driftwood Platforms**, **Dewdrop Portals**, and **Gale Wind Zones**
  - **Spell Seeds** (`Living Bramble` safety vine, `Solar Bloom`, `Mycelium Split` multiball, `Overgrowth` wide paddle) and **Thorn-Bur** shrinking hazards
- **Procedural Web Audio Soundscape:** Pentatonic marimba combos, water drops, portal chimes, and toggleable SFX (`SFX: ON/OFF`), plus automatic `localStorage` best-score saving.

---

## Controls

| Action | Input |
| --- | --- |
| Move Paddle | Mouse, Touch drag, `←` / `→`, or `A` / `D` |
| Launch Orb | Left-Click, Tap, or `Space` |
| Dew Focus (Slow-Mo at 100% Essence) | `Space`, `Shift`, Right-Click, or HUD `FOCUS` button |
| Pause / Resume | `P`, `Esc`, or HUD `PAUSE` button |

---

## Project Structure

```text
verdant-grove/
├── index.html          # Game shell, HUD, and modal overlays
├── css/
│   └── styles.css      # Botanical Glass design tokens, layout, and responsive styles
├── js/
│   ├── config.js       # Constants, difficulty tiers, biomes, and 10 stage layouts
│   ├── audio.js        # Procedural Web Audio API sound effects (NatureAudio)
│   ├── state.js        # DOM references, game state, viewport metrics, and helpers
│   ├── effects.js      # Particles, rings, callouts, spell drops, and brick damage
│   ├── ui.js           # HUD updates, stage grid, overlays, and mode transitions
│   ├── physics.js      # Sub-stepped physics, collisions, wind/portals, and organisms
│   ├── renderer.js     # Canvas 2D rendering and DPR-aware viewport scaling
│   └── main.js         # Input listeners, animation loop, and bootstrap
├── .nojekyll           # Serves static files directly on GitHub Pages
└── README.md
```

---

## Playing Locally

No build step or package manager is required.

- **Option 1 (Direct):** Open `index.html` directly in any modern browser.
- **Option 2 (Local HTTP server):**
  ```bash
  python3 -m http.server 8080
  ```
  Then open `http://localhost:8080/` in your browser.
