/**
 * Candy-themed entity systems: coins, soft-candy enemies, spikes, goal.
 * API: updateEntities, collidePlayerWithEntities, drawEntities, resetEntityState
 */

const COIN_R = 12;
const COIN_SCORE = 100;

function playerRect(player) {
  const w = player.w ?? player.width ?? 32;
  const h = player.h ?? player.height ?? 48;
  return { x: player.x, y: player.y, w, h };
}

function aabb(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function ensureCoinFlags(level) {
  if (!level._coinsCollected) {
    level._coinsCollected = new Set();
  }
  const coins = level.coins || [];
  for (let i = 0; i < coins.length; i++) {
    const c = coins[i];
    if (c.collected || level._coinsCollected.has(i)) {
      c.collected = true;
      level._coinsCollected.add(i);
    } else {
      c.collected = false;
    }
  }
}

function ensureEnemyRuntime(enemy) {
  if (enemy._dir == null) enemy._dir = enemy.dir ?? 1;
  if (enemy._homeX == null) enemy._homeX = enemy.x;
  if (enemy._homeY == null) enemy._homeY = enemy.y;
  if (enemy._phase == null) enemy._phase = Math.random() * Math.PI * 2;
  return enemy;
}

function ensureRuntime(level) {
  if (level._entitiesInited) return;
  level.coins = (level.coins || []).map((c) => ({
    x: c.x,
    y: c.y,
    collected: !!c.collected,
  }));
  level.enemies = (level.enemies || []).map((e) =>
    ensureEnemyRuntime({
      x: e.x,
      y: e.y,
      w: e.w,
      h: e.h,
      minX: e.minX,
      maxX: e.maxX,
      speed: e.speed,
      dir: e.dir ?? 1,
      dead: !!e.dead,
    })
  );
  level.spikes = (level.spikes || []).map((s) => ({ ...s }));
  if (level.goal) level.goal = { ...level.goal };
  ensureCoinFlags(level);
  level._entitiesInited = true;
}

/** Reset coins + enemies for restart / reload. */
export function resetEntityState(level) {
  if (!level) return;
  level._coinsCollected = new Set();
  const coins = level.coins || [];
  for (let i = 0; i < coins.length; i++) {
    coins[i].collected = false;
  }
  for (const e of level.enemies || []) {
    ensureEnemyRuntime(e);
    e.x = e._homeX;
    e.y = e._homeY;
    e._dir = e.dir ?? 1;
    e.dead = false;
  }
  level._entitiesInited = true;
  ensureCoinFlags(level);
}

export function updateEntities(level, dt, _game) {
  ensureRuntime(level);
  const t = (level._entityTime = (level._entityTime || 0) + dt);

  for (const e of level.enemies) {
    if (e.dead) continue;
    ensureEnemyRuntime(e);
    e.x += e._dir * e.speed * dt;
    if (e.x <= e.minX) {
      e.x = e.minX;
      e._dir = 1;
    } else if (e.x + e.w >= e.maxX) {
      e.x = e.maxX - e.w;
      e._dir = -1;
    }
    // soft bob
    e._bob = Math.sin(t * 4 + e._phase) * 2.5;
  }
}

/**
 * @returns {{ hitEnemy: boolean, hitSpike: boolean, collectedCoins: number, reachedGoal: boolean, hitFromX?: number }}
 */
export function collidePlayerWithEntities(player, level, game) {
  ensureRuntime(level);
  const result = {
    hitEnemy: false,
    hitSpike: false,
    collectedCoins: 0,
    reachedGoal: false,
    hitFromX: player.x + (player.w ?? player.width ?? 32) / 2,
  };

  const pb = playerRect(player);
  const invuln = player.invuln ?? 0;

  // coins
  const coins = level.coins || [];
  for (let i = 0; i < coins.length; i++) {
    const c = coins[i];
    if (c.collected || level._coinsCollected.has(i)) continue;
    const coinBox = {
      x: c.x - COIN_R,
      y: c.y - COIN_R,
      w: COIN_R * 2,
      h: COIN_R * 2,
    };
    if (aabb(pb, coinBox)) {
      c.collected = true;
      level._coinsCollected.add(i);
      result.collectedCoins += 1;
      if (game) game.score = (game.score || 0) + COIN_SCORE;
    }
  }

  // enemies
  if (invuln <= 0) {
    for (const e of level.enemies || []) {
      if (e.dead) continue;
      const bob = e._bob || 0;
      const box = { x: e.x, y: e.y + bob, w: e.w, h: e.h };
      if (aabb(pb, box)) {
        result.hitEnemy = true;
        result.hitFromX = e.x + e.w / 2;
        break;
      }
    }
  }

  // spikes
  if (invuln <= 0) {
    for (const s of level.spikes || []) {
      if (aabb(pb, s)) {
        result.hitSpike = true;
        result.hitFromX = s.x + s.w / 2;
        break;
      }
    }
  }

  // goal
  if (level.goal && aabb(pb, level.goal)) {
    result.reachedGoal = true;
  }

  return result;
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawCoin(ctx, x, y, t) {
  const bounce = Math.sin(t * 4 + x * 0.05) * 3;
  const cy = y + bounce;
  const g = ctx.createRadialGradient(x - 3, cy - 3, 2, x, cy, COIN_R);
  g.addColorStop(0, '#FFFDF0');
  g.addColorStop(0.45, '#FFE27A');
  g.addColorStop(1, '#F0B429');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, cy, COIN_R, 0, Math.PI * 2);
  ctx.fill();
  // wrapper twist
  ctx.strokeStyle = '#FF8FAB';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - COIN_R - 2, cy);
  ctx.quadraticCurveTo(x - COIN_R - 6, cy - 6, x - COIN_R - 1, cy - 8);
  ctx.moveTo(x + COIN_R + 2, cy);
  ctx.quadraticCurveTo(x + COIN_R + 6, cy + 6, x + COIN_R + 1, cy + 8);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x - 3.5, cy - 3.5, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E6B800';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, cy, COIN_R, 0, Math.PI * 2);
  ctx.stroke();
}

function drawSoftCandy(ctx, e, camera, t) {
  const bob = e._bob || Math.sin(t * 4 + (e._phase || 0)) * 2.5;
  const x = e.x - camera.x;
  const y = e.y - camera.y + bob;
  const dir = e._dir ?? 1;
  const squash = 1 + Math.sin(t * 6 + e.x) * 0.07;

  ctx.save();
  ctx.translate(x + e.w / 2, y + e.h / 2);
  ctx.scale(squash * (dir < 0 ? -1 : 1), 2 - squash);

  // body
  const eg = ctx.createRadialGradient(-6, -8, 2, 0, 2, e.w * 0.75);
  eg.addColorStop(0, '#FFE0F0');
  eg.addColorStop(0.55, '#FF8FAB');
  eg.addColorStop(1, '#E879F9');
  ctx.fillStyle = eg;
  roundRect(ctx, -e.w / 2, -e.h / 2, e.w, e.h, e.w * 0.4);
  ctx.fill();

  // cheek blush
  ctx.fillStyle = 'rgba(255, 120, 160, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-10, 4, 5, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(10, 4, 5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // eyes
  ctx.fillStyle = '#3D2C3A';
  ctx.beginPath();
  ctx.arc(-7, -3, 3.2, 0, Math.PI * 2);
  ctx.arc(7, -3, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF';
  ctx.beginPath();
  ctx.arc(-6, -4, 1.2, 0, Math.PI * 2);
  ctx.arc(8, -4, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // smile
  ctx.strokeStyle = '#3D2C3A';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 4, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // sprinkle dots
  ctx.fillStyle = '#FFF4B8';
  ctx.beginPath();
  ctx.arc(-12, -10, 1.5, 0, Math.PI * 2);
  ctx.arc(11, -8, 1.3, 0, Math.PI * 2);
  ctx.arc(0, -14, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCandyCaneSpike(ctx, s, camera) {
  const x = s.x - camera.x;
  const y = s.y - camera.y;
  const n = Math.max(2, Math.floor(s.w / 14));
  const bw = s.w / n;

  for (let i = 0; i < n; i++) {
    const bx = x + i * bw;
    const tipX = bx + bw / 2;
    const tipY = y;
    const baseL = bx + 1;
    const baseR = bx + bw - 1;
    const baseY = y + s.h;

    // triangle cane
    const g = ctx.createLinearGradient(tipX, tipY, tipX, baseY);
    g.addColorStop(0, '#FFF5F5');
    g.addColorStop(1, '#FF6B8A');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(baseL, baseY);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(baseR, baseY);
    ctx.closePath();
    ctx.fill();

    // red/white candy-cane stripes
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(baseL, baseY);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(baseR, baseY);
    ctx.closePath();
    ctx.clip();
    ctx.strokeStyle = '#E63956';
    ctx.lineWidth = 2.2;
    for (let k = -2; k < 6; k++) {
      const yy = tipY + 4 + k * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 2, yy);
      ctx.lineTo(bx + bw + 2, yy + 3);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(baseL, baseY);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(baseR, baseY);
    ctx.stroke();
  }
}

function drawCandyDoor(ctx, g, camera, t) {
  const x = g.x - camera.x;
  const y = g.y - camera.y;

  // frame
  const frame = ctx.createLinearGradient(x, y, x + g.w, y + g.h);
  frame.addColorStop(0, '#FFB6C8');
  frame.addColorStop(0.25, '#FFF4B8');
  frame.addColorStop(0.5, '#9FE8C9');
  frame.addColorStop(0.75, '#A8E4FF');
  frame.addColorStop(1, '#E0AAFF');
  ctx.fillStyle = frame;
  roundRect(ctx, x, y, g.w, g.h, 14);
  ctx.fill();

  // icing rim
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  roundRect(ctx, x + 2, y + 2, g.w - 4, g.h - 4, 12);
  ctx.stroke();

  // doorway
  const door = ctx.createLinearGradient(x, y + 10, x, y + g.h);
  door.addColorStop(0, 'rgba(90, 60, 80, 0.35)');
  door.addColorStop(1, 'rgba(60, 40, 70, 0.55)');
  ctx.fillStyle = door;
  roundRect(ctx, x + 10, y + 18, g.w - 20, g.h - 26, 10);
  ctx.fill();

  // peppermint knob
  ctx.fillStyle = '#FF6B8A';
  ctx.beginPath();
  ctx.arc(x + g.w - 18, y + g.h * 0.55, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF';
  ctx.beginPath();
  ctx.arc(x + g.w - 18, y + g.h * 0.55, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // flag pole
  const fx = x + g.w + 8;
  const fy = y + 8;
  ctx.strokeStyle = '#D4A574';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fx, fy + 70);
  ctx.lineTo(fx, fy);
  ctx.stroke();

  // waving flag
  const wave = Math.sin(t * 5) * 3;
  ctx.fillStyle = '#FF8FAB';
  ctx.beginPath();
  ctx.moveTo(fx, fy);
  ctx.quadraticCurveTo(fx + 22, fy + 8 + wave, fx + 28, fy + 4);
  ctx.lineTo(fx + 28, fy + 22);
  ctx.quadraticCurveTo(fx + 18, fy + 18 + wave, fx, fy + 20);
  ctx.closePath();
  ctx.fill();

  // sparkles
  const spark = 0.45 + 0.55 * Math.sin(t * 5);
  ctx.globalAlpha = spark;
  ctx.fillStyle = '#FFF';
  ctx.beginPath();
  ctx.arc(x + g.w * 0.5, y + 10, 2.8, 0, Math.PI * 2);
  ctx.arc(x + 14, y + 28, 1.8, 0, Math.PI * 2);
  ctx.arc(x + g.w - 14, y + 36, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawEntities(ctx, camera, level) {
  ensureRuntime(level);
  const t = performance.now() / 1000;
  const cam = camera || { x: 0, y: 0 };

  for (const c of level.coins || []) {
    if (c.collected) continue;
    drawCoin(ctx, c.x - cam.x, c.y - cam.y, t);
  }

  for (const e of level.enemies || []) {
    if (e.dead) continue;
    drawSoftCandy(ctx, e, cam, t);
  }

  for (const s of level.spikes || []) {
    drawCandyCaneSpike(ctx, s, cam);
  }

  if (level.goal) {
    drawCandyDoor(ctx, level.goal, cam, t);
  }
}

export default {
  updateEntities,
  collidePlayerWithEntities,
  drawEntities,
  resetEntityState,
};
