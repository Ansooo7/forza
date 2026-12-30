import test from 'node:test';
import assert from 'node:assert';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { heightAt } from '../src/world/Road.js';
import { Chunks } from '../src/world/Chunks.js';
import { Vehicle } from '../src/vehicle/Vehicle.js';
await RAPIER.init();
test('start is flat, chunks stream, car drives on terrain', () => {
  assert(Math.abs(heightAt(0, 60)) < 0.3);
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = 1 / 120;
  const chunks = new Chunks(new THREE.Scene(), world), car = new Vehicle(world);
  let t = performance.now(); chunks.update({ x: 0, z: 0 }, 49);
  console.log('load ms', Math.round(performance.now() - t)); world.step();
  for (let n = 0; n < 600; n++) { car.update({ throttle: 1, brake: 0, steer: 0, handbrake: 0 }, 1 / 120); world.step(); car.afterStep(); }
  console.log('car', car.curr.p.toArray().map(v => +v.toFixed(1)));
  assert(car.curr.p.z > 60 && car.curr.p.y > 0.3);
  chunks.update({ x: 2000, z: 0 }, 1); assert(chunks.live.size < 5);
});
