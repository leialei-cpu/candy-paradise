/**
 * 关卡运行时：解析 schema、固体碰撞、相机、坠落判定
 *
 * Level data schema:
 * {
 *   id, name, width, height,
 *   playerStart: {x,y},
 *   platforms: [{x,y,w,h, color?}],
 *   coins: [{x,y}],
 *   enemies: [{x,y,w,h, minX, maxX, speed}],
 *   spikes: [{x,y,w,h}],
 *   goal: {x,y,w,h}
 * }
 */

const FALL_MARGIN = 80;

/** 轴对齐矩形相交 */
export function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export class Level {
  constructor(data) {
    this.load(data);
  }

  load(data) {
    this.id = data.id;
    this.name = data.name ?? `关卡 ${data.id}`;
    this.width = data.width;
    this.height = data.height;
    this.playerStart = { ...data.playerStart };
    this.platforms = (data.platforms || []).map((p) => ({
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      color: p.color || '#F7B6C8',
    }));
    // 可变实体状态由 entities 管理；此处保留静态副本供查询
    this.coins = (data.coins || []).map((c) => ({ x: c.x, y: c.y, collected: false }));
    this.enemies = (data.enemies || []).map((e) => ({ ...e, dir: 1 }));
    this.spikes = (data.spikes || []).map((s) => ({ ...s }));
    this.goal = data.goal ? { ...data.goal } : null;

    this.camera = { x: 0, y: 0 };
    this.fallDeath = false;
  }

  get solids() {
    return this.platforms;
  }

  getHazards() {
    return this.spikes;
  }

  getGoal() {
    return this.goal;
  }

  /** 相机跟随玩家 X，钳制在世界范围 */
  updateCamera(player, viewW, viewH) {
    const targetX = player.x + player.w / 2 - viewW / 2;
    this.camera.x = Math.max(0, Math.min(this.width - viewW, targetX));
    // 垂直：轻微跟随，保持地面可见
    const targetY = player.y + player.h / 2 - viewH * 0.55;
    this.camera.y = Math.max(0, Math.min(Math.max(0, this.height - viewH), targetY));
  }

  /** 掉出世界底部 */
  checkFallDeath(player) {
    if (player.y > this.height + FALL_MARGIN) {
      this.fallDeath = true;
      return true;
    }
    return false;
  }

  /**
   * 移动玩家并与固体平台解算 AABB（先 X 后 Y）
   */
  resolvePlayer(player, dt) {
    const solids = this.solids;
    player.onGround = false;

    // X
    player.x += player.vx * dt;
    for (const s of solids) {
      if (!aabbOverlap(player, s)) continue;
      if (player.vx > 0) {
        player.x = s.x - player.w;
      } else if (player.vx < 0) {
        player.x = s.x + s.w;
      }
      player.vx = 0;
    }

    // 世界左右边界
    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    }
    if (player.x + player.w > this.width) {
      player.x = this.width - player.w;
      player.vx = 0;
    }

    // Y
    player.y += player.vy * dt;
    for (const s of solids) {
      if (!aabbOverlap(player, s)) continue;
      if (player.vy > 0) {
        player.y = s.y - player.h;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0) {
        player.y = s.y + s.h;
        player.vy = 0;
      }
    }
  }
}

/** 便捷：是否与任意固体重叠 */
export function querySolids(level, rect) {
  return level.solids.filter((s) => aabbOverlap(rect, s));
}

/** 便捷：是否与尖刺重叠 */
export function queryHazards(level, rect) {
  return level.spikes.filter((s) => aabbOverlap(rect, s));
}

export default Level;
