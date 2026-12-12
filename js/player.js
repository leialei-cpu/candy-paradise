/**
 * 果冻主角 — 慢速可控移动 + 二段跳 + 挤压拉伸
 */

const GRAVITY = 1750;
const MAX_FALL = 1100;
const MOVE_ACCEL = 1600;
const MAX_SPEED = 185;
const GROUND_FRICTION = 2200;
const AIR_FRICTION = 700;
const JUMP_VELOCITY = -600;
const DOUBLE_JUMP_VELOCITY = -540;
const JUMP_CUT = 0.42;
const COYOTE_TIME = 0.14;
const JUMP_BUFFER = 0.16;
const INVULN_TIME = 1.35;
const WIDTH = 36;
const HEIGHT = 36;
const MAX_AIR_JUMPS = 1;

export class Player {
  constructor(x = 0, y = 0) {
    this.w = WIDTH;
    this.h = HEIGHT;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.facing = 1;
    this.scaleX = 1;
    this.scaleY = 1;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpHeld = false;
    this.airJumpsLeft = MAX_AIR_JUMPS;
    this.invuln = 0;
    this.blink = 0;
    this.alive = true;
    this._wasOnGround = false;
    this.justLanded = false;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpHeld = false;
    this.airJumpsLeft = MAX_AIR_JUMPS;
    this.scaleX = 1;
    this.scaleY = 1;
    this.justLanded = false;
    this.alive = true;
  }

  get bounds() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  get center() {
    return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
  }

  /** 受击：轻击退 + 短暂无敌 */
  hit(fromX) {
    if (this.invuln > 0) return false;
    this.invuln = INVULN_TIME;
    const dir = this.center.x < fromX ? -1 : 1;
    this.vx = dir * 160;
    this.vy = -280;
    this.onGround = false;
    this.scaleX = 1.25;
    this.scaleY = 0.7;
    return true;
  }

  _doJump(isDouble) {
    this.vy = isDouble ? DOUBLE_JUMP_VELOCITY : JUMP_VELOCITY;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpHeld = true;
    this.scaleX = isDouble ? 0.65 : 0.72;
    this.scaleY = isDouble ? 1.4 : 1.35;
  }

  update(dt, input, solids, resolveMove) {
    this.justLanded = false;
    this.invuln = Math.max(0, this.invuln - dt);
    this.blink = this.invuln > 0 ? this.blink + dt : 0;

    const left = input.left;
    const right = input.right;
    const jumpDown = input.jumpPressed;
    const jumpHeld = input.jump;

    if (jumpDown) this.jumpBuffer = JUMP_BUFFER;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.onGround) {
      this.coyote = COYOTE_TIME;
      this.airJumpsLeft = MAX_AIR_JUMPS;
    } else {
      this.coyote = Math.max(0, this.coyote - dt);
    }

    // 水平：较低加速与上限，更容易点控停稳
    if (left && !right) {
      this.vx -= MOVE_ACCEL * dt;
      this.facing = -1;
    } else if (right && !left) {
      this.vx += MOVE_ACCEL * dt;
      this.facing = 1;
    } else {
      const fric = this.onGround ? GROUND_FRICTION : AIR_FRICTION;
      if (this.vx > 0) this.vx = Math.max(0, this.vx - fric * dt);
      else if (this.vx < 0) this.vx = Math.min(0, this.vx + fric * dt);
    }
    this.vx = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, this.vx));

    // 一段跳（含郊狼）或空中二段跳
    if (this.jumpBuffer > 0) {
      if (this.coyote > 0) {
        this._doJump(false);
      } else if (this.airJumpsLeft > 0) {
        this.airJumpsLeft -= 1;
        this._doJump(true);
      }
    }

    // 可变跳高：松开提前截断上升速度
    if (this.jumpHeld && !jumpHeld && this.vy < 0) {
      this.vy *= JUMP_CUT;
      this.jumpHeld = false;
    }
    if (!jumpHeld) this.jumpHeld = false;

    this.vy += GRAVITY * dt;
    if (this.vy > MAX_FALL) this.vy = MAX_FALL;

    this._wasOnGround = this.onGround;
    resolveMove(this, solids, dt);

    if (this.onGround && !this._wasOnGround) {
      this.justLanded = true;
      this.airJumpsLeft = MAX_AIR_JUMPS;
      this.scaleX = 1.35;
      this.scaleY = 0.65;
    }

    this._updateSquash(dt);
  }

  _updateSquash(dt) {
    const targetX = 1;
    const targetY = 1;
    const k = Math.min(1, 12 * dt);
    this.scaleX += (targetX - this.scaleX) * k;
    this.scaleY += (targetY - this.scaleY) * k;
    if (!this.onGround && this.vy < -80) {
      this.scaleX = Math.min(this.scaleX, 0.85);
      this.scaleY = Math.max(this.scaleY, 1.15);
    }
  }

  get visibleFlash() {
    if (this.invuln <= 0) return true;
    return Math.floor(this.blink * 12) % 2 === 0;
  }
}

export default Player;
