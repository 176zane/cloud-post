import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFlight, flap, advance, difficulty, BIRD_X, HALF_GATE, RADIUS } from '../cloud-post/flight.js';

test('等待起飞不消耗航程，点按给定向上速度，随后自然下降', () => {
  const f = createFlight();
  const initial = f.y;
  advance(f, 2);
  assert.equal(f.y, initial);
  flap(f);
  advance(f, 0.15);
  assert.ok(f.y < initial);
  advance(f, 0.35);
  assert.ok(f.vy > 0);
  flap(f);
  assert.ok(f.vy < 0);
});

test('碰到上、下门柱立即结束，不能穿墙计分', () => {
  for (const sign of [1, -1]) {
    const f = createFlight();
    flap(f);
    const g = f.gates[0];
    g.x = BIRD_X;
    f.y = g.y + sign * g.gap / 2;
    advance(f, 1 / 30);
    assert.equal(f.phase, 'over');
    assert.equal(f.score, 0);
  }
});

test('完全通过才记一次，失败冻结，重新起飞清空本局', () => {
  const f = createFlight();
  flap(f);
  const g = f.gates[0];
  g.x = BIRD_X - HALF_GATE - RADIUS + 6;
  f.y = g.y;
  advance(f, 0.01);
  assert.equal(f.score, 0);
  advance(f, 0.13);
  advance(f, 0.1);
  assert.equal(f.score, 1);
  advance(f, 2);
  assert.equal(f.phase, 'over');
  const end = structuredClone(f);
  advance(f, 1);
  assert.deepEqual(f, end);
  flap(f);
  assert.equal(f.phase, 'flying');
  assert.equal(f.score, 0);
});

test('每五分提速，难度封顶，低帧率和高帧率下都能持续过门', () => {
  assert.deepEqual(difficulty(0), difficulty(4));
  assert.ok(difficulty(5).speed > difficulty(4).speed);
  assert.deepEqual(difficulty(1000), difficulty(50));
  for (const fps of [24, 60, 120]) {
    const f = createFlight();
    flap(f);
    // 用实际升力和重力跑完整航程，不修改角色位置，也不跳过碰撞。
    for (let tick = 0; tick < 60 * fps && f.phase === 'flying'; tick++) {
      const gate = f.gates.find(g => !g.passed);
      if (f.vy > 0 && f.y > gate.y + 42) flap(f);
      advance(f, 1 / fps, () => 0.65);
    }
    assert.ok(f.score >= 25, `fps=${fps} 得分=${f.score}`);
    assert.ok(f.gates.length <= 4);
  }
});
