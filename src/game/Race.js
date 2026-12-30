import * as THREE from 'three';
import { samples, nearest, heightAt } from '../world/Road.js';
const N = samples.length;
export class Race {
  constructor(scene) {
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(8, 0.35, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffcf33 }));
    this.ring.visible = false; scene.add(this.ring);
    this.score = 0; this.run = 0; this.mult = 1; this.idle = 0; this.active = false; this.message = 'Press Enter to start a lap';
    try { this.best = +localStorage.getItem('hr-best') || 0; } catch { this.best = 0; }
  }
  start(car) {
    const i = samples.indexOf(nearest(0, 20).s), s = samples[i];
    car.place(s.p.x, heightAt(s.p.x, s.p.z) + 0.65, s.p.z, Math.atan2(s.t.x, s.t.z));
    this.points = Array.from({ length: 10 }, (_, k) => samples[(i + (k + 1) * N / 10) % N]);
    this.next = 0; this.time = 0; this.active = true; this.place = 1; this.show();
  }
  show() {
    const s = this.points[this.next];
    this.ring.position.set(s.p.x, heightAt(s.p.x, s.p.z) + 2, s.p.z);
    this.ring.rotation.y = Math.atan2(s.t.x, s.t.z); this.ring.visible = true;
  }
  update(pos, speed, slip, dt) {
    if (slip > 12 && slip < 110 && speed > 10) {
      this.idle = 0; this.mult = Math.min(5, this.mult + dt * 0.5); this.run += speed * slip * dt * 0.1 * this.mult;
    } else if ((this.idle += dt) > 1.5) { this.score += Math.round(this.run); this.run = 0; this.mult = 1; }
    if (!this.active) return;
    this.time += dt;
    this.message = `Checkpoint ${this.next + 1}/10, ${this.time.toFixed(1)} s`;
    if (Math.hypot(pos.x - this.ring.position.x, pos.z - this.ring.position.z) > 14) return;
    if (++this.next < 10) return this.show();
    this.active = false; this.ring.visible = false;
    if (!this.best || this.time < this.best) { this.best = this.time; try { localStorage.setItem('hr-best', this.time); } catch {} }
    this.message = `Finished in ${this.time.toFixed(1)} s, reward ${Math.round(100000 / this.time)} credits`;
  }
}
