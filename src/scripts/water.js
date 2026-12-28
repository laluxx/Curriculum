// The pool: src/wasm/water steps the engine's water and floats the balls; this file
// draws it under the lamps of the museum's dark wing, and plays what falls in.
import url from '../wasm/water.wasm?url';
import { COVER, clock, hasGpu, program } from './gl.js';

const WIDE = 8, LONG = 7, DEEP = 1.2, COLUMNS = 256, ROWS = 128, LAMPS = 54;
const LOOK = `#version 300 es
precision highp float;
uniform sampler2D surface; uniform vec2 view, basin, cell; uniform vec3 eye, right, up, ahead; uniform float lens, time;
uniform vec4 lamps[${LAMPS}], balls[3];
out vec4 color;
const vec3 WARM = vec3(1.0, 0.56, 0.22);
vec4 water(vec2 p) { return texture(surface, p / basin + 0.5); }
// The lamps, and a ring of light at the far end.
vec3 lights(vec3 o, vec3 d, float soft, float end) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${LAMPS}; ++i) {
    vec3 to = lamps[i].xyz - o; float t = dot(to, d); if (t <= 0.0 || t > end) continue;
    float far = length(to - d * t), r = 0.055 + soft * t * 0.4, w = max(0.0016 * t, soft * t * 0.5);
    sum += (mix(WARM, vec3(1.0, 0.86, 0.66), 0.6) * smoothstep(r + w, r - w, far) * 2.6 * (0.055 * 0.055) / (r * r) + WARM * max(0.00075 / (far * far + 0.004 + soft * 0.02) - 0.0035, 0.0)) * lamps[i].w;
  }
  float t = (-7.5 - o.z) / d.z;
  if (t > 0.0 && t < end) { vec2 q = o.xy + d.xy * t - vec2(0.0, 1.45); float e = abs(length(q) - 0.95), w = 0.014 + 0.0012 * t + soft * t * 0.3; sum += vec3(1.0, 0.72, 0.42) * (exp(-e * e / (w * w)) * 1.8 * 0.02 / w + max(0.006 / (e + 0.05) - 0.014, 0.0)); }
  return sum;
}
float meet(vec3 o, vec3 d, vec4 s) { vec3 to = o - s.xyz; float b = dot(to, d), h = b * b - dot(to, to) + s.w * s.w; return h < 0.0 ? 1e9 : (b < 0.0 ? -b - sqrt(h) : 1e9); }
vec3 ball(int i, vec3 p, vec3 d) {
  vec3 n = normalize(p - balls[i].xyz), base = i == 0 ? vec3(0.85, 0.04, 0.03) : i == 1 ? vec3(0.95, 0.52, 0.02) : vec3(0.72, 0.70, 0.66), lit = vec3(0.0);
  for (int k = 0; k < ${LAMPS}; k += 3) { vec3 to = lamps[k].xyz - p; float far = dot(to, to); lit += WARM * max(dot(n, to) / sqrt(far), 0.0) / (far + 0.3) * lamps[k].w; }
  float f = 0.04 + 0.96 * pow(1.0 - max(dot(-d, n), 0.0), 5.0);
  return base * (lit * 0.34 + 0.012) + lights(p, reflect(d, n), 0.02, 1e9) * (f + 0.03);
}
vec3 around(vec3 o, vec3 d, float soft) {
  float best = 1e9; int which = -1;
  for (int i = 0; i < 3; ++i) { float t = meet(o, d, balls[i]); if (t < best) { best = t; which = i; } }
  return which >= 0 ? ball(which, o + d * best, d) : lights(o, d, soft, 1e9);
}
void main() {
  vec2 s = (gl_FragCoord.xy * 2.0 - view) / view.y; vec3 way = normalize(ahead * lens + right * s.x + up * s.y), c;
  float t = way.y < 0.0 ? -eye.y / way.y : 1e9;
  for (int i = 0; i < 3 && t < 1e8; ++i) { vec2 at = eye.xz + way.xz * t; if (any(greaterThan(abs(at), basin * 0.5))) break; t = (water(at).r - eye.y) / way.y; }
  vec3 p = eye + way * t; float solid = 1e9;
  for (int i = 0; i < 3; ++i) solid = min(solid, meet(eye, way, balls[i]));
  vec2 out_ = abs(p.xz) - basin * 0.5; float edge = max(out_.x, out_.y);
  if (solid < t || t > 1e8) c = around(eye, way, 0.0);
  else if (edge > 0.0) { // the rim: a brass line, then a floor as black as the water
    float w = 0.0014 * t; c = vec3(0.95, 0.55, 0.22) * smoothstep(0.03 + w, 0.03, edge) * 0.55 + lights(p, reflect(way, vec3(0.0, 1.0, 0.0)), 0.05, 1e9) * 0.03 + lights(eye, way, 0.0, t);
  } else {
    vec2 q = p.xz, e = cell; vec4 w = water(q);
    vec2 slope = vec2(water(q + vec2(e.x, 0.0)).r - water(q - vec2(e.x, 0.0)).r, water(q + vec2(0.0, e.y)).r - water(q - vec2(0.0, e.y)).r) / (2.0 * e);
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y)); if (dot(n, way) > -0.02) n = normalize(n - way * (dot(n, way) + 0.02));
    float f = 0.02 + 0.98 * pow(1.0 - max(dot(-way, n), 0.0), 5.0); vec3 back = reflect(way, n); back.y = abs(back.y);
    c = around(p + n * 0.002, back, 0.004) * (f * 1.7 + 0.06);
    c += vec3(0.005, 0.075, 0.085) * smoothstep(0.0, 0.16, length(slope)) * (0.35 + 0.65 * smoothstep(-0.03, 0.06, w.r)) * 0.75; // light let through where it is steep
    c = mix(c, vec3(0.42, 0.36, 0.30) * 0.5, clamp(w.b * 0.7, 0.0, 0.8)); c += vec3(0.02, 0.10, 0.11) * min(w.a, 1.0) + lights(eye, way, 0.0, t);
  }
  c = 1.0 - exp(-c * 1.35); c = pow(max(c - 0.0015, 0.0), vec3(1.0 / 2.2));
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  color = vec4(c + step(0.004, c) * noise / 255.0, 1.0); // off stays off
}`;

const { abs, cos, exp, hypot, max, min, random, sin } = Math;
const unit = (v) => { const l = hypot(...v); return v.map((x) => x / l); };
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const metres = (x) => (x < 1 ? `${Math.round(x * 100)} cm` : `${x.toFixed(1)} m`);

export const mount = async (root) => {
  if (!hasGpu()) throw new Error('no GPU');
  const canvas = root.querySelector('canvas'), report = root.querySelector('.report'), size = root.querySelector('[data-size]'), loud = root.querySelector('[data-loud]'), rain = root.querySelector('[data-rain]');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL 2 is not available');
  const look = program(gl, COVER, LOOK);
  const { sin: s, cos: c, exp: e, tanh, pow } = Math;
  const { instance: { exports: pool } } = await WebAssembly.instantiate(await (await fetch(url)).arrayBuffer(), { math: { sin: s, cos: c, exp: e, tanh, pow } });
  if (!pool.open(WIDE, LONG, DEEP, COLUMNS, ROWS)) throw new Error('no room for the pool');
  pool.place(0, 1.5, .1, .6, .27, 260);
  pool.place(1, -1.9, .1, -.7, .19, 300);
  pool.place(2, .1, .1, -2.1, .23, 220);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  gl.bindVertexArray(gl.createVertexArray());
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, COLUMNS, ROWS);
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);

  // Lamps that hang as if by chance, but the same for everyone.
  let seed = 7;
  const chance = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const lamps = Array.from({ length: LAMPS }, (_, i) => ({ at: [(chance() - .5) * 11, .75 + chance() ** 1.4 * 3, -6.6 + (i / LAMPS) * 8.6], phase: chance() * 6.3, flare: 0, due: 0 }));
  const packed = new Float32Array(LAMPS * 4), balls = new Float32Array(12);

  /// Sound
  let context, out, voices = 0;
  const play = (frames, x, level = 1) => {
    if (!context || voices > 20) return;
    const buffer = context.createBuffer(1, frames, 48000), source = context.createBufferSource(), place = context.createStereoPanner(), gain = context.createGain();
    buffer.copyToChannel(new Float32Array(pool.memory.buffer, pool.samples(), frames).slice(), 0);
    source.buffer = buffer;
    place.pan.value = max(-1, min(1, x / WIDE * 1.7));
    gain.gain.value = level;
    source.connect(gain).connect(place).connect(out);
    source.start();
    voices += 1;
    source.addEventListener('ended', () => { voices -= 1; place.disconnect(); });
  };
  const speakers = () => { // only ever after a hand has asked for it
    if (!context) {
      context = new AudioContext({ latencyHint: 'interactive' });
      out = context.createGain();
      out.connect(context.createDynamicsCompressor()).connect(context.destination);
    }
    out.gain.value = Number(loud.value) * 1.5;
    if (context.state === 'suspended') context.resume();
  };
  const dice = () => 1 + Math.floor(random() * 1e9);

  /// Disturbing it
  let clockTime = 0, stirred = 0;
  const flare = (x, z, much) => { for (const lamp of lamps) { const far = hypot(lamp.at[0] - x, lamp.at[2] - z); if (far < 3.2) { lamp.due = clockTime + far / 2.2; lamp.next = much * (1 - far / 3.2); } } };
  const stone = (x, z) => {
    const r = Number(size.value);
    pool.strike(x, z, r, -2.1 - r * 3);
    flare(x, z, 1.8);
    speakers();
    play(pool.plunge(r, 2600, 3.2, dice()), x);
    const long = r * 4;
    report.textContent = `Rings about ${metres(long)} long cross the pool at ${pool.pace(long).toFixed(2)} m/s. Ones four times as long make ${pool.pace(long * 4).toFixed(2)} m/s and get there first.`;
    root.dataset.stones = Number(root.dataset.stones ?? 0) + 1;
    stirred = 14;
    wake();
  };
  let due = 0, told = 0;
  const shower = (delta) => {
    for (due += delta * 26; due > 1; due -= 1) {
      const x = (random() - .5) * WIDE * .96, z = (random() - .5) * LONG * .96, r = .0007 + random() ** 2 * .0021;
      pool.strike(x, z, .05, -.55 * r / .0015);
      if (random() < .55) play(pool.drop(r, 7, dice()), x, .5);
      if (clockTime > told) { told = clockTime + 2.4; report.textContent = `A bubble ${(r * 2000).toFixed(1)} mm wide sings at ${Math.round(pool.note(r) / 10) * 10} Hz: the smaller, the higher. That is what rain sounds like.`; }
    }
  };

  /// Looking
  const lean = { x: 0, y: 0, sx: 0, sy: 0 };
  const frame = () => {
    const tall = canvas.clientWidth / canvas.clientHeight, lens = max(1.55, min(1.9, 2.5 - tall * .45));
    const eye = [lean.sx * .7, 1.75 + lean.sy * .25, 5.6], ahead = unit([-eye[0] * .8, .42 - eye[1], -3.2 - eye[2]]), right = unit(cross(ahead, [0, 1, 0]));
    return { eye, ahead, right, up: cross(right, ahead), lens };
  };
  let owed = 0;
  const wake = clock(canvas, (delta) => {
    const still = calm.matches;
    clockTime += delta;
    stirred = max(0, stirred - delta);
    lean.sx += (lean.x - lean.sx) * (1 - exp(-2.5 * delta)); lean.sy += (lean.y - lean.sy) * (1 - exp(-2.5 * delta));
    const wet = rain.getAttribute('aria-pressed') === 'true';
    if (wet) shower(delta);
    for (owed = min(owed + delta, .05); owed >= 1 / 60; owed -= 1 / 60) {
      const hit = pool.step(1 / 60);
      if (hit > 1.2 && context) play(pool.plunge(.1, 300, hit, dice()), 0, .4);
    }
    const state = new Float32Array(pool.memory.buffer, pool.balls(), 27);
    for (let i = 0; i < 3; i += 1) balls.set([state[i * 9], state[i * 9 + 1], state[i * 9 + 2], state[i * 9 + 6]], i * 4);
    lamps.forEach((lamp, i) => {
      if (lamp.next && clockTime >= lamp.due) { lamp.flare = max(lamp.flare, lamp.next); lamp.next = 0; }
      lamp.flare *= exp(-1.7 * delta);
      packed.set([...lamp.at, .62 + (still ? 0 : .3 * sin(clockTime * .7 + lamp.phase)) + lamp.flare], i * 4);
    });
    const { eye, ahead, right, up, lens } = frame();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLUMNS, ROWS, gl.RGBA, gl.FLOAT, new Float32Array(pool.memory.buffer, pool.cells(), COLUMNS * ROWS * 4));
    gl.useProgram(look.id);
    for (const [name, value] of Object.entries({ eye, ahead, right, up })) gl.uniform3fv(look.at[name], value);
    gl.uniform4fv(look.at.lamps, packed); gl.uniform4fv(look.at.balls, balls);
    gl.uniform2f(look.at.view, canvas.width, canvas.height); gl.uniform2f(look.at.basin, WIDE, LONG); gl.uniform2f(look.at.cell, WIDE / COLUMNS, LONG / ROWS);
    gl.uniform1f(look.at.lens, lens);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.ready = 'true';
    return !still || wet || stirred > 0;
  });

  /// Hands
  const under = (event) => {
    const box = canvas.getBoundingClientRect(), { eye, ahead, right, up, lens } = frame();
    const sx = ((event.clientX - box.left) * 2 - box.width) / box.height, sy = 1 - (event.clientY - box.top) / box.height * 2;
    const way = ahead.map((x, i) => x * lens + right[i] * sx + up[i] * sy), t = -eye[1] / way[1];
    const x = eye[0] + way[0] * t, z = eye[2] + way[2] * t;
    return t > 0 && abs(x) < WIDE / 2 && abs(z) < LONG / 2 ? [x, z] : null;
  };
  let held = null;
  canvas.addEventListener('pointerdown', (event) => { const at = !event.button && under(event); if (at) { held = at; stone(...at); } });
  canvas.addEventListener('pointermove', (event) => {
    const box = canvas.getBoundingClientRect();
    lean.x = (event.clientX - box.left) / box.width * 2 - 1; lean.y = (event.clientY - box.top) / box.height * 2 - 1;
    const at = held && under(event);
    if (at && hypot(at[0] - held[0], at[1] - held[1]) > .09) { pool.strike(...at, .085, -1.1); if (random() < .3) play(pool.drop(.0025, 4, dice()), at[0], .7); held = at; stirred = 14; wake(); }
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { held = null; });
  root.querySelector('[data-stone]').addEventListener('click', () => stone((random() - .5) * 4.4, (random() - .5) * 4));
  size.addEventListener('input', () => { root.querySelector('[data-across]').textContent = metres(Number(size.value)); });
  loud.addEventListener('input', speakers);
  const pour = (on) => { rain.setAttribute('aria-pressed', on); rain.textContent = on ? 'Stop the rain' : 'Let it rain'; if (on) { speakers(); told = 0; } wake(); };
  rain.addEventListener('click', () => pour(rain.getAttribute('aria-pressed') !== 'true'));
  new IntersectionObserver(([{ isIntersecting }]) => { if (!isIntersecting && rain.getAttribute('aria-pressed') === 'true') pour(false); }).observe(canvas);
  // One silent ring to begin with, once somebody is there to see it.
  if (!calm.matches) new IntersectionObserver(([{ isIntersecting }], watcher) => { if (isIntersecting) { watcher.disconnect(); pool.strike(-.7, .9, .16, -2.4); flare(-.7, .9, 1.4); } }, { threshold: .6 }).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => root.classList.add('unlit'));
  wake();
};
