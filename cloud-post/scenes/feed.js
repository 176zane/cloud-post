import { play } from '../media.js';
import { button, drone, glint, laserGate, neonText, sky } from '../paint.js';

// 推荐流只接收独立短按。试飞是一次完整的穿门演示，不把自动飞行计入纪录。
export function createScene() {
  let app, entry;
  let press = null;
  let time = 0;
  let trial = null;

  function layout() {
    const s = app.safe;
    entry = app.placeCenteredHitbox({
      width: 436, height: 126, preferredY: s.bottom - 124, bottomGap: 32,
    });
  }

  function inEntry(p) {
    return Math.abs(p.x - entry.cx) <= entry.width / 2 &&
      Math.abs(p.y - entry.cy) <= entry.height / 2;
  }

  return {
    mount(host) {
      app = host;
      layout();
    },
    onLayout: layout,
    unmount() { press = null; },
    cancelPress() { press = null; },
    onPointer(type, p, event) {
      if (!app.box) return;
      if (type === 'pointerdown') {
        if (!press && app.isPointInteractive(p)) {
          press = { id: event.pointerId, p, entry: inEntry(p), start: performance.now() };
        }
        return;
      }
      if (!press || press.id !== event.pointerId) return;
      if (type === 'pointercancel' || Math.hypot(p.x - press.p.x, p.y - press.p.y) > 24) {
        press = null;
        return;
      }
      if (type !== 'pointerup') return;
      const tap = press;
      press = null;
      if (performance.now() - tap.start > 650 || !app.isPointInteractive(p)) return;
      if (tap.entry && inEntry(p)) return 'enter-detail';
      if (!tap.entry && trial === null) {
        trial = 0;
        play('flap');
      }
    },
    update(dt) {
      time += dt;
      if (trial !== null) {
        const prev = trial;
        trial += dt / 1.4;
        if (prev < 0.62 && trial >= 0.62) {
          app.store.practiced = true;
          play('stamp');
        }
        if (trial >= 1) trial = null;
      }
    },
    render(ctx) {
      sky(ctx, app, time);
      if (!app.box) return;
      const s = app.safe;
      const h = s.bottom - s.top;
      const cx = app.W / 2;
      const cy = s.top + h * 0.449;
      const band = app.centeredBand(cy - h * 0.16, cy + h * 0.16);
      const size = Math.min(band.width * 0.68, h * 0.308, 380);
      const arc = Math.sin(Math.PI * (trial ?? 0));
      // 试飞时无人机收小，确保机臂和旋翼也能过门。
      if (trial !== null) {
        laserGate(ctx, app, cx + (0.5 - trial) * 1050, cy - 60, size * 1.1, 0.83, time);
      }
      const titleY = s.top + h * 0.15;
      const title = app.centeredBand(s.top, titleY + h * 0.16);
      // 将标题组整体下移并放大，居中组成霓虹街机招牌。
      const mainTitle = app.title.endsWith('穿城') ? app.title.slice(0, -2) : app.title;
      const subTitle = app.title.endsWith('穿城') ? '穿城' : '';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(0,229,255,.62)';
      ctx.fillRect(cx - title.width * 0.25, titleY - 57, title.width * 0.5, 2);
      ctx.fillStyle = 'rgba(255,45,149,.8)';
      ctx.fillRect(cx - title.width * 0.18, titleY - 51, title.width * 0.36, 2);
      ctx.restore();
      neonText(ctx, app, 'NEON  /  FLIGHT  07', cx, titleY - 35, 16, title.width * 0.8, '#9df7ff', 'rgba(0,229,255,.7)');
      neonText(ctx, app, mainTitle, cx, titleY + 8, 102, title.width * 0.98, '#fff3fc', 'rgba(255,45,149,1)');
      if (subTitle) neonText(ctx, app, subTitle, cx, titleY + 78, 52, title.width * 0.7, '#c8fbff', 'rgba(0,229,255,1)');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,45,149,.65)';
      ctx.fillRect(cx - title.width * 0.36, titleY + 112, title.width * 0.72, 3);
      ctx.fillStyle = 'rgba(0,229,255,.5)';
      ctx.fillRect(cx - title.width * 0.22, titleY + 119, title.width * 0.44, 2);
      ctx.restore();

      // 全息光点沿浅弧环绕待命的无人机。
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + 0.22;
        glint(ctx, cx + Math.cos(a) * size * 0.62, cy + Math.sin(a) * size * 0.48,
          10 + Math.sin(3 * time + i) * 6);
      }
      drone(ctx, cx + size * 0.05, cy + Math.sin(time * 3.2) * 10 - arc * 61,
        size * (1 - 0.32 * arc), -0.06 + Math.sin(time * 2) * 0.043, time);
      const hintY = s.top + h * 0.645;
      const hint = trial !== null && trial < 0.62
        ? '穿过激光屏障' : app.store.practiced ? '试飞成功！' : '点一下试飞';
      neonText(ctx, app, hint, cx, hintY, 38, band.width, app.store.practiced && trial === null ? '#c9f7ff' : '#eafcff', 'rgba(0,229,255,.85)');
      const resume = app.store.flight?.phase === 'flying';
      button(ctx, app, entry, resume ? '继续飞行' : '开始飞行', press?.entry);
    },
  };
}
