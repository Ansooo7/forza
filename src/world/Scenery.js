import * as THREE from 'three';
import { samples, noise, heightAt, nearest } from './Road.js';
import { track } from './Tracks.js';
const canvas = draw => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
export function buildScenery(scene) {
  // Distant mountain ring that travels with the car.
  const geo = new THREE.CylinderGeometry(900, 1000, 1, 180, 8, true), p = geo.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), t = p.getY(i) + 0.5;
    const h = 60 + noise(a * 7, 1) * 170 + noise(a * 31, 5) * 45;
    p.setY(i, t * h + (noise(a * 60, t * 9) - 0.5) * 18 * t - 20);
    c.set(t * h > 185 ? 0xdfe6ee : track.peaks).multiplyScalar(0.75 + noise(a * 45, t * 6) * 0.5); col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const peaks = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
  scene.add(peaks);
  if (track.sea) {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 4000), new THREE.MeshStandardMaterial({ color: 0x1d5066, metalness: 0.5, roughness: 0.3 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(-760, -5, 0); scene.add(sea);
  }
  const place = (obj, s, out, y) => {
    const x = s.p.x + s.t.z * out, z = s.p.z - s.t.x * out;
    obj.position.set(x, heightAt(x, z) + y, z); obj.rotation.y = Math.atan2(s.t.x, s.t.z) + Math.PI; scene.add(obj);
  };
  const sign = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvas(g => {
    g.fillStyle = '#eee'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#111'; g.lineWidth = 14; g.beginPath(); g.moveTo(42, 8); g.lineTo(18, 32); g.lineTo(42, 56); g.stroke(); }) });
  const plane = new THREE.PlaneGeometry(1.6, 1.6);
  samples.forEach((s, i) => {
    if (i % 8 === 0 && Math.abs(s.bank) > 0.04) {
      const m = new THREE.Mesh(plane, sign); place(m, s, Math.sign(s.bank) * (s.half + 2.5), 1.6);
      if (s.bank < 0) m.scale.x = -1;
    }
  });
  if (track.city) {
    const windows = canvas(g => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); for (let x = 4; x < 64; x += 10) for (let y = 4; y < 64; y += 10) if (Math.random() < 0.35) { g.fillStyle = '#ffd9a0'; g.fillRect(x, y, 5, 6); } });
    const wall = new THREE.MeshStandardMaterial({ color: 0x1a2030, emissive: 0xffffff, emissiveMap: windows, roughness: 0.6 });
    const neon = [0xff2bd6, 0x19e6ff, 0xffffff].map(e => new THREE.MeshStandardMaterial({ emissive: e, emissiveIntensity: 5 }));
    samples.forEach((s, i) => {
      if (i % 10) return;
      for (const side of [-1, 1]) {
        const tube = new THREE.Mesh(new THREE.BoxGeometry(0.15, i % 40 ? 0.4 : 5, 0.15), neon[(i / 10) % 3]);
        place(tube, s, side * (s.half + 3), i % 40 ? 4 : 2.5);
        const h = 14 + noise(i, side) * 45, x = s.p.x + s.t.z * side * 30, z = s.p.z - s.t.x * side * 30;
        if (nearest(x, z).d > 22) { const b = new THREE.Mesh(new THREE.BoxGeometry(14, h, 14), wall); b.position.set(x, h / 2, z); scene.add(b); }
      }
    });
  }
  return peaks;
}
