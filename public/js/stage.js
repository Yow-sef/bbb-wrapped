import * as THREE from '../vendor/three.js';
import { MAX_BLOCKS } from './scenes.js';

const FOV = 26;
const HALF_FOV = Math.tan(FOV / 2 * Math.PI / 180);
const FLOOR = -0.5;

const easeOut = t => 1 - (1 - t) ** 3;
const easeInOut = t => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const settle = t => t < 0.72 ? (t / 0.72) ** 2 : 1 - 0.09 * Math.sin((t - 0.72) / 0.28 * Math.PI);
const mix = (a, b, t) => a + (b - a) * t;

export function createStage(canvas, tagLayer, { calm = false, onLand = () => {} } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    return null;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 600);
  world.add(new THREE.HemisphereLight('#ffffff', '#b9b2dc', 2.35));
  const sun = new THREE.DirectionalLight('#fff8ec', 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  world.add(sun, sun.target);

  const mesh = new THREE.InstancedMesh(
    new THREE.RoundedBoxGeometry(0.98, 0.98, 0.98, 2, 0.09),
    new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0 }),
    MAX_BLOCKS,
  );
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  world.add(mesh);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR;
  floor.receiveShadow = true;
  world.add(floor);

  const slots = Array.from({ length: MAX_BLOCKS }, () => ({
    now: { x: 0, y: 0, z: 0, sx: 0, sy: 0, sz: 0, turn: 0, color: new THREE.Color('#fff') },
    from: null, to: null, delay: 0, time: 1, landed: true, fresh: true, spin: 0, phase: Math.random() * 6.3,
  }));

  let scene = null;
  let started = 0;
  let length = 0;
  let hopAt = -Infinity;
  let region = { x: 0, y: 0, w: 1, h: 1 };
  let size = { w: 1, h: 1 };
  let tags = [];
  let view = null;
  let framed = {};
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  const matrix = new THREE.Matrix4();
  const place = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const spin = new THREE.Quaternion();
  const euler = new THREE.Euler();

  function goal(block) {
    const [sx, sy, sz] = block.size ?? [1, 1, 1];
    return { x: block.x, y: block.y, z: block.z, sx, sy, sz, turn: block.turn ?? 0, color: new THREE.Color(block.color) };
  }

  function frameFor(target, box, screen) {
    const corners = target.blocks.flatMap(b => {
      const [sx, sy, sz] = b.size ?? [1, 1, 1];
      return [[-1, -1, -1], [1, 1, 1], [-1, 1, 1], [1, -1, -1], [1, 1, -1], [-1, -1, 1], [1, -1, 1], [-1, 1, -1]]
        .map(([x, y, z]) => new THREE.Vector3(b.x + x * sx / 2, b.y + y * sy / 2, b.z + z * sz / 2));
    });
    for (const tag of target.tags ?? []) corners.push(new THREE.Vector3(tag.x, tag.y, tag.z));
    const { yaw, pitch } = target;
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const back = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const up = new THREE.Vector3().crossVectors(back, right);
    const span = axis => {
      let low = Infinity;
      let high = -Infinity;
      for (const c of corners) { const v = c.dot(axis); low = Math.min(low, v); high = Math.max(high, v); }
      return [low, high];
    };
    const [x0, x1] = span(right);
    const [y0, y1] = span(up);
    const [, z1] = span(back);
    const look = new THREE.Vector3().addScaledVector(right, (x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2);
    const perPixel = Math.max((x1 - x0) / box.w, (y1 - y0) / box.h) * 1.12;
    return { look, yaw, pitch, distance: perPixel * screen.h / 2 / HALF_FOV + z1, ox: screen.w / 2 - (box.x + box.w / 2), oy: screen.h / 2 - (box.y + box.h / 2) };
  }

  function aim(v, screen, sway = 0, tilt = 0) {
    const yaw = v.yaw + sway;
    const pitch = v.pitch + tilt;
    camera.position.set(
      v.look.x + Math.sin(yaw) * Math.cos(pitch) * v.distance,
      v.look.y + Math.sin(pitch) * v.distance,
      v.look.z + Math.cos(yaw) * Math.cos(pitch) * v.distance,
    );
    camera.lookAt(v.look);
    camera.aspect = screen.w / screen.h;
    camera.setViewOffset(screen.w, screen.h, v.ox, v.oy, screen.w, screen.h);
    camera.updateMatrixWorld();
  }

  function light(target) {
    const reach = Math.max(...target.blocks.map(b => Math.hypot(b.x, b.y, b.z))) + 6;
    sun.position.set(reach * 0.7, reach * 1.5, reach * 1.1);
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 5 });
    sun.shadow.camera.updateProjectionMatrix();
  }

  function write(i, s, lift = 0, tumble = 0) {
    euler.set(tumble, s.turn + tumble * 0.7, 0);
    mesh.setMatrixAt(i, matrix.compose(place.set(s.x, s.y + lift, s.z), spin.setFromEuler(euler), scale.set(s.sx, s.sy, s.sz)));
    mesh.setColorAt(i, s.color);
  }

  function flush() {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  function show(next, { quick = false } = {}) {
    scene = next;
    started = performance.now() / 1000;
    length = 0;
    light(next);
    const order = slots.map((_, i) => i);
    const busy = order.filter(i => slots[i].now.sx > 0.01).sort(() => Math.random() - 0.5);
    const idle = order.filter(i => slots[i].now.sx <= 0.01);
    const queue = [...busy, ...idle];
    const heights = next.blocks.map(b => b.y);
    const low = Math.min(...heights);
    const tall = Math.max(...heights) - low || 1;

    queue.forEach((slotIndex, n) => {
      const slot = slots[slotIndex];
      const block = next.blocks[n];
      slot.from = { ...slot.now, color: slot.now.color.clone() };
      slot.landed = !block;
      if (block) {
        slot.to = goal(block);
        slot.fresh = slot.now.sx <= 0.01;
        if (slot.fresh) Object.assign(slot.from, { ...slot.to, y: block.y + 13 + Math.random() * 9, color: slot.to.color.clone() });
        slot.delay = quick ? Math.random() * 0.1 : (block.y - low) / tall * 0.65 + Math.random() * 0.3;
        slot.time = quick ? 0.35 : 0.6 + Math.random() * 0.2;
        slot.spin = slot.fresh ? 0 : (Math.random() < 0.5 ? -1 : 1) * Math.PI;
      } else {
        slot.to = { ...slot.from, sx: 0, sy: 0, sz: 0, color: slot.from.color };
        slot.fresh = false;
        slot.delay = Math.random() * 0.2;
        slot.time = 0.3;
        slot.spin = 0;
      }
      if (calm) Object.assign(slot, { delay: 0, time: 0.001, landed: true });
      length = Math.max(length, slot.delay + slot.time);
    });

    tagLayer.replaceChildren();
    tags = (next.tags ?? []).map(tag => {
      const element = document.createElement('span');
      element.textContent = tag.text;
      tagLayer.append(element);
      return { element, at: new THREE.Vector3(tag.x, tag.y, tag.z) };
    });
    tagLayer.classList.remove('in');
  }

  function move(time) {
    const elapsed = time - started;
    const hop = time - hopAt;
    const moving = elapsed <= length + 0.1;
    if (!moving && hop > 1.6 && !scene.float) return;
    let landed = 0;
    slots.forEach((slot, i) => {
      if (!slot.to) return write(i, slot.now);
      const t = Math.min(Math.max((elapsed - slot.delay) / slot.time, 0), 1);
      const { from, to, now } = slot;
      let lift = 0;
      let tumble = 0;
      if (slot.fresh) {
        now.x = to.x; now.z = to.z;
        now.y = mix(from.y, to.y, settle(t));
        const shown = Math.min(t * 6, 1);
        now.sx = to.sx * shown; now.sy = to.sy * shown; now.sz = to.sz * shown;
      } else {
        const e = easeInOut(t);
        for (const k of ['x', 'y', 'z', 'sx', 'sy', 'sz', 'turn']) now[k] = mix(from[k], to[k], e);
        lift = Math.sin(t * Math.PI) * 3.2 * Math.min(1, Math.hypot(to.x - from.x, to.z - from.z) / 4);
        tumble = slot.spin * (1 - easeOut(t)) * (t > 0 ? 1 : 0);
      }
      now.color.copy(from.color).lerp(to.color, easeInOut(t));
      if (t >= 1 && !slot.landed) { slot.landed = true; landed++; }
      if (!calm && hop < 1.6) {
        const h = Math.min(Math.max((hop - (now.x + 20) * 0.014) / 0.42, 0), 1);
        lift += Math.sin(h * Math.PI) * 1.1;
      }
      if (scene.float && !calm) lift += Math.sin(time * 1.8) * 0.45 * Math.min(t, 1);
      write(i, now, lift, tumble);
    });
    if (landed) onLand(Math.min(elapsed / (length || 1), 1));
    flush();
  }

  function frame(ms) {
    requestAnimationFrame(frame);
    if (!scene) return;
    const time = ms / 1000;
    move(time);
    if (framed.scene !== scene || framed.region !== region) framed = { scene, region, view: frameFor(scene, region, size) };
    const target = framed.view;
    if (!view || calm) view = { ...target, look: target.look.clone() };
    const k = 0.075;
    view.look.lerp(target.look, k);
    for (const key of ['yaw', 'pitch', 'distance', 'ox', 'oy']) view[key] = mix(view[key], target[key], k);
    pointer.sx = mix(pointer.sx, pointer.x, 0.05);
    pointer.sy = mix(pointer.sy, pointer.y, 0.05);
    aim(view, size, calm ? 0 : Math.sin(time * 0.45) * 0.09 + pointer.sx * 0.12, calm ? 0 : pointer.sy * 0.05);
    renderer.render(world, camera);

    if (tags.length && time - started > (calm ? 0 : 0.7)) tagLayer.classList.add('in');
    for (const { element, at } of tags) {
      place.copy(at).project(camera);
      element.style.transform = `translate(-50%, -50%) translate(${(place.x + 1) / 2 * size.w}px, ${(1 - place.y) / 2 * size.h}px)`;
    }
  }

  function resize(w, h, nextRegion) {
    if (w !== size.w || h !== size.h) {
      size = { w, h };
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      view = null;
    }
    region = nextRegion;
  }

  function snapshot(target, w, h) {
    const screen = { w, h };
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    light(target);
    slots.forEach((slot, i) => write(i, target.blocks[i] ? goal(target.blocks[i]) : { ...slot.now, sx: 0, sy: 0, sz: 0 }));
    flush();
    aim(frameFor(target, { x: 0, y: 0, w, h: h * 0.97 }, screen), screen);
    renderer.render(world, camera);
    const copy = Object.assign(document.createElement('canvas'), { width: w, height: h });
    copy.getContext('2d').drawImage(canvas, 0, 0);

    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(size.w, size.h, false);
    if (scene) light(scene);
    slots.forEach((slot, i) => write(i, slot.now));
    flush();
    return copy;
  }

  addEventListener('pointermove', event => {
    pointer.x = event.clientX / innerWidth * 2 - 1;
    pointer.y = event.clientY / innerHeight * 2 - 1;
  });
  requestAnimationFrame(frame);

  return { show, resize, snapshot, hop: () => { hopAt = performance.now() / 1000; } };
}
