import * as THREE from 'three';
const SMOKE = 300, MARKS = 1200, DROPS = 2500;
export class Effects {
  constructor(scene) {
    const buffer = (n, size) => new THREE.BufferAttribute(new Float32Array(n * size), size);
    const make = (Type, attr, mat) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', attr);
      const o = new Type(g, mat); o.frustumCulled = false; scene.add(o); return o;
    };
    this.smoke = make(THREE.Points, buffer(SMOKE, 3), new THREE.PointsMaterial({ color: 0xcccccc, size: 1.1, transparent: true, opacity: 0.16, depthWrite: false }));
    this.marks = make(THREE.Mesh, buffer(MARKS * 6, 3), new THREE.MeshBasicMaterial({ color: 0x08080a, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
    this.rain = make(THREE.LineSegments, buffer(DROPS * 2, 3), new THREE.LineBasicMaterial({ color: 0xaac4e0, transparent: true, opacity: 0.45 }));
    this.rain.visible = false;
    this.drops = Array.from({ length: DROPS }, () => [Math.random() * 60 - 30, Math.random() * 25, Math.random() * 60 - 30]);
    this.life = new Float32Array(SMOKE); this.next = 0; this.mark = 0; this.last = [];
    this.smoke.geometry.attributes.position.array.fill(-999);
  }
  update(car, sliding, camera, dt) {
    const sp = this.smoke.geometry.attributes.position, mp = this.marks.geometry.attributes.position;
    [2, 3].forEach(n => {
      const w = car.wheels[n];
      if (!sliding || !w.hub || !w.ground) { this.last[n] = null; return; }
      const p = w.ground, last = this.last[n];
      if (dt > 0) { const i = this.next++ % SMOKE; this.life[i] = 1.2; sp.setXYZ(i, p.x + Math.random() - 0.5, p.y + 0.3, p.z + Math.random() - 0.5); }
      if (last && last.distanceTo(p) > 0.25) {
        const d = p.clone().sub(last), s = new THREE.Vector3(d.z, 0, -d.x).normalize().multiplyScalar(0.14);
        const q = [last.clone().add(s), last.clone().sub(s), p.clone().add(s), p.clone().add(s), last.clone().sub(s), p.clone().sub(s)];
        const at = (this.mark++ % MARKS) * 6;
        q.forEach((v, k) => mp.setXYZ(at + k, v.x, v.y + 0.12, v.z));
        mp.needsUpdate = true;
      }
      if (!last || last.distanceTo(p) > 0.25) this.last[n] = p.clone();
    });
    for (let i = 0; i < SMOKE; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      sp.setY(i, this.life[i] > 0 ? sp.getY(i) + 1.4 * dt : -999);
    }
    sp.needsUpdate = true;
    if (!this.rain.visible) return;
    const rp = this.rain.geometry.attributes.position, c = camera.position;
    this.drops.forEach((d, i) => {
      d[1] = (d[1] - 22 * dt + 25) % 25;
      const x = c.x + d[0], y = c.y - 8 + d[1], z = c.z + d[2];
      rp.setXYZ(i * 2, x, y, z); rp.setXYZ(i * 2 + 1, x + 0.05, y + 0.7, z);
    });
    rp.needsUpdate = true;
  }
}
