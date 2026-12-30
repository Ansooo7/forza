import { Vector2 } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
export function createPost(gl, scene, camera) {
  const c = new EffectComposer(gl);
  const bloom = new UnrealBloomPass(new Vector2(innerWidth, innerHeight), 0.22, 0.35, 2.2);
  c.addPass(new RenderPass(scene, camera)); c.addPass(bloom); c.addPass(new OutputPass());
  return c;
}
// Metallic flakes: each tiny cell of paint gets its own tilt, so it sparkles with view and sun.
export function addFlakes(mat) {
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = 'varying vec3 vObj;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 cell = floor(vObj * 180.0);
      vec3 tilt = fract(sin(vec3(dot(cell, vec3(127.1, 311.7, 74.7)), dot(cell, vec3(269.5, 183.3, 246.1)), dot(cell, vec3(113.5, 271.9, 124.6)))) * 43758.5453) - 0.5;
      float near = 1.0 - smoothstep(4.0, 14.0, length(vViewPosition));
      normal = normalize(normal + tilt * 0.12 * near);`);
  };
}
