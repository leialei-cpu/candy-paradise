/**
 * 轻量音效：Web Audio 合成，无需外部文件
 */

let ctx = null;
let enabled = true;
let unlocked = false;

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

/** 浏览器需用户手势后才能出声 */
export function unlockAudio() {
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume();
  unlocked = true;
}

export function setMuted(m) {
  enabled = !m;
}

function tone({
  freq = 440,
  freqEnd = null,
  dur = 0.12,
  type = 'square',
  gain = 0.08,
  delay = 0,
}) {
  if (!enabled) return;
  const c = getCtx();
  if (!c || !unlocked) return;
  if (c.state === 'suspended') c.resume();

  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd != null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  jump() {
    tone({ freq: 420, freqEnd: 680, dur: 0.1, type: 'square', gain: 0.07 });
  },
  doubleJump() {
    tone({ freq: 520, freqEnd: 820, dur: 0.12, type: 'square', gain: 0.075 });
    tone({ freq: 780, freqEnd: 980, dur: 0.08, type: 'triangle', gain: 0.045, delay: 0.04 });
  },
  land() {
    tone({ freq: 180, freqEnd: 90, dur: 0.08, type: 'triangle', gain: 0.05 });
  },
  coin() {
    tone({ freq: 880, freqEnd: 1320, dur: 0.09, type: 'sine', gain: 0.06 });
    tone({ freq: 1320, freqEnd: 1760, dur: 0.08, type: 'sine', gain: 0.04, delay: 0.05 });
  },
  hurt() {
    tone({ freq: 220, freqEnd: 80, dur: 0.22, type: 'sawtooth', gain: 0.06 });
  },
  clear() {
    tone({ freq: 523, dur: 0.1, type: 'sine', gain: 0.06 });
    tone({ freq: 659, dur: 0.1, type: 'sine', gain: 0.06, delay: 0.1 });
    tone({ freq: 784, dur: 0.18, type: 'sine', gain: 0.07, delay: 0.2 });
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => {
      tone({ freq: f, dur: 0.14, type: 'sine', gain: 0.055, delay: i * 0.1 });
    });
  },
  start() {
    tone({ freq: 392, freqEnd: 523, dur: 0.12, type: 'triangle', gain: 0.05 });
  },
};

export default sfx;
