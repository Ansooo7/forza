import test from 'node:test';
import assert from 'node:assert';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Traffic } from '../src/game/Traffic.js';
import { Vehicle } from '../src/vehicle/Vehicle.js';
await RAPIER.init();
test('rivals do not disturb the parked player at start or on the grid', () => {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = 1 / 120;
  world.createCollider(RAPIER.ColliderDesc.cuboid(2000, 0.5, 2000).setTranslation(0, -0.5, 0));
  const car = new Vehicle(world), traffic = new Traffic(world, [0, 1, 2, 3, 4].map(() => new THREE.Group()));
  const run = () => { for (let n = 0; n < 240; n++) { car.update({ throttle: 0, brake: 0, steer: 0, handbrake: 1 }, 1 / 120); world.step(); car.afterStep(); } };
  const check = label => { const p = car.curr.p; console.log(label, p.toArray().map(v => +v.toFixed(2))); assert(Math.hypot(p.x, p.z) < 0.5 && Math.abs(p.y - 0.6) < 0.1); };
  run(); check('spawn'); traffic.grid(); run(); check('grid');
});
