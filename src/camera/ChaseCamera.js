import * as THREE from 'three';
// Modes: 0 chase, 1 hood, 2 cockpit, 3 cinematic.
export class ChaseCamera {
  constructor() { this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 6000); this.mode = 0; this.t = 0; this.jump = true; }
  update(car, speed, dt, back, boost) {
    this.t += dt; car.updateMatrixWorld();
    const cam = this.camera, at = (x, y, z) => car.localToWorld(new THREE.Vector3(x, y, z)), dir = back ? -1 : 1;
    if (this.mode === 1 || this.mode === 2) {
      const [x, y, z] = this.mode === 1 ? [0, 1.35, 0.6] : [0.36, 1.27, -0.25];
      cam.position.copy(at(x, y, z)); cam.lookAt(at(x, y - 0.1, z + 10 * dir));
    } else {
      const flat = new THREE.Vector3(0, 0, 1).applyQuaternion(car.quaternion).setY(0).normalize();
      const shot = this.mode === 3 ? [[5, 0.8, 1], [-3, 0.6, -5], [2, 1.2, 7]][Math.floor(this.t / 5) % 3] : [0, 2.4, -7 * dir];
      const side = new THREE.Vector3(flat.z, 0, -flat.x);
      const want = car.position.clone().addScaledVector(side, shot[0]).addScaledVector(flat, shot[2]);
      want.y += shot[1];
      cam.position.lerp(want, this.jump ? 1 : 1 - Math.exp(-(this.mode === 3 ? 5 : 8) * dt));
      this.jump = false;
      cam.lookAt(car.position.clone().add(new THREE.Vector3(0, 0.9, 0)).addScaledVector(flat, this.mode === 3 ? 0 : 3 * dir));
    }
    cam.fov = 60 + Math.min(Math.abs(speed) * 0.25, 18) + (boost ? 8 : 0);
    cam.updateProjectionMatrix();
  }
}
