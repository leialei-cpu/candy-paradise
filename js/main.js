/**
 * 入口：画布缩放、输入映射、rAF 主循环、接入 Game
 */

import { Game } from './game.js';

const canvas = document.getElementById('game');
if (!canvas) {
  throw new Error('找不到 #game canvas');
}

const game = new Game(canvas);

/** 键盘输入状态 */
function createInput() {
  const down = new Set();
  let jumpPressed = false;
  let restartPressed = false;
  let pausePressed = false;

  const codeMap = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'jump',
    Space: 'jump',
    KeyA: 'left',
    KeyD: 'right',
    KeyW: 'jump',
    KeyR: 'restart',
    Escape: 'pause',
    KeyP: 'pause',
  };

  window.addEventListener('keydown', (e) => {
    // Enter 在菜单里也当「开始」
    if (e.code === 'Enter') {
      e.preventDefault();
      if (!down.has('jump')) jumpPressed = true;
      down.add('jump');
      return;
    }
    const action = codeMap[e.code];
    if (!action) return;
    if (['Space', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (!down.has(action)) {
      if (action === 'jump') jumpPressed = true;
      if (action === 'restart') restartPressed = true;
      if (action === 'pause') pausePressed = true;
    }
    down.add(action);
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Enter') {
      down.delete('jump');
      return;
    }
    const action = codeMap[e.code];
    if (!action) return;
    down.delete(action);
  });

  // 点击画布时抢回焦点，保证方向键能用
  canvas.setAttribute('tabindex', '0');
  canvas.addEventListener('pointerdown', () => {
    canvas.focus({ preventScroll: true });
  });

  // 失焦清键，避免粘滞
  window.addEventListener('blur', () => {
    down.clear();
  });

  return {
    get left() {
      return down.has('left');
    },
    get right() {
      return down.has('right');
    },
    get jump() {
      return down.has('jump');
    },
    get jumpPressed() {
      return jumpPressed;
    },
    consumeJumpPress() {
      const v = jumpPressed;
      jumpPressed = false;
      return v;
    },
    consumeRestart() {
      const v = restartPressed;
      restartPressed = false;
      return v;
    },
    consumePause() {
      const v = pausePressed;
      pausePressed = false;
      return v;
    },
    /** 每帧末尾清除边沿触发（jumpPressed 由 Game/Player 读后清） */
    endFrame() {
      jumpPressed = false;
    },
  };
}

const input = createInput();
game.setInput(input);

function resize() {
  const wrap = canvas.parentElement;
  if (!wrap) return;
  const rect = wrap.getBoundingClientRect();
  // 内部分辨率保持 16:9 逻辑像素，CSS 拉伸
  const cssW = Math.max(320, Math.floor(rect.width));
  const cssH = Math.max(180, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // 逻辑尺寸（物理模拟用）
  const logicW = 960;
  const logicH = Math.round(logicW * (cssH / cssW));
  const h = Math.max(400, Math.min(720, logicH));

  canvas.width = Math.floor(logicW * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  game.resize(logicW, h);
}

resize();
window.addEventListener('resize', resize);

let last = performance.now();
const MAX_DT = 1 / 20;

function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > MAX_DT) dt = MAX_DT;

  // jumpPressed 本帧有效；Player 读取后 endFrame 清除
  game.update(dt);
  game.draw();
  input.endFrame();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

export { game };
