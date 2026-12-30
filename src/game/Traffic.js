import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { samples, nearest, heightAt } from '../world/Road.js';
const N = samples.length;
const GAP = samples.reduce((a, s, i) => a + s.p.distanceTo(samples[(i + 1) % N].p), 0) / N;
export const START = samples.indexOf(nearest(0, 20).s);
export class Traffic {
  // meshes: one Object3D per rival, origin at ground level.
  constructor(world, meshes) {
    this.cars = meshes.map((mesh, n) => {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
      world.createCollider(RAPIER.ColliderDesc.cuboid(0.95, 0.4, 2.15).setTranslation(0, 0.7, 0), body);
      return { mesh, body, n };
    });
    this.free();
  }
  free() { this.racing = false; this.cars.forEach((c, n) => Object.assign(c, { at: START + 40 + n * 130, lane: n % 2 ? 3.5 : -3.5, dir: n % 2 ? -1 : 1, top: 18 + n * 2, v: 0 })); this.step(null, 0, true); }
  grid() { this.racing = true; this.cars.forEach((c, n) => Object.assign(c, { at: START + (8 + n * 6) / GAP, lane: n % 2 ? 3 : -3, dir: 1, top: 43 + n * 3, v: 0 })); this.step(null, 0, true); }
  step(player, dt, snap) {
    for (const c of this.cars) {
      const i = ((Math.floor(c.at) % N) + N) % N, f = c.at - Math.floor(c.at), a = samples[i], b = samples[(i + 1) % N];
      const ahead = samples[(i + c.dir * 15 + N) % N];
      let want = c.top * Math.max(0.45, 1 - a.t.angleTo(ahead.t) * 0.7);
      const p = c.mesh.position;
      if (player) { // brake rather than shove a car in front
        const dx = player.x - p.x, dz = player.z - p.z, fwd = (dx * a.t.x + dz * a.t.z) * c.dir;
        if (fwd > 0 && fwd < 12 && Math.abs(dx * a.t.z - dz * a.t.x) < 2.5) want = 0;
      }
      c.v += Math.max(-20 * dt, Math.min(8 * dt, want - c.v));
      c.at += c.dir * c.v * dt / GAP;
      const x = a.p.x + (b.p.x - a.p.x) * f + a.t.z * c.lane, z = a.p.z + (b.p.z - a.p.z) * f - a.t.x * c.lane;
      p.set(x, heightAt(x, z) + 0.05, z);
      c.mesh.rotation.y = Math.atan2(a.t.x * c.dir, a.t.z * c.dir);
      if (snap) { c.body.setTranslation(p, true); c.body.setRotation(c.mesh.quaternion, true); } // teleport: no sweep through other cars
      c.body.setNextKinematicTranslation(p); c.body.setNextKinematicRotation(c.mesh.quaternion);
    }
  }
  position(progress) { return 1 + this.cars.filter(c => (c.at - START) / N > progress).length; }
}
