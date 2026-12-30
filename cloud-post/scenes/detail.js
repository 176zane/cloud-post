import { advance, BIRD_X, createFlight, flap } from '../flight.js';
import { play } from '../media.js';
import { button, drone, glint, label, laserGate, neonText, sky } from '../paint.js';

export function createScene() {
  let app, flight, retry;
  let time = 0;
  let paused = false;
  let endAge = 0;
  let stampAge = 1;
  let record = false;

  function layout() {
    const s = app.safe;
    retry = app.placeCenteredHitbox({
      width: 420, height: 122, preferredY: s.top + (s.bottom - s.top) * 0.69,
    });
  }

  return {
    mount(host) {
      app = host;
      const previous = app.store.flight;
      flight = previous?.phase === 'flying' ? previous : createFlight();
      app.store.flight = flight;
      // 从推荐流回来时等待玩家主动续飞，分包、转场和切后台均不消耗航程。
      paused = flight.phase === 'flying';
      layout();
    },
    onLayout: layout,
    cancelPress() { paused = flight.phase === 'flying'; },
    unmount() {},
    onPointer(type, p) {
      // 详情在按下瞬间给升力，不等手指抬起。结算有很短的保护期，防止
      // 原本想补救的最后一次推进误触下一局。
      if (type !== 'pointerdown' || !app.box || !app.isPointInteractive(p)) return;
      if (flight.phase === 'over' && endAge < 0.32) return;
      paused = false;
      flap(flight);
      play('flap');
      app.invalidate();
    },
    update(dt) {
      time += dt;
      stampAge += dt;
      if (flight.phase === 'over') {
        endAge += dt;
        return endAge < 0.8;
      }
      if (paused || flight.phase === 'ready' || !app.box) return true;
      const before = flight.score;
      advance(flight, dt);
      if (flight.score > before) {
        stampAge = 0;
        play('stamp');
      }
      if (flight.phase === 'over') {
        endAge = 0;
        stampAge = 1;
        record = flight.score > app.store.best;
        app.store.recordBest(flight.score);
        play('land');
        app.vibrate();
      }
      return true;
    },
    render(ctx) {
      const f = flight;
      sky(ctx, app, time, f.distance);
      if (!app.box) return;
      const s = app.safe;
      const cx = app.W / 2;
      const h = s.bottom - s.top;
      const width = app.box.right - app.box.left;
      const ended = f.phase === 'over';
      const waiting = f.phase === 'ready';
      if (!ended) {
        for (const gate of f.gates) {
          laserGate(ctx, app, gate.x, gate.y, gate.gap, 1, time);
          if (!gate.passed && gate.x > BIRD_X && gate.x < app.viewport.right + 40) {
            glint(ctx, gate.x + 38, gate.y - 24, 10 + Math.sin(time * 5) * 4);
          }
        }
        // 青色数据流尾迹标记无人机最近的航迹。
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(0,229,255,.5)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 13]);
        ctx.beginPath();
        ctx.moveTo(BIRD_X - 28, f.y + Math.sin(time * 5) * 5);
        ctx.quadraticCurveTo(BIRD_X - 105, f.y - 12, BIRD_X - 178, f.y + 9);
        ctx.stroke();
        ctx.restore();
        const angle = Math.min(1.05, f.vy / 1350);
        drone(ctx, BIRD_X, f.y + (waiting ? Math.sin(time * 3.8) * 10 : 0),
          waiting ? 154 : 116, angle, time);
      }
      if (ended) {
        // 结算直接换成任务回报画面，不弹出遮挡宿主导航的面板。
        const y = s.top + h * 0.24;
        drone(ctx, cx, y, Math.min(211, h * 0.18), -0.12, time);
        neonText(ctx, app, record ? '新纪录！' : '任务结束', cx, y + h * 0.118, 69, width,
          '#ffd6ec', 'rgba(255,45,149,.9)');
        neonText(ctx, app, `穿越 ${f.score} 道屏障`, cx, y + h * 0.22, 57, width,
          '#eafcff', 'rgba(0,229,255,.8)');
        label(ctx, app, `最高 ${app.store.best} 分`, cx, y + h * 0.292, 36, width, '#9fb4d8');
        button(ctx, app, retry, '再飞一次');
        return;
      }
      const pulse = Math.max(0, 1 - stampAge * 2.5);
      // 顶部居中霓虹数字计分器。
      neonText(ctx, app, String(f.score), cx, s.top + 81, 106 + pulse * 26, width,
        '#ccf9ff', 'rgba(0,229,255,.95)');
      label(ctx, app, '最高 ' + app.store.best, cx, s.top + 166, 32, width, '#8fa0c8');
      if (waiting || paused) {
        const y = s.top + h * 0.61;
        neonText(ctx, app, paused ? '轻点继续' : '轻点屏幕起飞', cx, y, 49, width,
          '#eafcff', 'rgba(0,229,255,.85)');
        if (waiting) label(ctx, app, '点按上升，穿过激光屏障', cx, y + 66, 30, width, '#8fa0c8');
      }
      if (pulse > 0) {
        neonText(ctx, app, '+1', BIRD_X + 75, f.y - 148 + pulse * 68, 42, 112,
          '#ffe2b0', 'rgba(255,179,71,.9)');
      }
    },
  };
}
