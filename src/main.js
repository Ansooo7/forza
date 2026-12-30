import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Renderer } from './core/Renderer.js';
import { Input } from './core/Input.js';
import { Sound } from './core/Audio.js';
import { Environment } from './world/Environment.js';
import { buildRoad, heightAt, samples, nearest } from './world/Road.js';
import { Chunks, wind } from './world/Chunks.js';
import { Props } from './world/Props.js';
import { Car } from './vehicle/Car.js';
import { Vehicle } from './vehicle/Vehicle.js';
import { ChaseCamera } from './camera/ChaseCamera.js';
import { createPost, addFlakes } from './gfx/Post.js';
import { Effects } from './gfx/Effects.js';
import { Race } from './game/Race.js';
import { Traffic, START } from './game/Traffic.js';
import { buildScenery } from './world/Scenery.js';
import { TRACKS, track, trackId } from './world/Tracks.js';
import { Damage } from './vehicle/Damage.js';
// from './game/Race.js';

import { MOBILE } from './core/device.js';
import { setupTouch } from './core/Touch.js';
await RAPIER.init();
const STEP = 1 / 120, $ = id => document.getElementById(id);
const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = STEP;
const renderer = new Renderer(), scene = new THREE.Scene(), view = new ChaseCamera();
const env = new Environment(scene, renderer.gl), car = new Car(), sound = new Sound();
addFlakes(car.paint); scene.add(car.group);
const props = new Props(scene, world), physics = new Vehicle(world);
const road = buildRoad(scene, world), peaks = buildScenery(scene);
const damage = new Damage(car);
const rivals = [0xb3121b, 0x1457c4, 0xe0a100, 0xdedede, 0x1d8a4a].map(color => { const r = new Car(color); r.beams.forEach(l => r.group.remove(l, l.target)); scene.add(r.group); return r.group; });
const traffic = new Traffic(world, rivals);
const chunks = new Chunks(scene, world); chunks.update({ x: 0, z: 0 }, 49); world.step();
const fx = new Effects(scene), race = new Race(scene), post = createPost(renderer.gl, scene, view.camera);

let paused = false, engine = true, slow = 0, scale = 1, nitro = 1, time = track.time, weather = track.weather, muted = false, bigMap = false, count = 0;
const SLOW = [1, 0.5, 0.2], TIMES = ['day', 'sunset', 'night'], WEATHER = ['clear', 'rain', 'fog'];
const setPaused = v => { paused = v; $('pause').hidden = !v; input.held.clear(); sound.mute(v || muted); };
const startRace = () => { props.reset(); damage.repair(); traffic.grid(); race.start(physics);
  chunks.update(physics.curr.p, 49); view.jump = true; count = 3; setPaused(false); };
const sky = () => {
  env.set(TIMES[time], WEATHER[weather]);
  const bloom = post.passes[1]; bloom.enabled = !MOBILE; bloom.strength = time === 2 ? 0.22 : 0.07;
  fx.rain.visible = weather === 1; road.material.roughness = weather === 1 ? 0.22 : 0.92; road.material.metalness = weather === 1 ? 0.45 : 0; physics.wet = weather === 1 ? 0.7 : 1;
  if ((time === 2) !== !!car.lightsOn) car.toggleLights();
  $('time').textContent = 'Time: ' + TIMES[time]; $('weather').textContent = 'Weather: ' + WEATHER[weather];
};
const actions = {
  KeyC: () => view.mode = (view.mode + 1) % 4, Digit1: () => view.mode = 0, Digit2: () => view.mode = 1,
  Digit3: () => view.mode = 2, Digit4: () => view.mode = 3, KeyV: () => view.mode = view.mode === 3 ? 0 : 3,
  KeyF: () => car.toggleLights(), KeyX: () => slow = (slow + 1) % 3, KeyE: () => engine = !engine,
  KeyG: () => physics.manual = !physics.manual, KeyQ: () => physics.manual && physics.shift(1),
  KeyZ: () => physics.manual && physics.shift(-1), KeyM: () => { bigMap = !bigMap; $('map').style.width = bigMap ? '70vmin' : '170px'; },
  KeyR: () => { const p = physics.curr.p; physics.reset(heightAt(p.x, p.z)); props.reset(); damage.repair(); traffic.free(); count = -1; $('count').textContent = ''; view.jump = true; race.active = race.ring.visible = false; }, Enter: startRace
};
const press = code => {
  sound.start();
  if (code === 'KeyP' || code === 'Escape') return setPaused(!paused);
  if (!paused) actions[code]?.();
};
const input = new Input(press);
if (MOBILE) setupTouch(input, press, sound);
const click = (id, fn) => $(id).onclick = e => { e.target.blur(); sound.start(); fn(); };
click('resume', () => setPaused(false)); click('race', startRace);
click('time', () => { time = (time + 1) % 3; sky(); }); click('weather', () => { weather = (weather + 1) % 3; sky(); });
click('mute', () => { muted = !muted; sound.mute(muted); $('mute').textContent = 'Sound: ' + (muted ? 'off' : 'on'); });
sky();
$('track').value = trackId;
$('track').innerHTML = Object.entries(TRACKS).map(([k, t]) => `<option value="${k}"${k === trackId ? ' selected' : ''}>${t.name}</option>`).join('');
$('track').onchange = e => location.search = '?track=' + e.target.value;
// Start parked on the start line, facing down the road.
const grid = samples[START];
physics.place(grid.p.x, heightAt(grid.p.x, grid.p.z) + 0.62, grid.p.z, Math.atan2(grid.t.x, grid.t.z));
const line = new THREE.Group(), tile = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const inks = [0xf4f4f4, 0x111111].map(color => new THREE.MeshStandardMaterial({ color, polygonOffset: true, polygonOffsetFactor: -4 }));
for (let x = 0; x < 14; x++) for (let z = 0; z < 2; z++) { const m = new THREE.Mesh(tile, inks[(x + z) % 2]); m.position.set(x - 6.5, 0, z); line.add(m); }
line.position.set(grid.p.x, heightAt(grid.p.x, grid.p.z) + 0.13, grid.p.z + 3); line.rotation.y = Math.atan2(grid.t.x, grid.t.z); scene.add(line);
const resize = () => { renderer.resize(view.camera); post.setSize(innerWidth, innerHeight); };
addEventListener('resize', resize); resize();

const map = $('map').getContext('2d');
function drawMap() {
  map.clearRect(0, 0, 400, 400);
  const at = p => [200 - (p.x - 300) * 0.4, 200 - (p.z - 40) * 0.4];
  map.strokeStyle = '#fff'; map.lineWidth = 6; map.beginPath();
  samples.forEach(s => map.lineTo(...at(s.p))); map.closePath(); map.stroke();
  const dot = (p, color) => { map.fillStyle = color; map.beginPath(); map.arc(...at(p), 9, 0, 7); map.fill(); };
  if (race.active) dot(race.ring.position, '#ffcf33');
  dot(car.group.position, '#ff3030');
}

let last = performance.now(), acc = 0;
renderer.gl.setAnimationLoop(now => {
  const real = Math.max(0, Math.min((now - last) / 1000, 0.1)); last = now;
  if (!paused) {
    scale += (SLOW[slow] - scale) * Math.min(1, real * 6);
    const dt = real * scale, i = input.state, held = c => input.held.has(c);
    i.nitro = (held('ShiftLeft') || held('ShiftRight')) && nitro > 0 && i.throttle > 0 && engine;
    i.off = !engine; i.damage = damage.level;
    const holding = count > 0;
    if (count > -1) count -= real;
    if (holding) Object.assign(i, { throttle: 0, brake: 0, steer: 0, handbrake: 1, nitro: false });
    $('count').textContent = count > 0 ? Math.ceil(count) : count > -1 && race.active ? 'GO' : '';
    nitro = Math.max(0, Math.min(1, nitro + dt * (i.nitro ? -0.3 : 0.08)));
    for (acc += dt; acc >= STEP; acc -= STEP) {
      physics.update(i, STEP); traffic.step(physics.curr.p, holding ? 0 : STEP);
      const before = new THREE.Vector3().copy(physics.body.linvel());
      world.step(); physics.afterStep();
      const jolt = new THREE.Vector3().copy(physics.body.linvel()).sub(before).setY(0), force = jolt.length();
      if (force > 1.5) { damage.hit(jolt.normalize().negate().applyQuaternion(physics.curr.q.clone().invert()), force); sound.crash(force); }
    }
    car.sync(physics, i, acc / STEP, dt); props.sync();
    const vel = new THREE.Vector3().copy(physics.body.linvel()), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(car.group.quaternion);
    const speed = vel.length(), slip = speed > 5 ? fwd.angleTo(vel) * 57.3 : 0, sliding = speed > 5 && (slip > 12 || !!i.handbrake);
    if (!holding) race.update(car.group.position, speed, slip, dt);
    car.flames.forEach(f => { f.visible = !!i.nitro; f.scale.z = 0.7 + Math.random() * 0.6; });
    peaks.position.set(car.group.position.x, 0, car.group.position.z);
    if (race.active) race.place = traffic.position(((samples.indexOf(nearest(car.group.position.x, car.group.position.z).s) - START + samples.length) % samples.length) / samples.length - (race.next === 0 && race.time < 15 && nearest(car.group.position.x, car.group.position.z).s.p.z < 0 ? 1 : 0));
    wind.value += dt * (weather ? 2 : 1);
    chunks.update(car.group.position); env.follow(car.group.position);
    car.glass.visible = view.mode !== 2; car.cabin.visible = view.mode === 2;
    view.update(car.group, physics.speed, real, held('KeyB'), i.nitro);
    const c = view.camera.position; c.y = Math.max(c.y, heightAt(c.x, c.z) + 0.6);
    fx.update({ wheels: physics.wheels.map(w => ({ hub: w.hit, ground: w.ground })) }, sliding, view.camera, dt);
    sound.update({ rpm: physics.rpm, rate: 0.5 + scale / 2, on: engine, throttle: i.throttle, sliding, speed, rain: weather === 1, horn: held('KeyH') });
    $('nitro').value = nitro;
    $('lap').textContent = race.active ? race.time.toFixed(2) : '--';
    $('best').textContent = race.best ? race.best.toFixed(2) : '--';
    $('pos').textContent = race.place ? `${race.place}/6` : '-';
    $('info').textContent = `${track.name}. ${race.message}. Damage ${Math.round(damage.level * 100)}%. Drift ${race.score} +${Math.round(race.run)} x${race.mult.toFixed(1)}. ${WEATHER[weather]}${slow ? ', slow ' + SLOW[slow] + 'x' : ''}`;
    drawMap();
  }
  $('speed').textContent = Math.round(Math.abs(physics.speed) * 3.6);
  $('gear').textContent = physics.gear; $('rpm').textContent = Math.round(engine ? physics.rpm : 0);
  post.render();
});
