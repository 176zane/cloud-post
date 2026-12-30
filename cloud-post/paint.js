// 赛博朋克霓虹像素光影风绘制层：全部程序化绘制，不含位图素材。
// 霓虹辉光用「宽淡描边 + 窄亮描边」叠加，避开逐帧大量 shadowBlur；
// 只使用 source-over / lighter 两种合成模式（宿主不支持高级混合模式）。
import { HALF_GATE, FLOOR } from './flight.js';

export const NEON = {
  cyan: '#00e5ff',
  cyanHi: '#ccf9ff',
  magenta: '#ff2d95',
  magentaHi: '#ffd6ec',
  amber: '#ffb347',
  amberHi: '#ffe2b0',
  text: '#eafcff',
  dim: '#8fa0c8',
  ink: 'rgba(4,8,22,.92)',
};

// 确定性伪随机：楼群、窗灯、雨滴按序号稳定，不逐帧抖动。
function rnd(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// 像素栅格对齐，突出硬边像素块。
const q = (n) => Math.round(n / 6) * 6;

export function label(ctx, app, text, x, y, size, width, color = NEON.text, ink = NEON.ink) {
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
  ctx.lineWidth = Math.max(2, size * 0.055);
  ctx.strokeText(text, x + 1, y + size * 0.02);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// 霓虹发光文字：深色描边压住背景杂光，再一次 shadowBlur 出光晕（每帧仅标题/计分等少量调用）。
export function neonText(ctx, app, text, x, y, size, width, color = NEON.text, glow = 'rgba(0,229,255,.8)') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${size}px ${app.font}`;
  const measured = ctx.measureText(text).width;
  if (measured > width) {
    size *= width / measured;
    ctx.font = `${size}px ${app.font}`;
  }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = NEON.ink;
  ctx.lineWidth = Math.max(2, size * 0.05);
  ctx.strokeText(text, x, y + size * 0.02);
  ctx.shadowColor = glow;
  ctx.shadowBlur = Math.min(26, size * 0.3);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + size * 0.02);
  ctx.restore();
}

// ---------------- 雨夜霓虹城市 ----------------

export function sky(ctx, app, time, distance = 0) {
  app.applyDesignTransform(ctx);
  const v = app.viewport;
  ctx.fillStyle = '#06030f';
  // 不透明打底：锚定原生宿主的“上次填充透明度”，防止跨帧继承导致渐变发虚。
  ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  const g = ctx.createLinearGradient(0, v.top, 0, v.bottom);
  g.addColorStop(0, '#06030f');
  g.addColorStop(0.42, '#130b31');
  g.addColorStop(0.72, '#22103f');
  g.addColorStop(1, '#2e1247');
  ctx.fillStyle = g;
  ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  // Keep the city plate locked in place while the drone flies. The gates move;
  // the skyline, rain, stars and road reflections stay on one fixed backdrop.
  stars(ctx, v, 0);
  // 地平线品红雾先画，楼群剪影压在上面。
  glowBand(ctx, v, 0);
  skyline(ctx, v, 0, 90, FLOOR + 6, '#0c081f', 0.1, 0);
  skyline(ctx, v, 0, 0, FLOOR + 30, '#150c31', 0.16, 40);
  road(ctx, v, 0, 0);
  rain(ctx, v, 0);
}

function stars(ctx, v, time) {
  const w = v.right - v.left;
  const h = v.bottom - v.top;
  for (let i = 0; i < 26; i++) {
    const x = q(v.left + rnd(i * 3 + 1) * w);
    const y = q(v.top + rnd(i * 3 + 2) * h * 0.5);
    ctx.globalAlpha = 0.16 + 0.4 * Math.abs(Math.sin(time * (0.6 + rnd(i) * 1.3) + i * 2));
    ctx.fillStyle = '#cfe6ff';
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.globalAlpha = 1;
}

function skyline(ctx, v, time, offset, baseY, color, lit, seed) {
  const spacing = 116;
  const first = Math.floor((v.left + offset) / spacing) - 1;
  const vh = v.bottom - v.top;
  for (let i = first; i * spacing - offset < v.right + spacing; i++) {
    const r1 = rnd(i * 7 + seed), r2 = rnd(i * 13 + seed + 1), r3 = rnd(i * 29 + seed + 2);
    const bw = q(58 + r1 * 62);
    const bh = q(vh * (0.22 + r2 * 0.36));
    const bx = q(i * spacing - offset + (r3 - 0.5) * 24);
    const by = baseY - bh;
    ctx.fillStyle = color;
    ctx.fillRect(bx, by, bw, bh);
    // 屋顶天线 + 闪烁警示灯。
    if (r1 > 0.5) {
      const ax = bx + bw / 2 - 2;
      const ah = q(24 + r3 * 60);
      ctx.fillStyle = color;
      ctx.fillRect(ax, by - ah, 4, ah);
      if (Math.sin(time * (1.4 + r2) + i * 3) > -0.2) {
        ctx.fillStyle = r3 > 0.5 ? 'rgba(255,96,128,.9)' : 'rgba(255,179,71,.9)';
        ctx.fillRect(ax - 3, by - ah - 9, 10, 10);
      }
    }
    // 霓虹窗灯：品红 / 青 / 琥珀三色。
    const cols = Math.floor((bw - 14) / 18);
    const rows = Math.floor((bh - 18) / 30);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const wr = rnd(i * 131 + c * 17 + r * 57 + seed);
        if (wr > lit) continue;
        const hue = rnd(i * 313 + c * 7 + r * 97 + seed);
        const tone = hue < 0.38 ? '255,45,149' : hue < 0.68 ? '0,229,255' : '255,179,71';
        ctx.fillStyle = 'rgba(' + tone + ',' + (0.3 + (wr / lit) * 0.3).toFixed(2) + ')';
        ctx.fillRect(bx + 8 + c * 18, by + 10 + r * 30, 8, 13);
      }
    }
  }
}

function glowBand(ctx, v, time) {
  const g = ctx.createLinearGradient(0, FLOOR - 200, 0, FLOOR + 10);
  const a = (0.09 + 0.035 * Math.sin(time * 0.7)).toFixed(3);
  g.addColorStop(0, 'rgba(255,45,149,0)');
  g.addColorStop(0.8, 'rgba(255,45,149,' + a + ')');
  g.addColorStop(1, 'rgba(255,45,149,0)');
  ctx.fillStyle = g;
  ctx.fillRect(v.left, FLOOR - 200, v.right - v.left, 210);
}

function road(ctx, v, time, distance) {
  ctx.fillStyle = '#07040f';
  ctx.fillRect(v.left, FLOOR, v.right - v.left, Math.max(0, v.bottom - FLOOR));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(0,229,255,.32)';
  ctx.fillRect(v.left, FLOOR, v.right - v.left, 3);
  // 湿滑路面的霓虹灯柱倒影，随航程滚动、轻微闪烁。
  const span = 96;
  const shift = ((distance * 1.14) % span + span) % span;
  const depth = Math.min(v.bottom - FLOOR - 8, 150);
  if (depth > 10) {
    for (let x = v.left - shift; x < v.right; x += span) {
      const k = Math.floor((x + distance * 1.14) / span) % 3;
      const tone = k === 0 ? '255,45,149' : k === 1 ? '0,229,255' : '255,179,71';
      const flick = 0.5 + 0.5 * Math.sin(time * 3 + x * 0.31);
      // 先用路面本色不透明填充同一矩形，阻断半透明填充到渐变的透明度继承。
      ctx.fillStyle = '#07040f';
      ctx.fillRect(x + 10, FLOOR + 8, 28, depth);
      const g = ctx.createLinearGradient(0, FLOOR + 8, 0, FLOOR + 8 + depth);
      g.addColorStop(0, 'rgba(' + tone + ',' + (0.16 + 0.06 * flick).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + tone + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(x + 10, FLOOR + 8, 28, depth);
    }
  }
  ctx.restore();
}

function rain(ctx, v, time) {
  const w = v.right - v.left;
  const h = v.bottom - v.top;
  ctx.save();
  ctx.strokeStyle = 'rgba(150,198,255,.15)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 30; i++) {
    const speed = 640 + rnd(i * 5) * 460;
    const x = v.left + rnd(i) * (w + 60) - 30;
    const y = v.top + ((rnd(i * 3) * (h + 140) + time * speed) % (h + 140)) - 70;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 26);
  }
  ctx.stroke();
  ctx.restore();
}

// ---------------- 全息光点 / 无人机 / 激光门 ----------------

// 像素十字光点。
export function glint(ctx, x, y, r) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(0,229,255,.5)';
  ctx.fillRect(x - r * 0.16, y - r, r * 0.32, r * 2);
  ctx.fillRect(x - r, y - r * 0.16, r * 2, r * 0.32);
  ctx.fillStyle = '#eaffff';
  ctx.fillRect(x - r * 0.09, y - r * 0.55, r * 0.18, r * 1.1);
  ctx.fillRect(x - r * 0.55, y - r * 0.09, r * 1.1, r * 0.18);
  ctx.restore();
}

// 迷你配送无人机：像素块机身、双旋翼动态模糊、青色喷射焰、琥珀快递箱。
// 碰撞圆收在机身内，机臂、旋翼和货箱只做装饰。
export function drone(ctx, x, y, width, angle, time) {
  const u = width / 44;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // 喷射焰：外焰 / 中焰 / 白芯三层，随时间抖动。
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    const fx = side * u * 13;
    const len = u * 9 * (1 + Math.sin(time * 43 + side * 1.7) * 0.22);
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = NEON.cyan;
    ctx.beginPath();
    ctx.moveTo(fx - u * 2.4, u * 1.5);
    ctx.lineTo(fx + u * 2.4, u * 1.5);
    ctx.lineTo(fx, u * 1.5 + len);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(fx - u * 1.3, u * 1.5);
    ctx.lineTo(fx + u * 1.3, u * 1.5);
    ctx.lineTo(fx, u * 1.5 + len * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d9ffff';
    ctx.beginPath();
    ctx.moveTo(fx - u * 0.6, u * 1.5);
    ctx.lineTo(fx + u * 0.6, u * 1.5);
    ctx.lineTo(fx, u * 1.5 + len * 0.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // 机臂。
  ctx.fillStyle = '#10162a';
  ctx.fillRect(-u * 16, -u * 3, u * 6, u * 3);
  ctx.fillRect(u * 10, -u * 3, u * 6, u * 3);
  // 桨舱 + 旋翼动态模糊 + 桨尖航行灯。
  for (const side of [-1, 1]) {
    const podX = side * u * 18;
    ctx.fillStyle = '#1d2a58';
    ctx.fillRect(podX - u * 3, -u * 5, u * 6, u * 4);
    const spin = (Math.sin(time * 30 + side * 2) + 1) / 2;
    // 桨盘微光，让旋翼在暗背景里也能读出来。
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = NEON.cyan;
    ctx.fillRect(podX - u * 6, -u * 6.7, u * 12, u * 1.3);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(140,240,255,' + (0.42 + 0.35 * spin).toFixed(2) + ')';
    ctx.lineWidth = Math.max(1.6, u * 1.7);
    ctx.beginPath();
    ctx.moveTo(podX - u * 6, -u * 6);
    ctx.lineTo(podX + u * 6, -u * 6);
    ctx.stroke();
    if (Math.sin(time * 6 + (side < 0 ? 0 : Math.PI)) > 0) {
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = side < 0 ? NEON.magenta : NEON.amber;
      ctx.fillRect(podX + side * u * 5 - u, -u * 7, u * 2, u * 2);
      ctx.globalAlpha = 1;
    }
  }
  // 机身：双色面板 + 青色描边 + 前视窗 + 尾部航行灯。
  ctx.fillStyle = '#141d38';
  ctx.fillRect(-u * 11, -u * 6, u * 22, u * 10);
  ctx.fillStyle = '#223059';
  ctx.fillRect(-u * 11, -u * 6, u * 22, u * 4);
  ctx.strokeStyle = 'rgba(0,229,255,.8)';
  ctx.lineWidth = Math.max(1.4, u * 0.7);
  ctx.strokeRect(-u * 11, -u * 6, u * 22, u * 10);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = NEON.cyan;
  ctx.fillRect(u * 3.5, -u * 4.3, u * 5.5, u * 2.7);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#eaffff';
  ctx.fillRect(u * 7.4, -u * 3.9, u * 1.2, u * 1.8);
  if (Math.sin(time * 7 + 1.3) > 0) {
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = NEON.magenta;
    ctx.fillRect(-u * 10.5, -u * 4.8, u * 1.6, u * 1.6);
    ctx.globalAlpha = 1;
  }
  // 顶部琥珀信标。
  if (Math.sin(time * 5) > -0.3) {
    ctx.fillStyle = 'rgba(255,179,71,.4)';
    ctx.fillRect(-u * 2, -u * 6.3, u * 0.8, u * 0.4);
    ctx.fillStyle = 'rgba(255,179,71,.95)';
    ctx.fillRect(-u * 3, -u * 8.5, u * 2.2, u * 2.2);
  }
  // 悬挂快递箱 + 琥珀封条。
  ctx.fillStyle = '#141b33';
  ctx.fillRect(-u * 6, u * 4.5, u * 12, u * 5);
  ctx.fillStyle = 'rgba(255,179,71,.85)';
  ctx.fillRect(-u * 6, u * 6, u * 12, u * 1.4);
  ctx.restore();
}

// 竖直激光屏障对：上柱品红、下柱青色，塔身深色机匣 + 琥珀危险纹，
// 间隙一侧是发光激光刃口，两端有闪烁发射器。
export function laserGate(ctx, app, x, y, gap, scale = 1, time = 0) {
  const half = HALF_GATE * scale;
  const v = app.viewport;
  if (x + half + 16 < v.left || x - half - 16 > v.right) return;
  const length = Math.max(1080 * scale, v.bottom - y, y - v.top);
  for (const side of [-1, 1]) {
    const top = side < 0 ? y - gap / 2 - length : y + gap / 2;
    const edgeY = side < 0 ? y - gap / 2 : y + gap / 2;
    const hot = side < 0;
    const soft = hot ? '255,45,149' : '0,229,255';
    // 塔身与竖槽。
    ctx.fillStyle = hot ? '#29213f' : '#202a4e';
    ctx.fillRect(x - half, top, half * 2, length);
    ctx.fillStyle = 'rgba(164,194,255,.16)';
    ctx.fillRect(x - half + 14, top, 8, length);
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    ctx.fillRect(x + half - 22, top, 8, length);
    // 分段缝。
    ctx.fillStyle = 'rgba(5,8,24,.19)';
    for (let sy = top + 40; sy < top + length - 20; sy += 88) {
      ctx.fillRect(x - half + 4, sy, half * 2 - 8, 2);
    }
    // 刃口指向间隙的琥珀危险纹。
    ctx.strokeStyle = 'rgba(255,179,71,.85)';
    ctx.lineWidth = 4;
    for (let k = 0; k < 3; k++) {
      const cy = edgeY + side * (18 + k * 16);
      ctx.beginPath();
      ctx.moveTo(x - half + 14, cy + side * 9);
      ctx.lineTo(x, cy);
      ctx.lineTo(x + half - 14, cy + side * 9);
      ctx.stroke();
    }
    // 激光刃口：宽淡辉光 → 亮色 → 白芯，向间隙溢出光锥。
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.moveTo(x - half - 10, edgeY);
    ctx.lineTo(x + half + 10, edgeY);
    ctx.strokeStyle = 'rgba(' + soft + ',.22)';
    ctx.lineWidth = 18;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(' + soft + ',.55)';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = hot ? NEON.magentaHi : NEON.cyanHi;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // 激光向间隙溢出：扇形散射光线（纯描边，无填充，避免原生宿主透明度继承类问题）。
    for (let ray = -2; ray <= 2; ray++) {
      const rx = x + ray * half * 0.36;
      const spread = 14 + Math.abs(ray) * 10;
      ctx.strokeStyle = 'rgba(' + soft + ',' + (0.16 - Math.abs(ray) * 0.03).toFixed(2) + ')';
      ctx.lineWidth = 5 - Math.abs(ray);
      ctx.beginPath();
      ctx.moveTo(rx, edgeY + side * 6);
      ctx.lineTo(rx + ray * 7, edgeY + side * (34 + spread));
      ctx.stroke();
    }
    ctx.restore();
    // 两端发射器 + 琥珀指示灯。
    ctx.fillStyle = '#383354';
    ctx.fillRect(x - half - 12, edgeY - 7, 16, 14);
    ctx.fillRect(x + half - 4, edgeY - 7, 16, 14);
    const blink = 0.55 + 0.45 * Math.sin(time * 6 + x * 0.05 + (hot ? 1 : 2.4));
    ctx.fillStyle = 'rgba(255,179,71,' + blink.toFixed(2) + ')';
    ctx.fillRect(x - half - 7, edgeY - 3, 6, 6);
    ctx.fillRect(x + half + 1, edgeY - 3, 6, 6);
  }
}

// ---------------- 赛博按钮 ----------------

// 切角面板（octagon），霓虹双描边 + 琥珀角标。
export function button(ctx, app, rect, text, down = false) {
  const w = Math.min(rect.width, rect.height * 3.48) * (down ? 0.94 : 1);
  const y = rect.cy + (down ? 5 : 0);
  const x = rect.cx - w * 0.5, top = y - rect.height * 0.36, h = rect.height * 0.72;
  ctx.save();
  ctx.fillStyle = down ? '#101731' : '#0a0f24';
  panelPath(ctx, x, top, w, h, 14);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,45,149,.9)';
  panelPath(ctx, x, top, w, h, 14);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(0,229,255,.8)';
  panelPath(ctx, x + 4, top + 4, w - 8, h - 8, 10);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,179,71,.95)';
  for (const [ax, ay] of [[x, top], [x + w, top], [x, top + h], [x + w, top + h]]) {
    ctx.fillRect(ax - 3, ay - 3, 6, 6);
  }
  ctx.restore();
  label(ctx, app, text, rect.cx, y - w * 0.01, w * 0.118, w * 0.58, '#dffbff', 'rgba(4,8,22,.95)');
}

function panelPath(ctx, x, y, w, h, cut) {
  const c = Math.min(cut, w / 3, h / 3);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}
