import { art, play } from '../media.js';
import { button, clouds, courier, glint, label, sky, sprite, windGate } from '../paint.js';

// 推荐流只接收独立短按。试飞是一次完整的过门演示，不把自动飞行计入纪录。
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
      clouds(ctx, app, time * 28, app.viewport.bottom - 135);
      if (!app.box) return;
      const s = app.safe;
      const h = s.bottom - s.top;
      const cx = app.W / 2;
      const cy = s.top + h * 0.449;
      const band = app.centeredBand(cy - h * 0.16, cy + h * 0.16);
      const size = Math.min(band.width * 0.68, h * 0.308, 380);
      const arc = Math.sin(Math.PI * (trial ?? 0));
      if (trial !== null) {
        windGate(ctx, app, cx + (0.5 - trial) * 1050, cy - 60, size * 1.1, 0.83);
      }
      const titleY = s.top + h * 0.124;
      const title = app.centeredBand(s.top, titleY + h * 0.116);
      if (art.logo) sprite(ctx, 'logo', cx, titleY, Math.min(title.width * 0.95, h * 0.645, 702));
      else label(ctx, app, app.title, cx, titleY, 88, title.width);

      // 星芒沿浅弧排列；试飞时小鸟收小，确保围巾和翅尖也能过门。
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + 0.22;
        glint(ctx, cx + Math.cos(a) * size * 0.62, cy + Math.sin(a) * size * 0.48,
          10 + Math.sin(3 * time + i) * 6);
      }
      courier(ctx, cx + size * 0.05, cy + Math.sin(time * 3.2) * 10 - arc * 61,
        size * (1 - 0.32 * arc), -0.06 + Math.sin(time * 2) * 0.043, time * 0.68);
      const hintY = s.top + h * 0.645;
      const hint = trial !== null && trial < 0.62
        ? '穿过风门' : app.store.practiced ? '试飞成功！' : '点一下试飞';
      label(ctx, app, hint, cx, hintY, 38, band.width, '#fffdf1');
      const resume = app.store.flight?.phase === 'flying';
      button(ctx, app, entry, resume ? '继续投递' : '开始投递', press?.entry);
    },
  };
}
