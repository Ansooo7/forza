import RAPIER from '@dimforge/rapier3d-compat';
import { Vector3 as V, Quaternion as Q } from 'three';

export const SPEC = {
  mass: 1300, torque: 420, gears: [3.2, 2.1, 1.5, 1.15, 0.92, 0.76], final: 3.7,
  grip: [1.45, 1.55], spring: 35000, damper: 4200, antiRoll: 9000,
  brake: 16000, steer: 0.6, downforce: 1.2, drag: 0.42
};
const R = 0.38, REST = 0.31, UP = new V(0, 1, 0);
const point0 = (w, up) => w.mount.clone().addScaledVector(up, -w.hit.timeOfImpact);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export class Vehicle {
  constructor(world, spec = SPEC) {
    this.world = world; this.spec = spec;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 0.62, 0).setCanSleep(false)
      .setAdditionalMassProperties(spec.mass, { x: 0, y: -0.2, z: 0 }, { x: 2000, y: 2200, z: 700 }, { x: 0, y: 0, z: 0, w: 1 }));
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.95, 0.3, 2.15).setTranslation(0, 0.1, 0).setDensity(0).setFriction(0.3), this.body);
    this.wheels = [[-0.92, 1.38], [0.92, 1.38], [-0.92, -1.35], [0.92, -1.35]]
      .map(([x, z]) => ({ x, z, length: REST, compression: 0, hit: null }));
    this.prev = { p: new V(), q: new Q() }; this.curr = { p: new V(), q: new Q() };
    this.steerAngle = 0; this.speed = 0; this.gearIndex = 0; this.rpm = 900; this.reversing = false; this.wet = 1; this.manual = false;
    this.snap(); this.prev.p.copy(this.curr.p);
  }
  snap() { this.curr.p.copy(this.body.translation()); this.curr.q.copy(this.body.rotation()); }
  get gear() { return this.reversing ? 'R' : Math.abs(this.speed) < 0.3 ? 'N' : this.gearIndex + 1; }
  reset(ground = 0) {
    const t = this.body.translation(), f = new V(0, 0, 1).applyQuaternion(this.curr.q);
    this.body.setTranslation({ x: t.x, y: ground + 0.9, z: t.z }, true);
    this.body.setRotation(new Q().setFromAxisAngle(UP, Math.atan2(f.x, f.z)), true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.snap(); this.prev.p.copy(this.curr.p); this.prev.q.copy(this.curr.q);
  }
  place(x, y, z, yaw) {
    this.gearIndex = 0; this.steerAngle = 0; this.speed = 0; this.reversing = false;
    this.body.setTranslation({ x, y, z }, true); this.body.setRotation(new Q().setFromAxisAngle(UP, yaw), true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.snap(); this.prev.p.copy(this.curr.p); this.prev.q.copy(this.curr.q);
  }
  shift(d) { this.gearIndex = clamp(this.gearIndex + d, 0, this.spec.gears.length - 1); }
  // Call once per fixed step, followed by world.step() and afterStep().
  update(input, dt) {
    const s = this.spec, b = this.body;
    const q = new Q().copy(b.rotation()), pos = new V().copy(b.translation());
    const up = UP.clone().applyQuaternion(q), fwd = new V(0, 0, 1).applyQuaternion(q);
    const vel = new V().copy(b.linvel());
    const v = this.speed = vel.dot(fwd);

    if (input.brake && v < 1) this.reversing = true;
    if (input.throttle && v > -1) this.reversing = false;
    const gas = this.reversing ? input.brake : input.throttle;
    const braking = this.reversing ? input.throttle : input.brake;

    const ratio = (this.reversing ? 3 : s.gears[this.gearIndex]) * s.final;
    this.rpm = clamp(Math.abs(v) / R * ratio * 9.55, 900, 7500);
    if (this.manual) {} else if (!this.reversing) {
      if (this.rpm > 6800 && this.gearIndex < s.gears.length - 1) this.gearIndex++;
      else if (this.rpm < 3200 && this.gearIndex > 0) this.gearIndex--;
    } else this.gearIndex = 0;
    const torque = s.torque * (1 - 0.35 * ((this.rpm - 4800) / 4800) ** 2);
    const limited = this.rpm >= 7500 || (this.reversing && v < -12);
    const drive = gas && !limited && !input.off ? torque * ratio * 0.85 / R * (input.nitro ? 1.6 : 1) * (1 - 0.4 * (input.damage || 0)) * (this.reversing ? -0.5 : 1) : 0;

    const target = input.steer * s.steer / (1 + Math.abs(v) / 22);
    this.steerAngle += clamp(target - this.steerAngle, -2.5 * dt, 2.5 * dt);

    for (const w of this.wheels) {
      const mount = new V(w.x, 0, w.z).applyQuaternion(q).add(pos);
      const down = up.clone().negate();
      w.hit = this.world.castRayAndGetNormal(new RAPIER.Ray(mount, down), REST + R, true, undefined, undefined, undefined, b);
      w.length = w.hit ? w.hit.timeOfImpact - R : REST;
      w.compression = REST - w.length;
      w.mount = mount;
    }
    const impulses = [];
    this.wheels.forEach((w, n) => {
      if (!w.hit) return;
      const front = n < 2, other = this.wheels[n ^ 1];
      const springVel = new V().copy(b.velocityAtPoint(w.mount)).dot(up);
      const load = Math.max(0, s.spring * w.compression - s.damper * springVel + s.antiRoll * (w.compression - other.compression));
      impulses.push([up.clone().multiplyScalar(load * dt), w.mount]);

      w.ground = point0(w, up);
      const normal = new V().copy(w.hit.normal);
      const point = w.mount.clone().addScaledVector(up, -w.hit.timeOfImpact);
      const dir = new V(0, 0, 1).applyAxisAngle(UP, front ? this.steerAngle : 0).applyQuaternion(q)
        .projectOnPlane(normal).normalize();
      const side = normal.clone().cross(dir);
      const pv = new V().copy(b.velocityAtPoint(point));
      const vx = pv.dot(dir), vy = pv.dot(side);
      const locked = input.handbrake && !front;
      const max = s.grip[front ? 0 : 1] * load * this.wet;

      let fy = -max * Math.sin(1.4 * Math.atan(8 * Math.atan2(vy, Math.abs(vx) + 1)));
      const stop = Math.abs(vy) * s.mass / 4 / dt * 0.5; // prevents low-speed jitter
      fy = clamp(fy, -stop, stop) * (locked ? 0.5 : 1);
      let fx = front ? 0 : drive / 2;
      fx = clamp(fx, -0.92 * max, 0.92 * max); // traction control
      const brake = locked ? max * 0.6 : braking ? Math.min(s.brake * (front ? 0.3 : 0.2), max * 0.95) /* ABS */ : gas ? 0 : 60;
      fx -= clamp(vx * s.mass / 4 / dt, -brake, brake);
      const total = Math.hypot(fx, fy);
      if (total > max) { fx *= max / total; fy *= max / total; }
      const at = point.addScaledVector(up, 0.15);
      impulses.push([dir.multiplyScalar(fx).addScaledVector(side, fy).multiplyScalar(dt), at]);
    });
    for (const [j, at] of impulses) b.applyImpulseAtPoint(j, at, true);

    const air = vel.clone().multiplyScalar(-s.drag * vel.length()).addScaledVector(up, -s.downforce * v * v);
    b.applyImpulse(air.multiplyScalar(dt), true);
    const yaw = new V().copy(b.angvel()).dot(up);
    if (input.handbrake && Math.abs(yaw) > 1.6)
      b.applyTorqueImpulse(up.clone().multiplyScalar(-(yaw - Math.sign(yaw) * 1.6) * 2200 * 6 * dt), true);
    // Stability control, relaxed on throttle so drifts can be held.
    if (!input.handbrake && this.wheels.every(w => w.hit)) {
      const limit = 13 / Math.max(Math.abs(v), 1);
      const want = clamp(v / 2.73 * Math.tan(this.steerAngle), -limit, limit);
      const rate = new V().copy(b.angvel()).dot(up);
      b.applyTorqueImpulse(up.clone().multiplyScalar((want - rate) * 2200 * (gas ? 0.8 : 2.5) * dt), true);
    }
  }
  afterStep() { this.prev.p.copy(this.curr.p); this.prev.q.copy(this.curr.q); this.snap(); }
}
