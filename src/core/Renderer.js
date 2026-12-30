import * as THREE from 'three';
import { MOBILE } from './device.js';
export class Renderer {
  constructor() {
    const r = this.gl = new THREE.WebGLRenderer({ antialias: true });
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.25 : 2));
    document.body.prepend(r.domElement);
  }
  resize(camera) {
    this.gl.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
}
