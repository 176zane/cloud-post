// 所有距离使用 720 × 1560 设计坐标。机臂、旋翼和货箱只做装饰，碰撞圆收在机身内。
export const BIRD_X = 208;
export const RADIUS = 34;
export const HALF_GATE = 66;
export const FLOOR = 1390;
const CEILING = 186;
const GRAVITY = 1620;
const SPACING = 500;

export function difficulty(score) {
  const level = Math.min(8, Math.floor(score / 5));
  return { speed: 236 + level * 15, gap: 416 - level * 16 };
}

export function createFlight() {
  return {
    phase: 'ready', score: 0, y: 772, vy: 0, distance: 0,
    gates: [{ x: 654, y: 746, gap: difficulty(0).gap, passed: false }],
  };
}

export function flap(f) {
  if (f.phase === 'over') Object.assign(f, createFlight());
  f.phase = 'flying';
  // 重置而非叠加上升速度，避免快速点按积累过大的冲量（推进器脉冲）。
  f.vy = -514;
}

function hitsGate(f, gate) {
  // 计算圆心到最近门角的距离，贴着圆角通过时不按整个包围盒判负。
  const dx = Math.max(0, Math.abs(gate.x - BIRD_X) - HALF_GATE);
  const dy = Math.max(0, gate.gap / 2 - Math.abs(f.y - gate.y));
  return dx * dx + dy * dy <= RADIUS * RADIUS;
}

export function advance(f, elapsed, random = Math.random) {
  if (f.phase !== 'flying' || !Number.isFinite(elapsed) || elapsed <= 0) return;
  const { speed, gap } = difficulty(f.score);
  // 一次长帧也必须经过接触点。每个子步最多水平移动 3 个设计像素。
  while (elapsed > 0) {
    const dt = Math.min(elapsed, 1 / 120);
    elapsed -= dt;
    f.distance += dt * speed;
    f.y += dt * (f.vy + GRAVITY * dt / 2);
    f.vy = Math.min(900, f.vy + GRAVITY * dt);
    if (f.y < CEILING + RADIUS) {
      f.y = CEILING + RADIUS;
      f.vy = 0;
    }
    for (const gate of f.gates) gate.x -= dt * speed;
    if (f.y + RADIUS >= FLOOR || f.gates.some(g => hitsGate(f, g))) {
      f.y = Math.min(f.y, FLOOR - RADIUS);
      f.phase = 'over';
      return;
    }
    for (const gate of f.gates) {
      if (!gate.passed && gate.x + HALF_GATE < BIRD_X - RADIUS) {
        gate.passed = true;
        f.score++;
      }
    }
    // 只保留屏幕附近几道光门。限制相邻落差，确保高速下仍有可行航线。
    if (f.gates[0].x < -300) f.gates.shift();
    const last = f.gates[f.gates.length - 1];
    if (last.x < 600) {
      const y = Math.max(545, Math.min(1050, last.y + (random() - 0.5) * 440));
      f.gates.push({ x: last.x + SPACING, y, gap, passed: false });
    }
  }
}
