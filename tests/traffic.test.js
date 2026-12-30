import test from 'node:test';
import assert from 'node:assert';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Traffic } from '../src/game/Traffic.js';
import { Damage } from '../src/vehicle/Damage.js';
import { Car } from '../src/vehicle/Car.js';
await RAPIER.init();
test('rivals race forward', () => {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), t = new Traffic(world, [new THREE.Group(), new THREE.Group()]);
  t.grid(); const z = t.cars[0].mesh.position.z;
  for (let i = 0; i < 240; i++) { t.step(null, 1 / 120); world.step(); }
  assert(t.cars[0].mesh.position.z > z + 8);
});
test('crash dents the car and repair restores it', () => {
  const car = new Car(), d = new Damage(car), a = d.parts[0].m.geometry.attributes.position.array, before = a.slice();
  d.hit(new THREE.Vector3(0, 0, 1), 10); assert(d.level > 0 && a.some((v, i) => v !== before[i]));
  d.repair(); assert(a.every((v, i) => v === before[i]));
});
