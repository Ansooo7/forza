import test from 'node:test';
import assert from 'node:assert';
import * as THREE from 'three';
import { Race } from '../src/game/Race.js';
import { Effects } from '../src/gfx/Effects.js';
test('a lap finishes through ten checkpoints and drift scores', () => {
  const race = new Race(new THREE.Scene());
  race.start({ place() {} });
  for (let i = 0; i < 10; i++) race.update(race.ring.position.clone(), 30, 30, 1);
  assert(!race.active && race.best > 0 && race.run > 0);
});
test('effects update without errors', () => {
  const fx = new Effects(new THREE.Scene()); fx.rain.visible = true;
  const w = x => ({ hub: true, ground: new THREE.Vector3(x, 0, 0) });
  for (let x = 0; x < 3; x++) fx.update({ wheels: [w(x), w(x), w(x), w(x)] }, true, new THREE.PerspectiveCamera(), 0.1);
  assert(fx.mark > 0);
});
