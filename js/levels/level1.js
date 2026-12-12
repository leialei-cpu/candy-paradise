/**
 * Level 1 — 糖霜草地 (tutorial)
 * Gentle gaps, few patrols, clear goal. Macaron pink / mint / lemon platforms.
 */
export default {
  id: 1,
  name: '糖霜草地',
  width: 3000,
  height: 720,
  playerStart: { x: 80, y: 480 },

  // Continuous chocolate-cookie ground with gentle gaps (pits)
  platforms: [
    // Ground segments (y=620, h=100 → floor top at 620)
    { x: 0, y: 620, w: 520, h: 100, color: '#F7B6C8' },      // pink macaron
    // gap ~80 (gentle)
    { x: 600, y: 620, w: 480, h: 100, color: '#B8E6D0' },     // mint
    // gap ~90
    { x: 1170, y: 620, w: 420, h: 100, color: '#F9E79F' },    // lemon
    // gap ~100
    { x: 1690, y: 620, w: 380, h: 100, color: '#F7B6C8' },
    // gap ~90
    { x: 2160, y: 620, w: 840, h: 100, color: '#B8E6D0' },

    // Floating platforms — teach jump height / timing
    { x: 280, y: 480, w: 140, h: 28, color: '#F5C6D0' },
    { x: 520, y: 400, w: 120, h: 28, color: '#A8D8C8' },
    { x: 900, y: 500, w: 160, h: 28, color: '#F5E6A3' },
    { x: 1280, y: 420, w: 130, h: 28, color: '#F7B6C8' },
    { x: 1520, y: 340, w: 110, h: 28, color: '#B8E6D0' },
    { x: 1900, y: 480, w: 150, h: 28, color: '#F9E79F' },
    { x: 2300, y: 400, w: 140, h: 28, color: '#F5C6D0' },
    { x: 2550, y: 480, w: 180, h: 28, color: '#A8D8C8' },
  ],

  coins: [
    { x: 320, y: 430 },
    { x: 560, y: 350 },
    { x: 750, y: 560 },
    { x: 960, y: 440 },
    { x: 1320, y: 370 },
    { x: 1560, y: 290 },
    { x: 1780, y: 560 },
    { x: 1940, y: 420 },
    { x: 2340, y: 340 },
    { x: 2600, y: 420 },
    { x: 2750, y: 560 },
  ],

  // Soft-candy patrols — short ranges, slow
  enemies: [
    { x: 720, y: 580, w: 40, h: 40, minX: 640, maxX: 980, speed: 60 },
    { x: 1400, y: 580, w: 40, h: 40, minX: 1220, maxX: 1520, speed: 70 },
    { x: 2400, y: 580, w: 42, h: 42, minX: 2200, maxX: 2680, speed: 65 },
  ],

  // One gentle spike cluster near mid — teaches hazard without being mean
  spikes: [
    { x: 1780, y: 600, w: 48, h: 20 },
  ],

  // Candy door / goal near end
  goal: { x: 2850, y: 520, w: 56, h: 100 },
};
