/**
 * Level 2 — 焦糖峡谷 (harder)
 * Wider pits, more patrols, spike placements. Still short & fair.
 * Richer candy palette (caramel, berry, grape, chocolate).
 */
export default {
  id: 2,
  name: '焦糖峡谷',
  width: 3400,
  height: 720,
  playerStart: { x: 70, y: 584 },

  platforms: [
    // Ground with wider chocolate pits
    { x: 0, y: 620, w: 400, h: 100, color: '#E8A87C' },       // caramel
    // gap ~140
    { x: 540, y: 620, w: 320, h: 100, color: '#C77DFF' },      // grape
    // gap ~160
    { x: 1020, y: 620, w: 280, h: 100, color: '#FF6B9D' },     // berry
    // gap ~150
    { x: 1450, y: 620, w: 360, h: 100, color: '#8B5E3C' },     // chocolate
    // gap ~170
    { x: 1980, y: 620, w: 300, h: 100, color: '#E8A87C' },
    // gap ~140
    { x: 2420, y: 620, w: 260, h: 100, color: '#C77DFF' },
    // final stretch
    { x: 2820, y: 620, w: 580, h: 100, color: '#FF6B9D' },

    // 浮台阶梯更缓，单跳/二段跳都能跟上
    { x: 420, y: 530, w: 120, h: 26, color: '#F4A261' },
    { x: 680, y: 470, w: 120, h: 26, color: '#E0AAFF' },
    { x: 900, y: 410, w: 110, h: 26, color: '#FF8FAB' },
    { x: 1160, y: 500, w: 120, h: 26, color: '#D4A574' },
    { x: 1360, y: 430, w: 110, h: 26, color: '#F4A261' },
    { x: 1660, y: 510, w: 130, h: 26, color: '#E0AAFF' },
    { x: 1860, y: 440, w: 120, h: 26, color: '#FF8FAB' },
    { x: 2120, y: 520, w: 120, h: 26, color: '#D4A574' },
    { x: 2320, y: 450, w: 110, h: 26, color: '#F4A261' },
    { x: 2560, y: 500, w: 130, h: 26, color: '#E0AAFF' },
    { x: 2980, y: 500, w: 150, h: 26, color: '#FF8FAB' },
    // 高处糖豆：需要二段跳
    { x: 1600, y: 340, w: 90, h: 24, color: '#C77DFF' },
  ],

  coins: [
    { x: 200, y: 560 },
    { x: 460, y: 480 },
    { x: 720, y: 420 },
    { x: 940, y: 360 },
    { x: 1100, y: 560 },
    { x: 1200, y: 450 },
    { x: 1400, y: 380 },
    { x: 1630, y: 290 },
    { x: 1720, y: 460 },
    { x: 1900, y: 390 },
    { x: 2100, y: 560 },
    { x: 2160, y: 470 },
    { x: 2360, y: 400 },
    { x: 2600, y: 450 },
    { x: 3030, y: 450 },
    { x: 3200, y: 560 },
  ],

  enemies: [
    { x: 200, y: 578, w: 42, h: 42, minX: 40, maxX: 340, speed: 52 },
    { x: 620, y: 578, w: 40, h: 40, minX: 560, maxX: 820, speed: 58 },
    { x: 1120, y: 578, w: 42, h: 42, minX: 1040, maxX: 1260, speed: 55 },
    { x: 1580, y: 578, w: 44, h: 44, minX: 1480, maxX: 1760, speed: 62 },
    { x: 2080, y: 578, w: 42, h: 42, minX: 2000, maxX: 2240, speed: 65 },
    { x: 2520, y: 578, w: 40, h: 40, minX: 2440, maxX: 2640, speed: 58 },
    // floating platform patrol
    { x: 1680, y: 474, w: 36, h: 36, minX: 1660, maxX: 1760, speed: 38 },
  ],

  spikes: [
    { x: 300, y: 600, w: 56, h: 20 },
    { x: 1180, y: 600, w: 48, h: 20 },
    { x: 1600, y: 600, w: 64, h: 20 },
    { x: 2100, y: 600, w: 48, h: 20 },
    // on floats
    { x: 920, y: 390, w: 40, h: 20 },
    { x: 2340, y: 430, w: 40, h: 20 },
  ],

  goal: { x: 3250, y: 520, w: 56, h: 100 },
};
