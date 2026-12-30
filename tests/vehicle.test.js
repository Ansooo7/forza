import test from 'node:test';
import assert from 'node:assert';
import RAPIER from '@dimforge/rapier3d-compat';
import { Vector3 } from 'three';
import { Vehicle } from '../src/vehicle/Vehicle.js';
await RAPIER.init();
function setup() {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = 1 / 120;
  world.createCollider(RAPIER.ColliderDesc.cuboid(2000, 0.5, 2000).setTranslation(0, -0.5, 0));
  const car = new Vehicle(world);
  const run = (i, sec) => { for (let n = 0; n < sec * 120; n++) { car.update({ throttle: 0, brake: 0, steer: 0, handbrake: 0, ...i }, 1 / 120); world.step(); car.afterStep(); } };
  const state = () => {
    const fwd = new Vector3(0, 0, 1).applyQuaternion(car.curr.q), vel = new Vector3().copy(car.body.linvel());
    return { y: car.curr.p.y, x: car.curr.p.x, upright: new Vector3(0, 1, 0).applyQuaternion(car.curr.q).y,
      kmh: car.speed * 3.6, slip: vel.length() > 2 ? fwd.angleTo(vel) * 57.3 : 0 };
  };
  run({}, 2);
  return { run, state };
}
const log = (n, s) => console.log(n, JSON.stringify(s, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v));
test('rests, accelerates and brakes', () => {
  const { run, state } = setup(); let s = state(); log('rest', s);
  assert(Math.abs(s.y - 0.6) < 0.05 && Math.abs(s.kmh) < 1);
  run({ throttle: 1 }, 6); s = state(); log('6s', s); assert(s.kmh > 100 && Math.abs(s.x) < 1);
  run({ brake: 1 }, 3); s = state(); log('braked', s); assert(s.kmh < 20);
  run({ brake: 1 }, 4); assert(state().kmh < -5);
});
test('steers left and stays upright', () => {
  const { run, state } = setup(); run({ throttle: 1 }, 4); run({ throttle: 1, steer: 1 }, 1.5);
  const s = state(); log('turn', s); assert(s.x > 3 && s.upright > 0.9);
});
test('handbrake breaks the rear loose', () => {
  const { run, state } = setup(); run({ throttle: 1 }, 4); run({ handbrake: 1, steer: 1 }, 1);
  const s = state(); log('drift', s); assert(s.slip > 15 && s.upright > 0.9);
});
