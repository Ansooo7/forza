import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
// Faces +z. Side profiles are extruded with a bevel for a smooth shell.
export class Car {
  constructor(color = 0x2a2d33) {
    const g = this.group = new THREE.Group();
    const M = p => new THREE.MeshPhysicalMaterial(p);
    const paint = this.paint = M({ color, metalness: 0.55, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2 });
    const glass = this.glass = M({ color: 0x0c1520, metalness: 0.9, roughness: 0.05 });
    const black = M({ color: 0x0b0b0d, roughness: 0.75 });
    const rim = M({ color: 0xc9ced6, metalness: 1, roughness: 0.25 });
    this.head = M({ color: 0xffffff, emissive: 0xddeeff, emissiveIntensity: 0.3 });
    this.tail = M({ color: 0x550000, emissive: 0xff0000, emissiveIntensity: 0.4 });
    this.reverse = M({ color: 0x999999, emissive: 0xffffff, emissiveIntensity: 0 });
    const add = (geo, mat, x = 0, y = 0, z = 0, parent = g) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
    };
    const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, r);
    const profile = (pts, width, bevel) => {
      const s = new THREE.Shape();
      s.moveTo(...pts[0]);
      s.splineThru(pts.slice(1).map(p => new THREE.Vector2(...p)));
      const e = new THREE.ExtrudeGeometry(s, { depth: width, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 24 });
      return e.translate(0, 0, -width / 2).rotateY(-Math.PI / 2);
    };
    add(profile([[-2.1, 0.4], [-2.15, 0.85], [-1.6, 0.98], [-0.6, 0.94], [0.7, 0.9], [1.7, 0.72], [2.15, 0.52], [2.05, 0.38], [-2.1, 0.4]], 1.6, 0.11), paint);
    add(profile([[-1.3, 0.95], [-0.7, 1.32], [-0.1, 1.38], [0.35, 1.28], [1, 0.9], [-1.3, 0.95]], 1.3, 0.07), glass);
    add(box(1.2, 0.05, 0.75), paint, 0, 1.45, -0.25);              // roof
    add(box(1.75, 0.06, 0.32), paint, 0, 1.19, -1.95);             // spoiler
    for (const s of [-1, 1]) {
      add(box(0.06, 0.2, 0.1), black, s * 0.6, 1.07, -1.95);
      add(box(0.24, 0.12, 0.14, 0.05), paint, s * 0.98, 1.05, 0.7); // mirror
      add(box(0.08, 0.14, 2.3), black, s * 0.9, 0.38, 0);           // skirt
      add(box(0.45, 0.09, 0.08), this.head, s * 0.55, 0.64, 2.17);
      add(box(0.55, 0.08, 0.08), this.tail, s * 0.52, 0.8, -2.24);
      add(box(0.14, 0.06, 0.06), this.reverse, s * 0.2, 0.62, -2.26);
      add(new THREE.CylinderGeometry(0.09, 0.09, 0.25, 20).rotateX(Math.PI / 2), rim, s * 0.5, 0.42, -2.18);
    }
    add(box(1.4, 0.16, 0.12), black, 0, 0.42, 2.18);               // splitter/intake
    this.wheels = [];
    for (const z of [1.38, -1.35]) for (const x of [-0.92, 0.92]) {
      const hub = new THREE.Group(); hub.position.set(x, 0.38, z); g.add(hub);
      const spin = new THREE.Group(); hub.add(spin);
      const side = Math.sign(x);
      add(new THREE.TorusGeometry(0.27, 0.11, 16, 40).rotateY(Math.PI / 2), black, 0, 0, 0, spin);
      add(new THREE.TorusGeometry(0.23, 0.025, 8, 40).rotateY(Math.PI / 2), rim, side * 0.09, 0, 0, spin);
      for (let n = 0; n < 5; n++)
        add(box(0.04, 0.44, 0.05), rim, side * 0.08, 0, 0, spin).rotation.x = n * Math.PI / 5;
      add(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 32).rotateZ(Math.PI / 2), rim, 0, 0, 0, spin); // disc
      add(box(0.07, 0.1, 0.18), paint, side * 0.02, 0.13, -0.05, hub);                              // caliper
      this.wheels.push({ hub, spin, front: z > 0 });
    }
    this.cabin = new THREE.Group(); g.add(this.cabin); this.cabin.visible = false;
    add(box(1.5, 0.14, 0.35, 0.05), black, 0, 1.02, 0.6, this.cabin);
    this.steering = new THREE.Group(); this.steering.position.set(0.36, 1.06, 0.38); this.cabin.add(this.steering);
    add(new THREE.TorusGeometry(0.16, 0.025, 12, 40), black, 0, 0, 0, this.steering);
    add(box(0.3, 0.03, 0.02), rim, 0, 0, 0, this.steering);
    add(box(1.7, 0.05, 0.05), this.tail, 0, 0.9, -2.23);
    this.flames = [-0.5, 0.5].map(x => { const f = add(new THREE.ConeGeometry(0.09, 0.7, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4ab0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending }), x, 0.42, -2.6); f.visible = false; return f; });
    this.beams = [-0.55, 0.55].map(x => {
      const l = new THREE.SpotLight(0xdde8ff, 0, 70, 0.45, 0.6, 1.4);
      l.position.set(x, 0.65, 2.2); l.target.position.set(x, 0, 14); g.add(l, l.target); return l;
    });
  }
  toggleLights() {
    this.lightsOn = !this.lightsOn;
    this.beams.forEach(l => l.intensity = this.lightsOn ? 120 : 0);
    this.head.emissiveIntensity = this.lightsOn ? 3 : 0.3;
  }
  sync(v, input, alpha, dt) {
    this.group.quaternion.slerpQuaternions(v.prev.q, v.curr.q, alpha);
    this.group.position.set(0, -0.6, 0).applyQuaternion(this.group.quaternion)
      .add(new THREE.Vector3().lerpVectors(v.prev.p, v.curr.p, alpha));
    this.steering.rotation.z = -v.steerAngle * 3;
    this.wheels.forEach((w, n) => {
      w.hub.position.y = 0.6 - v.wheels[n].length;
      if (w.front) w.hub.rotation.y = v.steerAngle;
      if (w.front || !input.handbrake) w.spin.rotation.x += v.speed / 0.38 * dt;
    });
    const braking = v.reversing ? input.throttle : input.brake;
    this.tail.emissiveIntensity = braking || input.handbrake ? 4 : 0.4;
    this.reverse.emissiveIntensity = v.reversing ? 3 : 0;
  }
}
