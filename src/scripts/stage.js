// The sculptures behind the page: one renderer, one scene, and a camera that
// follows whichever "room" of the page is on screen. Nothing is drawn while
// the page's opaque floors cover the canvas or the tab is hidden.
import {
  ACESFilmicToneMapping, BoxGeometry, BufferAttribute, Color, DirectionalLight, ExtrudeGeometry, Group, InstancedMesh,
  IcosahedronGeometry, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  PerspectiveCamera, PMREMGenerator, PointLight, Scene, Shape, SphereGeometry, Vector3, Vector4, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import bufferText from '../samples/quantities.mon?raw';
import { stage as shared } from './bus.js';

const { lerp, clamp, smoothstep, damp } = MathUtils;

/// Light

const softboxes = () => {
  const room = new Scene();
  const panel = (color, strength, size, position) => {
    const mesh = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength) }));
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel('#ffffff', 9, [7, 1.1, .1], [0, 7, 3]);
  panel('#fff1dc', 7, [1.1, 8, .1], [-8, 1, 2]);
  panel('#dfeaff', 5, [.7, 9, .1], [8, 0, -1]);
  panel('#ffffff', 2.2, [6, .5, .1], [2, -6, 5]);
  panel('#ffffff', 3, [.5, 6, .1], [3, 2, 9]);
  panel('#ffffff', .3, [9, 9, .1], [-4, 1, 11]);
  return room;
};

/// Monad: the parenthesis of the page's own typeface, nested

const parenthesis = () => {
  const s = new Shape();
  s.moveTo(333, -241);
  s.quadraticCurveTo(333, -250, 315, -250); s.lineTo(302, -250);
  s.quadraticCurveTo(295, -244, 274, -226); s.quadraticCurveTo(94, -62, 94, 250);
  s.quadraticCurveTo(94, 372, 123, 473); s.quadraticCurveTo(169, 630, 274, 726);
  s.quadraticCurveTo(281, 732, 290, 739.5); s.quadraticCurveTo(299, 747, 302, 750);
  s.lineTo(315, 750); s.quadraticCurveTo(327, 750, 330, 747);
  s.quadraticCurveTo(333, 744, 333, 741); s.quadraticCurveTo(333, 737, 322, 726);
  s.quadraticCurveTo(167, 562, 167, 250); s.quadraticCurveTo(167, -62, 322, -226);
  s.quadraticCurveTo(333, -237, 333, -241);
  const geometry = new ExtrudeGeometry(s, { depth: 70, bevelEnabled: true, bevelThickness: 26, bevelSize: 15, bevelOffset: -6, bevelSegments: 6, curveSegments: 40 });
  geometry.translate(-94, -250, -35);
  geometry.scale(.0042, .0042, .0042);
  return geometry;
};

const monad = () => {
  const group = new Group();
  const geometry = parenthesis();
  const colors = ['#8fd3ae', '#8fd3ae', '#ff8a5c'];
  const pairs = [1, .66, .4].map((scale, index) => {
    const pair = new Group();
    const material = new MeshPhysicalMaterial({ color: colors[index], metalness: .85, roughness: .3, clearcoat: .7, clearcoatRoughness: .1, envMapIntensity: 1.25 });
    const left = new Mesh(geometry, material);
    const right = new Mesh(geometry, material);
    right.rotation.z = Math.PI;
    left.scale.setScalar(scale);
    right.scale.setScalar(scale);
    pair.add(left, right);
    group.add(pair);
    return { pair, left, right, scale, material };
  });
  const core = new Mesh(new SphereGeometry(.17, 48, 32), new MeshStandardMaterial({ color: '#fffaf0', emissive: '#fff4e0', emissiveIntensity: .7, roughness: .35, envMapIntensity: .6 }));
  group.add(core);
  let open = 1;
  group.userData.update = (time, delta) => {
    open = delta ? damp(open, shared.parentheses, 3.2, delta) : shared.parentheses;
    pairs.forEach(({ pair, left, right, scale }, index) => {
      const gone = 1 - open;
      const reach = 1.42 * scale + gone * (3.4 - index * .5);
      left.position.x = -reach;
      right.position.x = reach;
      left.rotation.y = -gone * 1.3;
      right.rotation.y = gone * 1.3;
      pair.rotation.y = Math.sin(time * .32 + index * .9) * (.3 + index * .14);
      pair.rotation.x = Math.sin(time * .21 + index * 1.7) * .09;
      pair.visible = open > .02;
      left.scale.setScalar(scale * Math.max(open, .001));
      right.scale.setScalar(scale * Math.max(open, .001));
    });
    core.scale.setScalar(1 + (1 - open) * 1.6);
  };
  return group;
};

/// Obsidian: a core with concave flake scars, as knapped volcanic glass breaks

const SIZE = new Vector3(1.32, 2.15, 1.05);

const obsidian = () => {
  const geometry = new IcosahedronGeometry(1, 88);
  const position = geometry.attributes.position;
  let seed = 11;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const scars = Array.from({ length: 26 }, (_, index) => {
    const y = 1 - (2 * (index + .5)) / 26;
    const angle = index * 2.39996 + random() * .5;
    const ring = Math.sqrt(1 - y * y);
    const direction = new Vector3(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
    const radius = .9 + random() * 1.5;
    const depth = .7 + random() * .17;
    const strike = new Vector3(random() - .5, random() - .5, random() - .5).cross(direction).normalize().multiplyScalar(.8).add(direction);
    return { center: direction.multiplyScalar(depth + radius), radius, strike };
  });
  const p = new Vector3(), d = new Vector3();
  for (let i = 0; i < position.count; i += 1) {
    d.fromBufferAttribute(position, i).normalize();
    let reach = 1;
    for (const { center, radius } of scars) {
      const along = d.dot(center);
      const inside = along * along - center.lengthSq() + radius * radius;
      const hit = inside > 0 ? along - Math.sqrt(inside) : 0;
      if (hit > 0) reach = Math.min(reach, hit);
    }
    p.copy(d).multiplyScalar(reach);
    position.setXYZ(i, p.x * SIZE.x, p.y * SIZE.y, p.z * SIZE.z);
  }
  const material = new MeshPhysicalMaterial({
    color: '#3a3027', roughness: .12, metalness: .7, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.1,
    sheen: .6, sheenColor: new Color('#e2a94e'), sheenRoughness: .3,
  });
  // The scars are found again for every pixel, so their ridges stay sharp.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.scars = { value: scars.map(({ center, radius }) => new Vector4(...center, radius)) };
    shader.uniforms.strikes = { value: scars.map(({ strike }) => strike) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCarved;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCarved = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vCarved;
        uniform vec4 scars[${scars.length}];
        uniform vec3 strikes[${scars.length}];
        uniform mat3 normalMatrix;
        vec3 carvedNormal() {
          vec3 size = vec3(${SIZE.toArray().join(', ')});
          vec3 d = normalize(vCarved / size);
          float reach = 1.0;
          vec3 n = d;
          for (int i = 0; i < ${scars.length}; i++) {
            float along = dot(d, scars[i].xyz);
            float inside = along * along - dot(scars[i].xyz, scars[i].xyz) + scars[i].w * scars[i].w;
            if (inside <= 0.0) continue;
            float hit = along - sqrt(inside);
            if (hit <= 0.0 || hit > reach) continue;
            reach = hit;
            vec3 p = d * hit;
            vec3 away = p - strikes[i];
            float far = length(away);
            // Ripples run outwards from where the blow landed.
            n = normalize(normalize(scars[i].xyz - p) + away / far * sin(far * 34.0) * 0.016 * smoothstep(0.15, 0.9, far));
          }
          return normalize(normalMatrix * (n / size));
        }`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = carvedNormal();\nvec3 nonPerturbedNormal = normalize(vNormal);')
      .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = normal;');
  };
  const mesh = new Mesh(geometry, material);
  mesh.rotation.z = -.26;
  const group = new Group();
  group.add(mesh);
  group.userData.update = (time) => { mesh.rotation.y = time * .16 + .6; };
  return group;
};

/// Glemax: a buffer whose words are the words of a real file, and its cursor

const glemax = () => {
  const cell = .076, leading = .36;
  const tones = { key: '#f4f3ee', type: '#7ab6f2', plain: '#8c9093' };
  const parts = [], stops = [];
  const lines = bufferText.trimEnd().split('\n');
  const middle = Math.max(...lines.map((line) => line.length)) / 2;
  lines.forEach((line, row) => {
    for (const { 0: word, index } of line.matchAll(/[^\s()[\]]+/g)) {
      const width = word.length * cell - .03;
      const x = (index + word.length / 2 - middle) * cell, y = ((lines.length - 1) / 2 - row) * leading;
      const tone = /^(define|lambda|if|with|show|local)$/.test(word) ? tones.key : /^[A-Z]/.test(word) ? tones.type : tones.plain;
      const part = new RoundedBoxGeometry(Math.max(width, .05), .17, .12, 3, .045);
      part.translate(x, y, 0);
      const color = new Color(tone);
      part.setAttribute('color', new BufferAttribute(Float32Array.from({ length: part.attributes.position.count * 3 }, (_, i) => color.toArray()[i % 3]), 3));
      parts.push(part);
      stops.push([x + width / 2 + .09, y]);
    }
  });
  const text = new Mesh(mergeGeometries(parts), new MeshPhysicalMaterial({ vertexColors: true, roughness: .36, metalness: .35, clearcoat: .5, envMapIntensity: .7 }));
  const cursor = new Mesh(new RoundedBoxGeometry(.13, .29, .2, 3, .03), new MeshStandardMaterial({ color: '#7ab6f2', emissive: '#4f9df0', emissiveIntensity: 2.4 }));
  const glow = new PointLight('#5aa5f5', 3.2, 2.6, 1.6);
  glow.position.z = .45;
  cursor.add(glow);
  const board = new Group();
  board.add(text, cursor);
  board.rotation.set(-.1, -.42, .03);
  const group = new Group();
  group.add(board);
  group.userData.update = (time, delta) => {
    const [x, y] = stops[Math.floor(time * 2.4) % stops.length];
    const quick = delta ? 1 - Math.exp(-delta * 22) : 1;
    cursor.position.set(lerp(cursor.position.x, x, quick), lerp(cursor.position.y, y, quick), .05);
    board.rotation.y = -.42 + Math.sin(time * .27) * .12;
    board.position.y = Math.sin(time * .5) * .05;
  };
  return group;
};

/// XOS: its mark, an X of pixels, and the pixels that come to it from the other three

const xos = () => {
  const geometry = new RoundedBoxGeometry(.98, .98, .98, 4, .09);
  const cross = new MeshPhysicalMaterial({ color: '#8c9dff', metalness: .55, roughness: .24, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.35, emissive: '#2a35a8', emissiveIntensity: .5 });
  const side = new MeshPhysicalMaterial({ color: '#83f5c1', metalness: .4, roughness: .3, clearcoat: 1, envMapIntensity: 1, emissive: '#1f7a58', emissiveIntensity: .5 });
  const group = new Group(), pixels = [];
  for (let y = 0; y < 5; y += 1) for (let x = 0; x < 5; x += 1) {
    const arm = x === y || x === 4 - y;
    if (!arm && !(y === 2 && x % 4 === 0)) continue;
    const pixel = new Mesh(geometry, arm ? cross : side);
    pixel.userData = { x: x - 2, y: 2 - y, late: Math.hypot(x - 2, y - 2) };
    if (!arm) pixel.scale.setScalar(.72);
    group.add(pixel);
    pixels.push(pixel);
  }
  group.userData.update = (time) => {
    group.rotation.y = Math.sin(time * .3) * .5 - .15;
    group.rotation.x = Math.sin(time * .23) * .14;
    // A wave runs outwards from the middle, as if each arrival were passed on.
    for (const { position, userData: { x, y, late } } of pixels) position.set(x, y, Math.sin(time * 1.5 - late * 1.1) * .16);
  };
  return group;
};

const COUNT = 34; // pixels on each way
const streams = (names) => {
  const tones = { monad: '#8fd3ae', obsidian: '#e2b978', glemax: '#7ab6f2' };
  const matrix = new Matrix4(), to = new Vector3(), from = new Vector3(), bend = new Vector3(), spot = new Vector3();
  const group = new Group();
  const ways = names.map((name) => {
    const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: new Color(tones[name]).multiplyScalar(1.5) }), COUNT);
    mesh.frustumCulled = false;
    group.add(mesh);
    return { name, mesh };
  });
  group.userData.flow = (time, pieces, centre, strength) => {
    group.visible = strength > .02;
    if (!group.visible) return;
    ways.forEach(({ name, mesh }, way) => {
      from.copy(pieces[name].position); to.copy(centre.position);
      bend.lerpVectors(from, to, .5);
      // Bowed to one side, so the three ways turn into the middle.
      bend.x += (to.y - from.y) * .24; bend.y -= (to.x - from.x) * .24; bend.z += 1.1;
      for (let i = 0; i < COUNT; i += 1) {
        const t = (i / COUNT + time * .055 + way * .13) % 1, u = 1 - t;
        spot.set(0, 0, 0).addScaledVector(from, u * u).addScaledVector(bend, 2 * u * t).addScaledVector(to, t * t);
        // Unseen where it leaves a piece and where it reaches the middle.
        const size = .085 * strength * smoothstep(t, .26, .42) * (1 - smoothstep(t, .74, .86)) * (.55 + .45 * Math.sin(i * 7.3) ** 2);
        matrix.makeScale(size, size, size).setPosition(spot);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
  };
  return group;
};

/// Rooms: where the camera stands for each part of the page

const home = { monad: -4.7, obsidian: 0, glemax: 4.9 };
const rooms = {
  // `spread` is the distance between the pieces; `orbit` brings them around XOS instead, whose
  // size is `heart` and which hangs at `cx`, `cy` until they do.
  //        look at      size of view   shift of the subject on wide / tall screens
  hero: { x: .1, y: 0, width: 15.4, height: 11.4, wide: [0, -.235], tall: [0, -.12], spread: 1, orbit: 0, heart: .25 },
  monad: { x: home.monad * 3, y: 0, width: 9.6, height: 5.9, wide: [.24, 0], tall: [0, .23], spread: 3, orbit: 0, heart: 0 },
  obsidian: { x: 0, y: 0, width: 8.6, height: 5.6, wide: [.2, .02], tall: [0, .16], spread: 3, orbit: 0, heart: 0 },
  glemax: { x: home.glemax * 3, y: 0, width: 9.4, height: 5.8, wide: [.17, .05], tall: [0, .18], spread: 3, orbit: 0, heart: 0 },
  xos: { x: 0, y: 0, width: 11.6, height: 10.8, wide: [.24, .01], tall: [0, .2], spread: 1, orbit: 1, heart: .56 },
  end: { x: 0, y: 0, width: 13.5, height: 13, wide: [.31, .05], tall: [0, .27], spread: 1, orbit: 1, heart: .5 },
};
// Around the middle: how far, how large, and where on the circle.
const orbits = { monad: [3.35, .46, 0], obsidian: [3.35, .56, 2.094], glemax: [3.35, .46, 4.189] };

export const mount = (canvas) => {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' });
  if (!context) throw new Error('WebGL 2 is not available');
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setClearColor(0, 0);
  const scene = new Scene();
  const prefilter = new PMREMGenerator(renderer);
  const light = prefilter.fromScene(softboxes(), .03).texture;
  prefilter.dispose();
  const key = new DirectionalLight('#fff3e2', 1.6);
  key.position.set(-3, 5, 6);
  scene.add(key);

  const pieces = { monad: monad(), obsidian: obsidian(), glemax: glemax() };
  for (const piece of Object.values(pieces)) {
    piece.traverse(({ material }) => { if (material) material.envMap = light; });
    scene.add(piece);
  }

  const heart = xos(), ways = streams(Object.keys(pieces));
  heart.traverse(({ material }) => { if (material) material.envMap = light; });
  scene.add(heart, ways);

  const camera = new PerspectiveCamera(26, 1, .1, 200);
  const elements = [...document.querySelectorAll('[data-room]')];
  const endRoom = document.querySelector('[data-room=end]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let width = 0, height = 0, ratio = Math.min(devicePixelRatio, 1.75), last = 0, clock = 0, slow = 0, request = 0, at = null;

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    wake();
  };

  // Blend the stations of the rooms on screen by how central each one is.
  const view = () => {
    const sum = { x: 0, y: 0, width: 0, height: 0, dx: 0, dy: 0, spread: 0, orbit: 0, heart: 0, drift: 0 };
    const tall = width / height < .85;
    let total = 0;
    for (const element of elements) {
      const box = element.getBoundingClientRect();
      if (box.bottom < 0 || box.top > height) continue;
      const offset = (box.top + box.height / 2 - height / 2) / ((box.height + height) / 2);
      const weight = smoothstep(1 - Math.abs(offset), 0, 1) + 1e-4;
      const room = rooms[element.dataset.room];
      const [dx, dy] = tall ? room.tall : room.wide;
      total += weight;
      for (const name of ['x', 'y', 'width', 'height', 'spread', 'orbit', 'heart']) sum[name] += room[name] * weight;
      sum.dx += dx * weight; sum.dy += dy * weight; sum.drift += offset * weight;
    }
    if (!total) return null;
    for (const name in sum) sum[name] /= total;
    return sum;
  };

  const draw = (now) => {
    request = 0;
    const goal = view();
    if (!goal || document.hidden) { last = 0; at = null; return; }
    const still = calm.matches;
    const delta = still || !last ? 0 : Math.min((now - last) / 1000, .1);
    // The camera has some weight: a mouse wheel moves in steps, but it does not.
    if (at && delta && Math.abs(goal.x - at.x) < 16) for (const name in goal) at[name] = damp(at[name], goal[name], 9, delta);
    else at = goal;
    last = now;
    clock += delta;
    pointer.sx = delta ? damp(pointer.sx, pointer.x, 3, delta) : 0;
    pointer.sy = delta ? damp(pointer.sy, pointer.y, 3, delta) : 0;

    const g = smoothstep(at.orbit, 0, 1);
    for (const [name, piece] of Object.entries(pieces)) {
      const [far, size, turn] = orbits[name], angle = turn + clock * .09;
      piece.position.set(lerp((home[name] ?? 0) * at.spread, Math.sin(angle) * far, g), Math.cos(angle) * far * g, Math.sin(angle * 2) * .5 * g);
      piece.scale.setScalar(lerp(1, size, g));
      piece.userData.update(clock, delta);
    }
    // On a tall screen the opening has no room for a fourth piece.
    const wide = width / height > 1.2 && width > 960, size = wide ? at.heart : lerp(0, at.heart, g);
    heart.visible = size > .01;
    heart.scale.setScalar(Math.max(size, .001));
    heart.position.set(lerp(4.05, 0, g), lerp(4, 0, g), 0);
    heart.userData.update(clock);
    ways.userData.flow(clock, pieces, heart, smoothstep(size, .05, .3));

    const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const aspect = width / height;
    const distance = Math.max(at.height / 2 / half, at.width / 2 / half / aspect);
    const turn = pointer.sx * .1 + at.drift * .35;
    camera.aspect = aspect;
    camera.position.set(at.x + Math.sin(turn) * distance, at.y + .25 - pointer.sy * .5 - at.drift * .8, Math.cos(turn) * distance);
    camera.lookAt(at.x, at.y, 0);
    camera.setViewOffset(width, height, -at.dx * width, at.dy * height, width, height);
    // On a phone the last room is mostly text, so its sculpture steps back.
    canvas.style.opacity = aspect < .85 && endRoom.getBoundingClientRect().top < height * .6 ? .3 : '';
    renderer.render(scene, camera);

    if (!still) {
      // Give up resolution, not smoothness, on slow machines.
      slow = delta > .028 ? slow + 1 : Math.max(0, slow - .5);
      if (slow > 24 && ratio > .8) { ratio = Math.max(.75, ratio * .75); slow = 0; resize(); }
      wake();
    }
  };
  function wake() { request ||= requestAnimationFrame(draw); }

  addEventListener('scroll', wake, { passive: true });
  addEventListener('stage', wake);
  addEventListener('pointermove', (event) => { pointer.x = (event.clientX / width) * 2 - 1; pointer.y = (event.clientY / height) * 2 - 1; }, { passive: true });
  document.addEventListener('visibilitychange', wake);
  calm.addEventListener('change', wake);
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', wake);
  new ResizeObserver(resize).observe(canvas);
  resize();
  canvas.dataset.ready = 'true';
};
