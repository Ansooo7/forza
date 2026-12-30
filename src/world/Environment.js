import * as THREE from 'three';
import { MOBILE } from '../core/device.js';
import { Sky } from 'three/addons/objects/Sky.js';
const TIMES = { day: [0.75, 0xfff0d8, 2.2, 0.5, 0.36], sunset: [0.06, 0xff9a55, 2.2, 0.5, 0.6], night: [-0.08, 0x7f9cd8, 0.5, 0.25, 0.5] };
export class Environment {
  constructor(scene, gl) {
    this.scene = scene;
    this.sky = new Sky(); this.sky.scale.setScalar(4000);
    this.pmrem = new THREE.PMREMGenerator(gl); this.gl = gl;
    this.sun = new THREE.DirectionalLight(); this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(MOBILE ? 1024 : 2048); this.sun.shadow.bias = -0.0004;
    Object.assign(this.sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 220 });
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x556040);
    this.offset = new THREE.Vector3();
    scene.fog = new THREE.Fog(0xaebfd0, 100, 380);
    scene.add(this.sun, this.sun.target, this.hemi);
    this.set('day', 'clear');
  }
  set(time, weather) {
    const [elev, color, power, ambient, exposure] = TIMES[time], dull = weather === 'clear' ? 1 : 0.4;
    const u = this.sky.material.uniforms, dir = new THREE.Vector3(0.6, elev, 0.4).normalize();
    u.sunPosition.value.copy(dir); u.turbidity.value = weather === 'clear' ? 2 : 18; u.rayleigh.value = weather === 'clear' ? 1.5 : 0.5;
    if (u.showSunDisc) u.showSunDisc.value = 0; // no sun hotspot in reflections
    u.mieCoefficient.value = 0.001;
    const tmp = new THREE.Scene(); tmp.add(this.sky);
    this.map?.dispose();
    this.map = this.pmrem.fromScene(tmp, 0, 1, 10000);
    this.scene.environment = this.map.texture; this.scene.environmentIntensity = 0.35; this.scene.add(this.sky);
    if (u.showSunDisc) u.showSunDisc.value = 1;
    u.mieCoefficient.value = 0.003;
    this.sun.color.set(color); this.sun.intensity = power * dull; this.hemi.intensity = ambient;
    this.offset.set(0.6, Math.max(elev, time === 'night' ? 0.7 : 0.15), 0.4).normalize().multiplyScalar(90);
    this.gl.toneMappingExposure = exposure;
    this.scene.fog.color.set(time === 'night' ? 0x070b16 : time === 'sunset' ? 0xb98a78 : weather === 'clear' ? 0x8aa4c0 : 0x8d969f);
    this.scene.fog.near = weather === 'fog' ? 10 : 160; this.scene.fog.far = weather === 'fog' ? 120 : MOBILE ? 270 : 420;
  }
  follow(p) { this.sun.target.position.copy(p); this.sun.position.copy(p).add(this.offset); }
}
