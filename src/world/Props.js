import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
export class Props {
  constructor(scene, world) {
    this.moving = [];
    const add = (size, pos, color, mass, tilt = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
      m.position.set(...pos); m.rotation.x = tilt; m.castShadow = m.receiveShadow = true; scene.add(m);
      const desc = RAPIER.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2);
      if (mass) {
        const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...pos));
        world.createCollider(desc.setMass(mass), body);
        this.moving.push({ m, body, home: pos });
      } else world.createCollider(desc.setTranslation(...pos).setRotation(m.quaternion));
    };
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 4 - row; i++) add([1, 1, 1], [-14 + (i - (3 - row) / 2) * 1.05, 0.5 + row, 60], 0xb9803f, 25);
    add([6, 0.3, 8], [-16, 0.6, 140], 0x777d85, 0, -0.15); // jump ramp
    for (let z = 20; z < 200; z += 12) add([0.5, 0.8, 6], [12, 0.4, z], 0xc7c7c2, 0);
  }
  sync() { for (const o of this.moving) { o.m.position.copy(o.body.translation()); o.m.quaternion.copy(o.body.rotation()); } }
  reset() {
    for (const { body, home } of this.moving) {
      body.setTranslation({ x: home[0], y: home[1], z: home[2] }, true); body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }
  }
}
