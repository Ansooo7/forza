import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { track } from './Tracks.js';
import { heightAt, nearest, noise } from './Road.js';
import { MOBILE } from '../core/device.js';
const SIZE = 128, SEG = 32, RADIUS = MOBILE ? 2 : 3;
export const wind = { value: 0 };
const std = (color, sway = 0) => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide });
  if (sway) {
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = wind;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        transformed.x += sin(uTime * 2.0 + instanceMatrix[3].x + instanceMatrix[3].z) * ${sway.toFixed(3)} * position.y;`);
    };
    m.customProgramCacheKey = () => 'sway' + sway;
  }
  return m;
};
export class Chunks {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.live = new Map();
    const ground = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    this.ground = ground;
    this.parts = {
      trunk: [new THREE.CylinderGeometry(0.2, 0.35, 3, 6).translate(0, 1.5, 0), std(0x4a3524)],
      pine: [new THREE.ConeGeometry(2, 6, 8).translate(0, 5, 0), std(0x1f4a2a, 0.012)],
      oak: [new THREE.IcosahedronGeometry(2.4, 1).translate(0, 4.4, 0), std(0x4d7a2c, 0.015)],
      grass: [new THREE.ConeGeometry(0.12, 0.6, 3).translate(0, 0.3, 0), std(0x6e8f3a, 0.3)]
    };
  }
  build(cx, cz) {
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2).translate((cx + 0.5) * SIZE, 0, (cz + 0.5) * SIZE);
    const p = geo.attributes.position, colors = [], col = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), n = nearest(x, z), y = heightAt(x, z, n);
      p.setY(i, y);
      col.set(n.d < n.s.half + 3 ? 0x8b7a5c : y > 46 ? 0xe8eef2 : y > 22 ? 0x6f6a63 : track.ground)
        .offsetHSL(0, 0, (noise(x / 9, z / 9) - 0.5) * 0.08);
      colors.push(col.r, col.g, col.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geo.computeVertexNormals();
    const group = new THREE.Group(), mesh = new THREE.Mesh(geo, this.ground);
    mesh.receiveShadow = true; group.add(mesh); this.scene.add(group);
    const colliders = [this.world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(p.array), new Uint32Array(geo.index.array)))];
    const spots = { trunk: [], pine: [], oak: [], grass: [] };
    let seed = (cx * 73856093 ^ cz * 19349663) >>> 0;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 1100; i++) {
      const x = (cx + rnd()) * SIZE, z = (cz + rnd()) * SIZE, n = nearest(x, z), y = heightAt(x, z, n), k = 0.7 + rnd() * 0.7;
      if (n.d < n.s.half + 2 || y > 34 || y < -4) continue;
      if (i < 450) {
        if (n.d < 20 || noise(x / 90, z / 90) < track.trees) continue;
        spots.trunk.push([x, y, z, k]); spots[y > 3 || rnd() < 0.7 ? 'pine' : 'oak'].push([x, y, z, k]);
        colliders.push(this.world.createCollider(RAPIER.ColliderDesc.cylinder(1.5 * k, 0.35 * k).setTranslation(x, y + 1.5 * k, z)));
      } else if (!track.city) spots.grass.push([x, y, z, k]);
    }
    const o = new THREE.Object3D();
    let grass;
    for (const [name, list] of Object.entries(spots)) {
      const m = new THREE.InstancedMesh(...this.parts[name], list.length);
      list.forEach(([x, y, z, k], i) => { o.position.set(x, y, z); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
      m.castShadow = name !== 'grass'; group.add(m);
      if (name === 'grass') grass = m;
    }
    this.live.set(cx + ',' + cz, { cx, cz, group, geo, colliders, grass });
  }
  // Loads the nearest missing chunks (a few per frame) and drops distant ones.
  update(pos, budget = 1) {
    const cx = Math.floor(pos.x / SIZE), cz = Math.floor(pos.z / SIZE), missing = [];
    for (let dx = -RADIUS; dx <= RADIUS; dx++)
      for (let dz = -RADIUS; dz <= RADIUS; dz++)
        if (!this.live.has(`${cx + dx},${cz + dz}`)) missing.push([cx + dx, cz + dz, dx * dx + dz * dz]);
    missing.sort((a, b) => a[2] - b[2]).slice(0, budget).forEach(([x, z]) => this.build(x, z));
    for (const [key, c] of this.live) {
      const d = Math.max(Math.abs(c.cx - cx), Math.abs(c.cz - cz));
      c.grass.visible = d <= 1;
      if (d > RADIUS + 1) {
        this.scene.remove(c.group); c.geo.dispose();
        c.group.children.forEach(m => m.isInstancedMesh && m.dispose());
        c.colliders.forEach(h => this.world.removeCollider(h, false));
        this.live.delete(key);
      }
    }
  }
}
