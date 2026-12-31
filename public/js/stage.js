import * as THREE from '../vendor/three.js';
import { Vox, hash, meshOf } from './vox.js';
import { MOODS } from './moods.js';
import { bit as bitParts } from './characters.js';

const FOV = 28;
const HALF_FOV = Math.tan(FOV / 2 * Math.PI / 180);
const SPECKS = 150;

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const easeOut = t => 1 - (1 - t) ** 4;

const VERTEX_HEAD = `#include <common>
attribute vec3 center;
attribute vec2 extra;
uniform float uBuild;
uniform float uRise;
uniform float uWave;
varying float vGlow;`;
const VERTEX_BODY = `
float p = clamp((uBuild * 1.32 - extra.x) / 0.32, 0.0, 1.0);
float q = p - 1.0;
float back = 1.0 + 2.3 * q * q * q + 1.3 * q * q;
vec3 transformed = mix(center, position, back);
transformed.y += (1.0 - p) * (1.0 - p) * uRise;
float wave = uWave - length(center.xz) * 0.014;
if (wave > 0.0 && wave < 0.5) transformed.y += sin(wave * 6.2832) * 1.7;
vGlow = extra.y;`;

const PARTICLES = {
  petals: { colors: ['#ffb8d6', '#ffffff', '#ff9ec7'], size: 0.8, fall: -5, sway: 5 },
  confetti: { colors: ['#ffc531', '#ff5a7a', '#59d8ff', '#7dffb0', '#b06bff'], size: 0.9, fall: -7, sway: 4 },
  dust: { colors: ['#ffe9c4', '#f6d99c'], size: 0.5, fall: -1, sway: 14, wind: 9 },
  sparks: { colors: ['#ffe08a', '#fff3c0'], size: 0.55, fall: 3, sway: 3, glow: 1.7 },
  embers: { colors: ['#ff9a4d', '#ffd27a'], size: 0.55, fall: 6, sway: 5, glow: 1.7 },
  fireflies: { colors: ['#e9ff7a', '#fff3a0'], size: 0.6, fall: 0.6, sway: 7, glow: 1.8, blink: true },
  wisps: { colors: ['#9dffd6', '#d0fff0'], size: 0.7, fall: 1.4, sway: 9, glow: 1.8, blink: true },
  hearts: { colors: ['#ff5a8a', '#ffd0e0', '#ff8fb0'], size: 1.1, fall: 6, sway: 4, glow: 1.3 },
};

const FACES = {
  smug: { left: -0.12, right: 0.3, lift: 0.4, arms: 0 },
  angry: { left: -0.42, right: 0.42, lift: -0.4, arms: -0.2 },
  sad: { left: 0.38, right: -0.38, lift: 0.2, arms: -0.45 },
  shock: { left: 0.1, right: -0.1, lift: 1.7, arms: 0.6 },
  happy: { left: 0.16, right: -0.16, lift: 1.1, arms: 1.05 },
};

export function createStage(canvas, tagLayer, { calm = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1200);
  const fill = new THREE.HemisphereLight('#fff', '#888', 1.5);
  const sun = new THREE.DirectionalLight('#fff', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.5;
  const lamps = Array.from({ length: 3 }, () => new THREE.PointLight('#fff', 0, 60, 1.5));
  scene.add(fill, sun, sun.target, ...lamps);

  const skyUniforms = {
    c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
    stars: { value: 0 }, moon: { value: 0 }, time: { value: 0 }, size: { value: new THREE.Vector2(1, 1) },
  };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 c0, c1, c2;
      uniform float stars, moon, time;
      uniform vec2 size;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        float y = vUv.y;
        vec3 color = mix(c2, c1, smoothstep(0.0, 0.5, y));
        color = mix(color, c0, smoothstep(0.38, 1.0, y));
        vec2 grid = vUv * size / 30.0;
        vec2 cell = floor(grid);
        float pick = hash(cell);
        if (pick > 0.86) {
          vec2 spot = fract(grid) - vec2(hash(cell + 3.0), hash(cell + 7.0)) * 0.8;
          float s = pick > 0.985 ? 0.15 : 0.085;
          float on = step(0.0, spot.x) * step(spot.x, s) * step(0.0, spot.y) * step(spot.y, s);
          color += on * stars * smoothstep(0.2, 0.7, y) * (0.6 + 0.4 * sin(time * 1.5 + pick * 400.0));
        }
        vec2 m = (vUv - vec2(0.84, 0.72)) * size / min(size.x, size.y);
        vec2 px = floor(m * 90.0) / 90.0;
        float disc = step(length(px), 0.075);
        float bite = step(length(px - vec2(0.035, 0.02)), 0.018) + step(length(px + vec2(0.03, 0.03)), 0.014);
        color += moon * (disc * (1.1 - 0.35 * min(bite, 1.0)) * vec3(0.95, 1.0, 0.9) + 0.22 * exp(-length(m) * 7.0));
        color += (hash(gl_FragCoord.xy) - 0.5) / 90.0 * (0.15 + color);
        gl_FragColor = vec4(color, 1.0);
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  const specks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: true }), SPECKS);
  specks.frustumCulled = false;
  specks.count = 0;
  scene.add(specks);

  const composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.5, 1);
  composer.addPass(new THREE.RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());

  let size = { w: 1, h: 1 };
  let frame = { x: 0, y: 0, w: 1, h: 1 };
  let hostFrame = null;
  let ratio = Math.min(devicePixelRatio, 2);
  let current = null;
  let leaving = [];
  let mood = null;
  let view = null;
  let framed = {};
  let tags = [];
  let slow = 0;
  let last = 0;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const prepared = new WeakMap();
  const matrix = new THREE.Matrix4();
  const spin = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const at = new THREE.Vector3();
  const scale = new THREE.Vector3();

  function material(uniforms, glow = 1) {
    const inject = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', VERTEX_HEAD).replace('#include <begin_vertex>', VERTEX_BODY);
    };
    const surface = new THREE.MeshLambertMaterial({ vertexColors: true });
    surface.onBeforeCompile = shader => {
      inject(shader);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vGlow;')
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vColor.rgb * vGlow * ${(1.15 * glow).toFixed(2)};`);
    };
    surface.customProgramCacheKey = () => `block${glow}`;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depth.onBeforeCompile = inject;
    depth.customProgramCacheKey = () => 'block-depth';
    return { surface, depth };
  }

  function geometryOf(vox) {
    if (prepared.has(vox)) return prepared.get(vox);
    const data = meshOf(vox);
    const geometry = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'color', 'center']) geometry.setAttribute(name, new THREE.BufferAttribute(data[name], 3));
    geometry.setAttribute('extra', new THREE.BufferAttribute(data.extra, 2));
    geometry.setIndex(new THREE.BufferAttribute(data.index, 1));
    prepared.set(vox, geometry);
    return geometry;
  }

  function solid(vox, uniforms, glow) {
    const { surface, depth } = material(uniforms, glow);
    const mesh = new THREE.Mesh(geometryOf(vox), surface);
    mesh.customDepthMaterial = depth;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }

  const cloudShapes = [1, 2, 3].map(seed => {
    const v = new Vox();
    for (let i = 0; i < 5; i++) v.ball(-14 + i * 7, Math.round(hash(i, seed) * 3), Math.round(hash(seed, i) * 5), 4 + hash(i, seed, 3) * 4, 0xffffff, { squash: 0.55 });
    return v;
  });
  const done = { uBuild: { value: 1 }, uRise: { value: 0 }, uWave: { value: 9 } };
  const clouds = Array.from({ length: 7 }, (_, i) => {
    const mesh = solid(cloudShapes[i % 3], done);
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });

  function build(world) {
    const uniforms = { uBuild: { value: calm ? 1 : 0 }, uRise: { value: 26 }, uWave: { value: 9 } };
    const group = new THREE.Group();
    const empty = world.vox.cells.size === 0;
    if (!empty) group.add(solid(world.vox, uniforms, world.glow));
    const actors = (world.actors ?? []).map(({ vox, act }) => {
      const mesh = solid(vox, uniforms);
      group.add(mesh);
      return { mesh, act };
    });
    const beams = (world.beams ?? []).filter(Boolean).map(beam => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(beam.width, 80, beam.width).translate(0, 40, 0), new THREE.ShaderMaterial({
        uniforms: { color: { value: new THREE.Color(beam.color) }, power: { value: 0 } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'varying float h; void main() { h = position.y / 80.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 color; uniform float power; varying float h; void main() { gl_FragColor = vec4(color * 1.5, power * 0.34 * pow(1.0 - h, 3.0)); }',
      }));
      mesh.position.set(beam.x, beam.y, beam.z);
      group.add(mesh);
      return mesh;
    });
    const { min, max } = empty ? { min: [-30, 0, -30], max: [30, 30, 30] } : world.vox.bounds(world.low ?? -2);
    if (world.roof) max[1] = Math.max(max[1], world.roof);
    min[1] -= 6;
    const outline = [];
    if (empty) outline.push(min, max);
    else {
      let n = 0;
      world.vox.each((x, y, z) => { if (y >= min[1] && n++ % 23 === 0) outline.push([x, y, z]); });
    }
    return { outline, world, group, uniforms, actors, beams, min, max, reach: Math.max(max[0] - min[0], max[2] - min[2], max[1] - min[1]) * 0.62 + 6, started: 0, wave: -9, manual: null };
  }

  function framing(item, box, screen) {
    const { yaw, pitch } = item.world;
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const back = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const up = new THREE.Vector3().crossVectors(back, right);
    const { min, max } = item;
    const corners = item.outline.map(p => new THREE.Vector3(...p));
    if (item.world.roof) corners.push(new THREE.Vector3(0, max[1], 0));
    for (const tag of item.world.tags ?? []) corners.push(new THREE.Vector3(tag.x, tag.y, tag.z));
    const span = axis => corners.reduce(([a, b], c) => { const v = c.dot(axis); return [Math.min(a, v), Math.max(b, v)]; }, [Infinity, -Infinity]);
    const [x0, x1] = span(right);
    const [y0, y1] = span(up);
    const [, z1] = span(back);
    const look = new THREE.Vector3().addScaledVector(right, (x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2);
    const perPixel = Math.max((x1 - x0) / box.w, (y1 - y0) / box.h);
    return { look, yaw, pitch, distance: perPixel * screen.h / 2 / HALF_FOV + z1 * 0.45, ox: screen.w / 2 - (box.x + box.w / 2), oy: screen.h / 2 - (box.y + box.h / 2) };
  }

  function aim(v, screen, yaw = 0, pitch = 0, zoom = 1) {
    const a = v.yaw + yaw;
    const b = v.pitch + pitch;
    const d = v.distance * zoom;
    camera.position.set(v.look.x + Math.sin(a) * Math.cos(b) * d, v.look.y + Math.sin(b) * d, v.look.z + Math.cos(a) * Math.cos(b) * d);
    camera.lookAt(v.look);
    camera.aspect = screen.w / screen.h;
    camera.setViewOffset(screen.w, screen.h, v.ox, v.oy, screen.w, screen.h);
    camera.updateMatrixWorld();
  }

  function moodOf(world) {
    const m = { ...MOODS[world.light ?? world.mood], sky: MOODS[world.mood].sky, stars: MOODS[world.mood].stars, moon: MOODS[world.mood].moon };
    return {
      sky: m.sky.map(c => new THREE.Color(c)), sun: new THREE.Vector3(...m.sun).normalize(), light: new THREE.Color(m.light), power: m.power,
      fillTop: new THREE.Color(m.fill[0]), fillLow: new THREE.Color(m.fill[1]), fillPower: m.fill[2], stars: m.stars, moon: m.moon ? 1 : 0,
    };
  }

  function applyMood(target, k) {
    if (!mood || k >= 1) mood = { ...target, sky: target.sky.map(c => c.clone()), sun: target.sun.clone(), light: target.light.clone(), fillTop: target.fillTop.clone(), fillLow: target.fillLow.clone() };
    else {
      mood.sky.forEach((c, i) => c.lerp(target.sky[i], k));
      mood.sun.copy(target.sun);
      mood.light.lerp(target.light, k);
      mood.fillTop.lerp(target.fillTop, k);
      mood.fillLow.lerp(target.fillLow, k);
      for (const key of ['power', 'fillPower', 'stars', 'moon']) mood[key] = mix(mood[key], target[key], k);
    }
    skyUniforms.c0.value.copy(mood.sky[0]);
    skyUniforms.c1.value.copy(mood.sky[1]);
    skyUniforms.c2.value.copy(mood.sky[2]);
    skyUniforms.stars.value = mood.stars;
    skyUniforms.moon.value = mood.moon;
    sun.color.copy(mood.light);
    sun.intensity = mood.power;
    fill.color.copy(mood.fillTop);
    fill.groundColor.copy(mood.fillLow);
    fill.intensity = mood.fillPower * 1.35;
  }

  function dress(item) {
    const r = item.reach;
    sun.position.copy(item.mood.sun).multiplyScalar(r * 2);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: r * 4.5 });
    sun.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
    lamps.forEach((lamp, i) => {
      const spec = item.world.lamps?.[i];
      lamp.userData.power = spec?.power ?? 0;
      if (spec) { lamp.position.set(spec.x, spec.y, spec.z); lamp.color.set(spec.color); }
    });
    const style = PARTICLES[item.world.particles];
    specks.count = style ? SPECKS : 0;
    if (style) for (let i = 0; i < SPECKS; i++) specks.setColorAt(i, new THREE.Color(style.colors[i % style.colors.length]).multiplyScalar(style.glow ?? 1));
    if (specks.instanceColor) specks.instanceColor.needsUpdate = true;
    clouds.forEach((cloud, i) => { cloud.visible = Boolean(item.world.clouds); cloud.userData.home = [(i / 6 - 0.5) * r * 6.4, -26 + hash(i, 4) * 26 - Math.max(0, item.world.pitch - 0.3) * r * 5, -r * 1.3 - hash(i, 6) * 60]; });
  }

  function drift(item, time) {
    const style = PARTICLES[item.world.particles];
    if (style) {
      const r = item.reach;
      for (let i = 0; i < SPECKS; i++) {
        const tall = r * 1.5;
        const speed = 0.6 + hash(i, 1) * 0.8;
        const y = ((hash(i, 2) * tall + time * style.fall * speed) % tall + tall) % tall - 6;
        at.set((((hash(i, 3) * 2.6 * r + time * (style.wind ?? 0) * speed) % (2.6 * r)) - 1.3 * r) + Math.sin(time * 0.6 * speed + i) * style.sway, y, (item.world.behind ? -0.25 - hash(i, 4) : (hash(i, 4) - 0.5) * 2) * r + Math.cos(time * 0.5 + i) * style.sway);
        const pulse = style.blink ? clamp(Math.sin(time * 1.8 * speed + i * 2) * 1.5) : 1;
        euler.set(time * speed + i, time * 1.4 * speed, i);
        specks.setMatrixAt(i, matrix.compose(at, spin.setFromEuler(euler), scale.setScalar(style.size * pulse * (0.6 + hash(i, 5) * 0.7))));
      }
      specks.instanceMatrix.needsUpdate = true;
    }
    clouds.forEach((cloud, i) => {
      if (cloud.visible) cloud.position.set(cloud.userData.home[0] + Math.sin(time * 0.05 + i) * 14, cloud.userData.home[1] + Math.sin(time * 0.3 + i * 2), cloud.userData.home[2]);
    });
  }

  function perform(item, time) {
    const elapsed = time - item.started;
    for (const { mesh, act } of item.actors) {
      const lift = act === 'idle' ? 0 : easeOut(clamp((elapsed - 0.6) / 3));
      const shake = act === 'idle' ? 0 : 0.6 - lift * 0.5;
      mesh.position.set((hash(Math.floor(time * 30), 1) - 0.5) * shake, lift * 15 + (calm ? 0 : lift * Math.sin(time * 1.6) * 0.8), 0);
      if (act === 'flame') mesh.scale.set(1, 0.8 + hash(Math.floor(time * 24), 2) * 0.6, 1);
    }
    return item.actors.some(a => a.act !== 'idle');
  }

  const host = makeHost(solid, done, calm);

  function show(world, { manual = false, still = false } = {}) {
    const time = performance.now() / 1000;
    if (current) { current.left = time; leaving.push(current); }
    const item = build(world);
    item.mood = moodOf(world);
    item.started = time + (current && !calm && !still ? 0.22 : 0);
    item.manual = manual ? 0 : null;
    item.still = still;
    if (still) item.uniforms.uBuild.value = 1;
    scene.add(item.group);
    current = item;
    dress(item);
    tagLayer.replaceChildren();
    tagLayer.classList.remove('in');
    tags = (world.tags ?? []).map(tag => {
      const element = document.createElement('span');
      element.textContent = tag.text;
      if (tag.wide) element.className = 'wide';
      tagLayer.append(element);
      return { element, at: new THREE.Vector3(tag.x, tag.y, tag.z) };
    });
    if (!still || !view) view = null;
  }

  function drop(item) {
    scene.remove(item.group);
    item.group.traverse(child => {
      if (!child.isMesh) return;
      child.geometry.dispose();
      child.material.dispose();
      child.customDepthMaterial?.dispose();
    });
    for (const vox of [item.world.vox, ...(item.world.actors ?? []).map(a => a.vox)]) prepared.delete(vox);
  }

  function loop(ms) {
    requestAnimationFrame(loop);
    const time = ms / 1000;
    const step = Math.min(time - last, 0.1);
    last = time;
    if (!current || size.w < 2) return;
    tune(step);
    const elapsed = time - current.started;
    const { uniforms } = current;
    let busy = elapsed < 3;
    if (current.manual !== null) {
      uniforms.uBuild.value = mix(uniforms.uBuild.value, current.manual, 0.05);
      busy = true;
    } else if (!calm && !current.still) uniforms.uBuild.value = clamp(elapsed / 1.7);
    uniforms.uRise.value = 26;
    uniforms.uWave.value = calm ? 9 : time - current.wave;
    leaving = leaving.filter(item => {
      const t = (time - item.left) / 0.42;
      if (t >= 1 || calm || current.still) { drop(item); return false; }
      item.uniforms.uBuild.value = 1 - t;
      item.uniforms.uRise.value = -40;
      return true;
    });
    busy ||= perform(current, time) || time - current.wave < 1.6;
    if (busy) renderer.shadowMap.needsUpdate = true;

    applyMood(current.mood, calm ? 1 : 0.07);
    skyUniforms.time.value = time;
    const lit = clamp((uniforms.uBuild.value - 0.4) * 2);
    lamps.forEach(lamp => { lamp.intensity = lamp.userData.power * lit * (0.92 + 0.08 * Math.sin(time * 9 + lamp.position.x)); });
    current.beams.forEach((beam, i) => { beam.material.uniforms.power.value = lit * (0.85 + 0.15 * Math.sin(time * 2 + i)); });
    drift(current, time);

    if (framed.item !== current || framed.frame !== frame || framed.size !== size) framed = { item: current, frame, size, view: framing(current, frame, size) };
    const target = framed.view;
    if (!view) view = { ...target, look: target.look.clone() };
    view.look.lerp(target.look, 0.1);
    for (const key of ['distance', 'ox', 'oy']) view[key] = mix(view[key], target[key], 0.1);
    pointer.sx = mix(pointer.sx, pointer.x, 0.05);
    pointer.sy = mix(pointer.sy, pointer.y, 0.05);
    const swoop = calm || current.still ? 0 : 1 - easeOut(clamp(elapsed / 2.6));
    aim(view, size, swoop * 0.75 + (calm ? 0 : Math.sin(time * 0.35) * 0.07 + pointer.sx * 0.09), swoop * 0.22 + (calm ? 0 : pointer.sy * 0.04), 1 + swoop * 0.5);
    renderer.setViewport(0, 0, size.w, size.h);
    composer.render();
    if (hostFrame) host.draw(renderer, hostFrame, size, time);

    if (tags.length && (elapsed > 1.2 || calm)) tagLayer.classList.add('in');
    for (const tag of tags) {
      at.copy(tag.at).project(camera);
      tag.element.style.transform = `translate(-50%, -50%) translate(${(at.x + 1) / 2 * size.w}px, ${(1 - at.y) / 2 * size.h}px)`;
    }
  }

  // Weak graphics card: fewer pixels first, then no bloom.
  function tune(step) {
    slow = step > 0.034 ? slow + 1 : Math.max(0, slow - 2);
    if (slow < 90) return;
    slow = 0;
    if (ratio > 1) { ratio = 1; setSize(size.w, size.h, ratio); } else bloom.enabled = false;
  }

  function setSize(w, h, pixels) {
    renderer.setPixelRatio(pixels);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pixels);
    composer.setSize(w, h);
    skyUniforms.size.value.set(w, h);
  }

  function resize(w, h, sceneBox, hostBox) {
    if (w !== size.w || h !== size.h) {
      size = { w, h };
      setSize(w, h, ratio);
      view = null;
    }
    frame = sceneBox;
    hostFrame = hostBox;
  }

  function snapshot(world, w, h, box) {
    const item = build(world);
    item.mood = moodOf(world);
    item.uniforms.uBuild.value = 1;
    const kept = { mood, bloom: bloom.enabled };
    if (current) current.group.visible = false;
    leaving.forEach(old => { old.group.visible = false; });
    scene.add(item.group);
    bloom.enabled = true;
    setSize(w, h, 1);
    mood = null;
    dress(item);
    applyMood(item.mood, 1);
    drift(item, 40);
    item.beams.forEach(beam => { beam.material.uniforms.power.value = 1; });
    lamps.forEach(lamp => { lamp.intensity = lamp.userData.power; });
    aim(framing(item, box, { w, h }), { w, h });
    renderer.setViewport(0, 0, w, h);
    composer.render();
    const copy = Object.assign(document.createElement('canvas'), { width: w, height: h });
    copy.getContext('2d').drawImage(canvas, 0, 0);

    drop(item);
    leaving.forEach(old => { old.group.visible = true; });
    mood = kept.mood;
    bloom.enabled = kept.bloom;
    setSize(size.w, size.h, ratio);
    if (current) { current.group.visible = true; dress(current); }
    return copy;
  }

  addEventListener('pointermove', event => {
    pointer.x = event.clientX / innerWidth * 2 - 1;
    pointer.y = event.clientY / innerHeight * 2 - 1;
    host.look(pointer.x, pointer.y);
  });
  requestAnimationFrame(loop);

  return {
    show, resize, snapshot,
    prepare: world => { geometryOf(world.vox); },
    progress: value => { if (current) current.manual = value; },
    wave: () => { if (current) current.wave = performance.now() / 1000; },
    face: name => host.face(name),
    talk: open => host.talk(open),
  };
}

function makeHost(solid, uniforms, calm) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 300);
  camera.position.set(8, 13, 74);
  camera.lookAt(0, 6.5, 0);
  const key = new THREE.DirectionalLight('#fff4e0', 3);
  key.position.set(-20, 40, 50);
  const rim = new THREE.DirectionalLight('#9fc4ff', 2);
  rim.position.set(30, 20, -30);
  scene.add(new THREE.HemisphereLight('#ffffff', '#a06a90', 1.7), key, rim);

  const parts = Object.fromEntries(Object.entries(bitParts()).map(([name, vox]) => {
    const mesh = solid(vox, uniforms);
    mesh.castShadow = mesh.receiveShadow = false;
    return [name, mesh];
  }));
  const body = new THREE.Group();
  const whole = new THREE.Group();
  body.add(parts.body, parts.eyes, parts.browLeft, parts.browRight, parts.mouth, parts.armLeft, parts.armRight);
  whole.add(body, parts.legs);
  scene.add(whole);
  parts.armLeft.position.set(-12, 6, 0);
  parts.armRight.position.set(12, 6, 0);
  parts.eyes.position.y = 8.5;

  let mood = FACES.smug;
  const now = { ...FACES.smug };
  let speaking = 0;
  let bump = 0;
  let gaze = { x: 0, y: 0 };

  return {
    face(name) { mood = FACES[name] ?? FACES.smug; bump = 1; },
    talk(open) { speaking = open ? 1 : 0; if (open) bump = Math.max(bump, 0.35); },
    look(x, y) { gaze = { x, y }; },
    draw(renderer, box, size, time) {
      for (const k of Object.keys(now)) now[k] = mix(now[k], mood[k], 0.16);
      bump *= 0.86;
      const breathe = calm ? 0 : Math.sin(time * 2.2) * 0.35;
      const lift = calm ? 0 : bump * 3.4;
      body.position.y = breathe + lift;
      body.scale.set(1 - bump * 0.05, 1 + bump * 0.08, 1);
      whole.rotation.y = 0.22 + (calm ? 0 : gaze.x * 0.12 + Math.sin(time * 0.9) * 0.04);
      parts.mouth.visible = speaking > 0;
      parts.eyes.scale.y = !calm && time % 3.7 < 0.12 ? 0.2 : 1;
      parts.eyes.position.x = Math.round(gaze.x * 1.4) * 0.6;
      parts.browLeft.position.set(-6.5, 12.2 + now.lift * 0.7, 7);
      parts.browRight.position.set(6.5, 12.2 + now.lift * 0.7, 7);
      parts.browLeft.rotation.z = now.left;
      parts.browRight.rotation.z = now.right;
      parts.armLeft.rotation.z = -now.arms - (calm ? 0 : Math.sin(time * 2.2) * 0.05);
      parts.armRight.rotation.z = now.arms + (calm ? 0 : Math.sin(time * 2.2 + 1) * 0.05 + speaking * 0.25);

      const y = size.h - box.y - box.h;
      renderer.setRenderTarget(null);
      renderer.setViewport(box.x, y, box.w, box.h);
      renderer.setScissor(box.x, y, box.w, box.h);
      renderer.setScissorTest(true);
      renderer.clearDepth();
      camera.aspect = box.w / box.h;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      renderer.setScissorTest(false);
    },
  };
}
