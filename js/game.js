/**
 * 游戏状态机：菜单 → 游玩 → 过关 → 胜利 / 失败
 * 3 命 · 分数 · 关卡加载
 */

import { Player } from './player.js';
import { Level } from './level.js';
import { renderFrame, ParticleSystem } from './render.js';
import {
  updateEntities,
  collidePlayerWithEntities,
  resetEntityState,
} from './entities.js';
import { unlockAudio, sfx } from './audio.js';
import level1 from './levels/level1.js';
import level2 from './levels/level2.js';

const LEVELS = [level1, level2];
const MAX_LIVES = 3;

const OVERLAY_IDS = {
  menu: 'overlay-start',
  paused: 'overlay-pause',
  levelClear: 'overlay-clear',
  victory: 'overlay-win',
  dead: 'overlay-fail',
};

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.viewW = canvas.width;
    this.viewH = canvas.height;

    this.state = 'menu';
    this.lives = MAX_LIVES;
    this.score = 0;
    this.levelIndex = 0;
    this.time = 0;

    this.level = null;
    this.player = new Player();
    this.particles = new ParticleSystem();
    this.input = null;

    this._bindUi();
    this._syncHud();
    this._showOverlay('menu');
  }

  setInput(inputMap) {
    this.input = inputMap;
  }

  resize(w, h) {
    this.viewW = w;
    this.viewH = h;
  }

  _bindUi() {
    const $ = (id) => document.getElementById(id);
    const withAudio = (fn) => () => {
      unlockAudio();
      fn();
    };
    $('btn-start')?.addEventListener('click', withAudio(() => this.startNewGame()));
    $('btn-resume')?.addEventListener('click', withAudio(() => this.resume()));
    $('btn-restart-pause')?.addEventListener('click', withAudio(() => this.restartLevel()));
    $('btn-next')?.addEventListener('click', withAudio(() => this.advanceAfterClear()));
    $('btn-again')?.addEventListener('click', withAudio(() => this.startNewGame()));
    $('btn-retry')?.addEventListener('click', withAudio(() => this.startNewGame()));
    window.addEventListener(
      'keydown',
      () => unlockAudio(),
      { once: true },
    );
  }

  _showOverlay(which) {
    for (const [key, id] of Object.entries(OVERLAY_IDS)) {
      const el = document.getElementById(id);
      if (!el) continue;
      const on = key === which;
      el.hidden = !on;
      el.classList.toggle('visible', on);
    }
  }

  _hideAllOverlays() {
    for (const id of Object.values(OVERLAY_IDS)) {
      const el = document.getElementById(id);
      if (!el) continue;
      el.hidden = true;
      el.classList.remove('visible');
    }
  }

  _syncHud() {
    const lives = document.getElementById('hud-lives');
    const score = document.getElementById('hud-score');
    const level = document.getElementById('hud-level');
    if (lives) lives.textContent = String(this.lives);
    if (score) score.textContent = String(this.score);
    if (level) {
      level.textContent = this.level ? this.level.name : '—';
    }
  }

  startNewGame() {
    unlockAudio();
    this.lives = MAX_LIVES;
    this.score = 0;
    this.levelIndex = 0;
    this.loadLevel(0);
    this.state = 'playing';
    this._hideAllOverlays();
    this._syncHud();
    sfx.start();
    const canvas = this.canvas;
    if (canvas) {
      canvas.tabIndex = 0;
      canvas.focus({ preventScroll: true });
    }
  }

  loadLevel(index) {
    const data = LEVELS[index];
    if (!data) return false;
    this.levelIndex = index;
    // 深拷贝，避免实体状态污染默认导出
    const clone = structuredClone
      ? structuredClone(data)
      : JSON.parse(JSON.stringify(data));
    this.level = new Level(clone);
    resetEntityState(this.level);
    const ps = this.level.playerStart;
    this.player.reset(ps.x, ps.y);
    this.player.invuln = 0;
    this.particles = new ParticleSystem();
    this.level.updateCamera(this.player, this.viewW, this.viewH);
    this._syncHud();
    return true;
  }

  restartLevel() {
    if (this.state === 'dead') {
      this.startNewGame();
      return;
    }
    // 重开本关：保留分数与生命，重置关卡实体
    this.loadLevel(this.levelIndex);
    this.state = 'playing';
    this._hideAllOverlays();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this._showOverlay('paused');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this._hideAllOverlays();
  }

  togglePause() {
    if (this.state === 'playing') this.pause();
    else if (this.state === 'paused') this.resume();
  }

  advanceAfterClear() {
    if (this.state !== 'levelClear') return;
    const next = this.levelIndex + 1;
    if (next >= LEVELS.length) {
      this.state = 'victory';
      sfx.win();
      const winMsg = document.getElementById('win-msg');
      if (winMsg) winMsg.textContent = `总分 ${this.score} · 你是真正的糖果大师！`;
      this._showOverlay('victory');
      return;
    }
    this.loadLevel(next);
    this.state = 'playing';
    this._hideAllOverlays();
  }

  _loseLife(reason) {
    sfx.hurt();
    this.lives -= 1;
    this._syncHud();
    if (this.lives <= 0) {
      this.state = 'dead';
      this._showOverlay('dead');
      return;
    }
    // 重生
    const ps = this.level.playerStart;
    this.player.reset(ps.x, ps.y);
    this.player.invuln = 1.25;
    this.level.fallDeath = false;
    if (reason === 'hazard') {
      // 已在 hit 中处理击退；重生时清零速度
      this.player.vx = 0;
      this.player.vy = 0;
    }
  }

  _onHazardHit(hitFromX) {
    const applied = this.player.hit(hitFromX);
    if (!applied) return;
    sfx.hurt();
    this.lives -= 1;
    this._syncHud();
    if (this.lives <= 0) {
      this.state = 'dead';
      this._showOverlay('dead');
    }
  }

  update(dt) {
    const input = this.input;
    if (!input) return;

    // 菜单 / 失败 / 胜利：空格 / Enter 按下瞬间开始（只触发一次）
    if (
      (this.state === 'menu' || this.state === 'dead' || this.state === 'victory') &&
      input.consumeJumpPress()
    ) {
      this.startNewGame();
      return;
    }

    // 全局按键
    if (input.consumeRestart()) {
      if (this.state === 'dead' || this.state === 'victory') {
        this.startNewGame();
      } else if (this.state === 'playing' || this.state === 'paused' || this.state === 'levelClear') {
        this.restartLevel();
      }
    }

    if (input.consumePause()) {
      this.togglePause();
    }

    this.time += dt;

    if (this.state !== 'playing' || !this.level) {
      // 菜单等状态仍可画静态/上一帧场景
      return;
    }

    const level = this.level;
    const player = this.player;

    player.update(dt, input, level.solids, (p, _solids, d) => {
      level.resolvePlayer(p, d);
    });

    if (player.jumpEvent === 'jump') sfx.jump();
    else if (player.jumpEvent === 'double') sfx.doubleJump();

    if (player.justLanded) {
      const c = player.center;
      this.particles.land(c.x, player.y + player.h);
      sfx.land();
    }

    updateEntities(level, dt, this);

    const col = collidePlayerWithEntities(player, level, this);

    if (col.collectedCoins > 0) {
      this._syncHud();
      const c = player.center;
      this.particles.collect(c.x, c.y);
      sfx.coin();
    }

    if (col.hitEnemy || col.hitSpike) {
      this._onHazardHit(col.hitFromX ?? player.center.x);
    }

    if (level.checkFallDeath(player)) {
      this._loseLife('fall');
    }

    if (col.reachedGoal && this.state === 'playing') {
      this.state = 'levelClear';
      this.score += 500;
      this._syncHud();
      sfx.clear();
      const clearMsg = document.getElementById('clear-msg');
      if (clearMsg) {
        const hasNext = this.levelIndex + 1 < LEVELS.length;
        clearMsg.textContent = hasNext
          ? `「${level.name}」完成！分数 ${this.score}`
          : `最后一关完成！分数 ${this.score}`;
      }
      const nextBtn = document.getElementById('btn-next');
      if (nextBtn) {
        nextBtn.textContent =
          this.levelIndex + 1 >= LEVELS.length ? '查看结局' : '下一关';
      }
      this._showOverlay('levelClear');
    }

    level.updateCamera(player, this.viewW, this.viewH);
    this.particles.update(dt);
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    if (!this.level) {
      // 菜单背景：空关卡天空感由 CSS 承担；画布淡彩
      const g = ctx.createLinearGradient(0, 0, 0, this.viewH);
      g.addColorStop(0, '#A8E4FF');
      g.addColorStop(1, '#FFE8F0');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      return;
    }

    renderFrame({
      ctx,
      viewW: this.viewW,
      viewH: this.viewH,
      level: this.level,
      player: this.player,
      particles: this.particles,
      time: this.time,
    });
  }
}

export default Game;
