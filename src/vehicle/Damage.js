import { Vector3 } from 'three';
export class Damage {
  constructor(car) {
    this.car = car; this.level = 0;
    this.parts = car.group.children.filter(m => m.isMesh && (m.material === car.paint || m.material === car.glass))
      .map(m => ({ m, original: m.geometry.attributes.position.array.slice() }));
  }
  // dir: unit vector in car space pointing from the centre to the struck side.
  hit(dir, force) {
    this.level = Math.min(1, this.level + force * 0.025);
    const v = new Vector3(), reach = Math.abs(dir.x) * 0.95 + Math.abs(dir.z) * 2.2;
    for (const { m } of this.parts) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).add(m.position);
        const k = v.dot(dir) - reach + 0.8;
        if (k <= 0) continue;
        v.addScaledVector(dir, -Math.min(k, 1) * Math.min(force * 0.02, 0.25) * (0.6 + 0.4 * Math.sin(v.x * 9 + v.y * 13 + v.z * 7))).sub(m.position);
        p.setXYZ(i, v.x, v.y, v.z);
      }
      p.needsUpdate = true; m.geometry.computeVertexNormals();
    }
    this.car.paint.roughness = 0.38 + this.level * 0.4;
  }
  repair() {
    this.level = 0; this.car.paint.roughness = 0.38;
    for (const { m, original } of this.parts) { m.geometry.attributes.position.array.set(original); m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); }
  }
}
