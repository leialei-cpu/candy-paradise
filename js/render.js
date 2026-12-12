/**
 * 绘制：天空、视差云、平台、果冻玩家、实体钩子、粒子
 */

import { drawEntities } from './entities.js';

const CLOUDS = [
  { x: 80, y: 70, s: 1.1, speed: 8, layer: 0.25 },
  { x: 420, y: 120, s: 0.85, speed: 12, layer: 0.4 },
  { x: 700, y: 50, s: 1.3, speed: 6, layer: 0.2 },
  { x: 1100, y: 100, s: 1.0, speed: 10, layer: 0.35 },
  { x: 1500, y: 60, s: 1.2, speed: 7, layer: 0.28 },
  { x: 1900, y: 130, s: 0.9, speed: 11, layer: 0.42 },
  { x: 2400, y: 80, s: 1.15, speed: 9, layer: 0.3 },
  { x: 2800, y: 110, s: 0.95, speed: 13, layer: 0.38 },
];

export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  burst(x, y, opts = {}) {
    const count = opts.count ?? 10;
    const color = opts.color ?? '#FFE27A';
    const colors = opts.colors || [color, '#FFB6C8', '#9FE8C9', '#FFF4B8'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = (opts.speed ?? 180) * (0.5 + Math.random());
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 80,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        r: 3 + Math.random() * 4,
        color: colors[i % colors.length],
      });
    }
  }

  land(x, y) {
    this.burst(x, y, {
      count: 8,
      speed: 120,
      colors: ['#FFB6C8', '#FFF4B8', '#9FE8C9'],
    });
  }

  collect(x, y) {
    this.burst(x, y, {
      count: 12,
      speed: 220,
      colors: ['#FFE27A', '#FFD54A', '#FFF8DC', '#FFB6C8'],
    });
  }

  update(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 600 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  draw(ctx, camera) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - camera.x, p.y - camera.y, p.r * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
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

function drawSky(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#A8E4FF');
  g.addColorStop(0.45, '#E8FFF6');
  g.addColorStop(1, '#FFE8F0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.ellipse(x, y, 42 * s, 22 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 28 * s, y + 4 * s, 28 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 30 * s, y + 6 * s, 30 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 8 * s, y - 14 * s, 24 * s, 18 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // 糖霜点缀
  ctx.fillStyle = 'rgba(255, 182, 200, 0.35)';
  ctx.beginPath();
  ctx.arc(x - 10 * s, y + 2 * s, 5 * s, 0, Math.PI * 2);
  ctx.arc(x + 18 * s, y - 4 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawParallaxClouds(ctx, camera, viewW, time) {
  for (const c of CLOUDS) {
    const px = c.x - camera.x * c.layer + time * c.speed;
    const wrap = 3200;
    let x = ((px % wrap) + wrap) % wrap - 80;
    // 多段平铺以覆盖宽关卡
    while (x < viewW + 100) {
      drawCloud(ctx, x, c.y, c.s);
      x += wrap;
    }
  }
}

function drawPlatforms(ctx, level, camera) {
  for (const p of level.platforms) {
    const x = p.x - camera.x;
    const y = p.y - camera.y;
    const r = Math.min(14, p.h / 2, p.w / 4);

    // 阴影
    ctx.fillStyle = 'rgba(74, 59, 69, 0.12)';
    roundRect(ctx, x + 3, y + 5, p.w, p.h, r);
    ctx.fill();

    const g = ctx.createLinearGradient(x, y, x, y + p.h);
    g.addColorStop(0, shade(p.color, 1.12));
    g.addColorStop(1, shade(p.color, 0.9));
    ctx.fillStyle = g;
    roundRect(ctx, x, y, p.w, p.h, r);
    ctx.fill();

    // 糖霜顶边
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    roundRect(ctx, x + 4, y + 3, p.w - 8, Math.max(6, p.h * 0.22), r * 0.6);
    ctx.fill();
  }
}

function shade(hex, factor) {
  const n = hex.replace('#', '');
  const full = n.length === 3 ? n.split('').map((c) => c + c).join('') : n;
  const num = parseInt(full, 16);
  let r = ((num >> 16) & 255) * factor;
  let g = ((num >> 8) & 255) * factor;
  let b = (num & 255) * factor;
  r = Math.max(0, Math.min(255, r | 0));
  g = Math.max(0, Math.min(255, g | 0));
  b = Math.max(0, Math.min(255, b | 0));
  return `rgb(${r},${g},${b})`;
}

/** 果冻 blob */
export function drawPlayer(ctx, player, camera) {
  if (!player.visibleFlash) return;

  const cx = player.x + player.w / 2 - camera.x;
  const cy = player.y + player.h / 2 - camera.y;
  const hw = (player.w / 2) * player.scaleX;
  const hh = (player.h / 2) * player.scaleY;

  ctx.save();
  ctx.translate(cx, cy);

  // 薄荷色果冻（与粉色敌人区分）
  const body = ctx.createRadialGradient(-hw * 0.2, -hh * 0.3, 2, 0, 0, hw * 1.2);
  body.addColorStop(0, '#E8FFF6');
  body.addColorStop(0.5, '#7EE0C3');
  body.addColorStop(1, '#3DBF9A');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
  ctx.fill();

  // 小星星标记：你操控的是这颗
  ctx.fillStyle = '#FFE66D';
  ctx.strokeStyle = '#F0B429';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  const sy = -hh - 6;
  ctx.moveTo(0, sy - 5);
  ctx.lineTo(1.8, sy - 1.2);
  ctx.lineTo(6, sy - 1);
  ctx.lineTo(2.6, sy + 1.6);
  ctx.lineTo(3.8, sy + 5.5);
  ctx.lineTo(0, sy + 3);
  ctx.lineTo(-3.8, sy + 5.5);
  ctx.lineTo(-2.6, sy + 1.6);
  ctx.lineTo(-6, sy - 1);
  ctx.lineTo(-1.8, sy - 1.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 高光
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-hw * 0.25, -hh * 0.35, hw * 0.28, hh * 0.22, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛
  const eyeX = player.facing * hw * 0.22;
  ctx.fillStyle = '#2F4A44';
  ctx.beginPath();
  ctx.arc(eyeX - 6, -hh * 0.1, 3.2, 0, Math.PI * 2);
  ctx.arc(eyeX + 6, -hh * 0.1, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(eyeX - 5, -hh * 0.15, 1.2, 0, Math.PI * 2);
  ctx.arc(eyeX + 7, -hh * 0.15, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // 微笑
  ctx.strokeStyle = '#2F4A44';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(eyeX, hh * 0.15, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

/**
 * 主绘制入口
 * @param {object} opts
 * @param {CanvasRenderingContext2D} opts.ctx
 * @param {number} opts.viewW
 * @param {number} opts.viewH
 * @param {import('./level.js').Level} opts.level
 * @param {import('./player.js').Player} opts.player
 * @param {ParticleSystem} opts.particles
 * @param {number} opts.time
 * @param {boolean} [opts.drawEntitiesLayer=true]
 */
export function renderFrame({
  ctx,
  viewW,
  viewH,
  level,
  player,
  particles,
  time,
  drawEntitiesLayer = true,
}) {
  const camera = level.camera;

  drawSky(ctx, viewW, viewH);
  drawParallaxClouds(ctx, camera, viewW, time);
  drawPlatforms(ctx, level, camera);

  if (drawEntitiesLayer) {
    drawEntities(ctx, camera, level);
  }

  drawPlayer(ctx, player, camera);
  particles.draw(ctx, camera);
}

export default { renderFrame, ParticleSystem, drawPlayer };
