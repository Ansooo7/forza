import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { track } from './Tracks.js';
const P = track.path;
const N = 800, clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
const curve = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
export const samples = Array.from({ length: N }, (_, i) => {
  const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u), t2 = curve.getTangentAt((u + 0.01) % 1);
  return { p, t, bank: clamp((t.z * t2.x - t.x * t2.z) * 0.6, -0.08, 0.08), half: 7 + 1.2 * Math.sin(u * Math.PI * 6) ** 2 };
});
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), f = smooth(x - i, 0, 1), g = smooth(z - j, 0, 1), L = THREE.MathUtils.lerp;
  return L(L(hash(i, j), hash(i + 1, j), f), L(hash(i, j + 1), hash(i + 1, j + 1), f), g);
}
export function nearest(x, z) {
  let best = 1e12, s = samples[0];
  for (const c of samples) { const d = (x - c.p.x) ** 2 + (z - c.p.z) ** 2; if (d < best) { best = d; s = c; } }
  return { s, d: Math.sqrt(best), side: (x - s.p.x) * s.t.z - (z - s.p.z) * s.t.x };
}
export function heightAt(x, z, n = nearest(x, z)) {
  const base = (noise(x / 180, z / 180) - 0.5) * 22 * smooth(Math.hypot(x, z), 260, 450);
  const hills = (noise(x / 130 + 9, z / 130) ** 2 * track.hills + noise(x / 35, z / 35) * 6) * smooth(n.d, 18, 110);
  const bank = n.s.bank * clamp(n.side, -11, 11) * (1 - smooth(n.d, 14, 30));
  const h = base + (track.city ? 0 : hills) + bank;
  return track.sea ? THREE.MathUtils.lerp(h, -14, smooth(-x, 30, 90)) : h;
}
export function buildRoad(scene, world) {
  const pos = [], uv = [], idx = [];
  let length = 0;
  for (let i = 0; i <= N; i++) {
    const s = samples[i % N];
    if (i) length += s.p.distanceTo(samples[i - 1].p);
    for (let k = 0; k <= 4; k++) {
      const o = (k / 2 - 1) * s.half, x = s.p.x + s.t.z * o, z = s.p.z - s.t.x * o;
      pos.push(x, heightAt(x, z) + 0.09, z); uv.push(k / 4, length / 12);
      if (i < N && k < 4) { const a = i * 5 + k; idx.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#303236'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) { g.fillStyle = i % 2 ? '#3a3c41' : '#27292d'; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  g.fillStyle = '#eee'; g.fillRect(8, 0, 4, 256); g.fillRect(244, 0, 4, 256);
  g.fillStyle = '#ffcf33'; g.fillRect(126, 0, 4, 128);
  mat.map = new THREE.CanvasTexture(c);
  mat.map.wrapT = THREE.RepeatWrapping; mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; scene.add(mesh);
  // Guardrails along the outside of sharper corners.
  const rail = new THREE.BoxGeometry(0.15, 0.35, 1), metal = new THREE.MeshStandardMaterial({ color: 0xb8bec6, metalness: 0.8, roughness: 0.35 });
  for (let i = 0; i < N; i += 2) {
    const s = samples[i], t = samples[(i + 2) % N];
    if (Math.abs(s.bank) < 0.035) continue;
    const edge = q => { const o = Math.sign(s.bank) * (q.half + 1.2), x = q.p.x + q.t.z * o, z = q.p.z - q.t.x * o; return new THREE.Vector3(x, heightAt(x, z) + 0.6, z); };
    const a = edge(s), b = edge(t), m = new THREE.Mesh(rail, metal);
    m.position.lerpVectors(a, b, 0.5); m.lookAt(b); m.scale.z = a.distanceTo(b); m.castShadow = true; scene.add(m);
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.1, 0.5, m.scale.z / 2).setTranslation(...m.position.toArray()).setRotation(m.quaternion).setFriction(0.1));
  }
  return mesh;
}
