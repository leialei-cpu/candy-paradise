/**
 * Level 1 — 糖霜草地 (tutorial)
 * Gentle gaps, few patrols, clear goal. Macaron pink / mint / lemon platforms.
 */
export default {
  id: 1,
  name: '糖霜草地',
  width: 3000,
  height: 720,
  playerStart: { x: 80, y: 584 },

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

    // 浮台高度按「单跳可上」设计（地面顶 y=620，单跳约 180px）
    { x: 280, y: 520, w: 150, h: 28, color: '#F5C6D0' },
    { x: 500, y: 450, w: 130, h: 28, color: '#A8D8C8' },
    { x: 880, y: 520, w: 160, h: 28, color: '#F5E6A3' },
    { x: 1260, y: 460, w: 140, h: 28, color: '#F7B6C8' },
    { x: 1500, y: 390, w: 120, h: 28, color: '#B8E6D0' },
    { x: 1880, y: 500, w: 150, h: 28, color: '#F9E79F' },
    { x: 2280, y: 440, w: 140, h: 28, color: '#F5C6D0' },
    { x: 2520, y: 500, w: 180, h: 28, color: '#A8D8C8' },
  ],

  coins: [
    { x: 330, y: 470 },
    { x: 540, y: 400 },
    { x: 750, y: 560 },
    { x: 940, y: 470 },
    { x: 1310, y: 410 },
    { x: 1540, y: 340 },
    { x: 1780, y: 560 },
    { x: 1930, y: 450 },
    { x: 2320, y: 390 },
    { x: 2580, y: 450 },
    { x: 2750, y: 560 },
  ],

  // Soft-candy patrols — short ranges, slow
  enemies: [
    { x: 720, y: 580, w: 40, h: 40, minX: 640, maxX: 980, speed: 42 },
    { x: 1400, y: 580, w: 40, h: 40, minX: 1220, maxX: 1520, speed: 48 },
    { x: 2400, y: 580, w: 42, h: 42, minX: 2200, maxX: 2680, speed: 45 },
  ],

  // One gentle spike cluster near mid — teaches hazard without being mean
  spikes: [
    { x: 1780, y: 600, w: 48, h: 20 },
  ],

  // Candy door / goal near end
  goal: { x: 2850, y: 520, w: 56, h: 100 },
};
