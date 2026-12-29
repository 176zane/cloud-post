import { art } from './media.js';
import { HALF_GATE, FLOOR } from './flight.js';

// 各图均以中心点定位，旋转前保存变换，避免后绘制的文字一起倾斜。
export function sprite(ctx, key, x, y, w, angle = 0) {
  const image = art[key];
  if (!image) return;
  const h = w * image.height / image.width;
  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  ctx.drawImage(image, -w / 2, -h / 2, w, h);
  ctx.restore();
}

export function label(ctx, app, text, x, y, size, width, color = '#fffdf3', ink = '#153969') {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${size}px ${app.font}`;
  const measured = ctx.measureText(text).width;
  if (measured > width) {
    size *= width / measured;
    ctx.font = `${size}px ${app.font}`;
  }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(3, size * 0.17);
  ctx.strokeText(text, x, y + size * 0.055);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function sky(ctx, app, time, distance = 0) {
  app.applyDesignTransform(ctx);
  const v = app.viewport;
  const width = v.right - v.left;
  const height = v.bottom - v.top;
  // 远景只缓慢漂移，给风车保留固定的图内锚点。宽屏也始终 cover，不拉伸。
  const k = Math.max(width / 720, height / 1280) * 1.035;
  const x = app.W / 2 - 360 * k + Math.sin(time * 0.19 + distance / 2100) * k * 10;
  const y = app.H / 2 - 640 * k;
  if (art.sky) {
    ctx.drawImage(art.sky, x, y, 720 * k, 1280 * k);
    sprite(ctx, 'rotor', x + 527 * k, y + 807 * k, 119 * k, time * 0.47);
  } else {
    ctx.fillStyle = '#61c6f8';
    ctx.fillRect(v.left, v.top, width, height);
  }
}

export function clouds(ctx, app, offset, top = FLOOR - 35) {
  if (!art.cloud) return;
  const v = app.viewport;
  const span = 820;
  for (let x = v.left - offset % span; x < v.right; x += span) {
    ctx.drawImage(art.cloud, x, top, span + 1, 295);
  }
  if (v.bottom > top + 294) {
    ctx.fillStyle = '#81b3e8';
    ctx.fillRect(v.left, top + 294, v.right - v.left, v.bottom - top - 294);
  }
}

export function glint(ctx, x, y, r) {
  ctx.fillStyle = '#fffdea';
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.13, y, x + r * 0.78, y);
  ctx.quadraticCurveTo(x, y + r * 0.12, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.12, y, x - r * 0.78, y);
  ctx.quadraticCurveTo(x, y - r * 0.12, x, y - r);
  ctx.fill();
}

export function courier(ctx, x, y, width, angle, time) {
  for (let i = 0; i < 6; i++) {
    const u = (time * 1.5 + i / 6) % 1;
    glint(ctx, x - width * (0.45 + u * 0.77), y + Math.sin(i * 9 + u) * width * 0.14,
      width * (1 - u) * 0.05);
  }
  const key = 'pip' + Math.round(2 + Math.sin(time * 17) * 2);
  if (art[key] || art.pip0) {
    // 将躯干而非飘带对齐到判定中心。
    sprite(ctx, art[key] ? key : 'pip0', x - width * 0.07, y, width, angle);
  } else {
    ctx.fillStyle = '#ffb528';
    ctx.beginPath();
    ctx.arc(x, y, width * 0.32, 0, 2 * Math.PI);
    ctx.fill();
  }
}

export function windGate(ctx, app, x, y, gap, scale = 1) {
  const half = HALF_GATE * scale;
  if (x + half < app.viewport.left || x - half > app.viewport.right) return;
  // 原画顶部是金色门沿。镜像而非旋转，使上下两根立柱受光方向一致。
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(x, y + side * gap / 2);
    ctx.scale(1, side);
    const length = Math.max(1080 * scale, app.viewport.bottom - y, y - app.viewport.top);
    if (art.gate) ctx.drawImage(art.gate, -half, 0, half * 2, length);
    else {
      ctx.fillStyle = '#157884';
      ctx.fillRect(-half, 0, half * 2, length);
    }
    ctx.restore();
  }
}

export function button(ctx, app, rect, text, down = false) {
  const w = Math.min(rect.width, rect.height * 3.48) * (down ? 0.94 : 1);
  const y = rect.cy + (down ? 6 : 0);
  if (art.button) sprite(ctx, 'button', rect.cx, y, w);
  else {
    ctx.fillStyle = '#ffb525';
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
  }
  label(ctx, app, text, rect.cx, y - w * 0.018, w * 0.118, w * 0.59, '#fffdeb', '#863409');
}
