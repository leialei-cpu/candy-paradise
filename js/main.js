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
  let jumpPressCount = 0;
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

  function noteJumpPress() {
    // 连点排队，避免同一帧被吞掉
    jumpPressCount += 1;
  }

  window.addEventListener('keydown', (e) => {
    // 忽略系统按键重复，只认真正的按下
    if (e.repeat) return;

    if (e.code === 'Enter') {
      e.preventDefault();
      noteJumpPress();
      down.add('jump');
      return;
    }
    const action = codeMap[e.code];
    if (!action) return;
    if (['Space', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (action === 'jump') noteJumpPress();
    else if (!down.has(action)) {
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

  canvas.setAttribute('tabindex', '0');
  canvas.addEventListener('pointerdown', () => {
    canvas.focus({ preventScroll: true });
  });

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
      return jumpPressCount > 0;
    },
    consumeJumpPress() {
      if (jumpPressCount <= 0) return false;
      jumpPressCount -= 1;
      return true;
    },
    consumeJumpPresses() {
      const n = jumpPressCount;
      jumpPressCount = 0;
      return n;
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
    endFrame() {
      // 跳跃计数由 consumeJumpPresses 消化，这里不再强清，避免吞输入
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
