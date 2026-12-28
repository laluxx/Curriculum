// The soft world in small. As in the engine, every shape is an edit of one distance
// field; the field is kept on a grid, a change refills only the cells it reaches, and a
// ray asks the grid how far it may go. There are five grids there and one here.
import { COVER, clock, hasGpu, program } from './gl.js';

const MOST = 40, BAND = .6; // edits; metres beyond which nobody needs the exact distance
const LOW = [-4, -1.75, -3.2], WIDE = [8, 4, 6.4];
const KIND = { ball: 0, box: 1, pill: 3, ring: 4, drum: 5 }, OP = { add: 0, melt: 1, cut: 2, stain: 3 };

/// The field, once for the GPU and once for finding where a throw lands

const FILL = `#version 300 es
precision highp float;
uniform vec4 a[${MOST}], b[${MOST}], c[${MOST}], d[${MOST}]; // place and kind + 8 op; size; turn; colour and melt
uniform int count; uniform vec3 low, wide, cells; uniform float layer;
layout(location = 0) out float far; layout(location = 1) out vec4 paint;
// lowOf, highOf, box and the shapes: obsidian/shaders/field.glsl
float lowOf(float x, float y, float k) { float h = max(k - abs(x - y), 0.0) / max(k, 1e-4); return min(x, y) - h * h * k * 0.25; }
float highOf(float x, float y, float k) { return -lowOf(-x, -y, k); }
float box(vec3 p, vec3 h, float r) { vec3 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float shape(int kind, vec3 p, vec4 size) {
  if (kind == 0) return length(p) - size.x;
  if (kind == 1) return box(p, size.xyz, size.w);
  if (kind == 3) return length(vec3(p.x, p.y - clamp(p.y, -size.y, size.y), p.z)) - size.x;
  if (kind == 4) return length(vec2(length(p.xz) - size.x, p.y)) - size.y;
  vec2 q = vec2(length(p.xz) - size.x, abs(p.y) - size.y) + size.z;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - size.z;
}
vec3 turned(vec3 v, vec4 q) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  vec3 p = low + vec3(gl_FragCoord.xy, layer + 0.5) / cells * wide;
  float at = 1e6; vec3 color = vec3(0.0);
  for (int i = 0; i < count; ++i) {
    int code = int(a[i].w), op = code >> 3; float k = max(d[i].w, 1e-4);
    float n = shape(code & 7, turned(p - a[i].xyz, c[i]), b[i]), h = 0.0;
    if (op == 1) { h = clamp(0.5 + 0.5 * (at - n) / k, 0.0, 1.0); at = lowOf(at, n, k); }
    else if (op == 2) at = highOf(at, -n, k);
    else if (op == 3) h = clamp(0.5 - 0.5 * n / k, 0.0, 1.0);
    else { h = n < at ? 1.0 : 0.0; at = min(at, n); }
    color = mix(color, d[i].rgb, h);
  }
  far = clamp(at, -${BAND}, ${BAND}); paint = vec4(sqrt(color), 1.0);
}`;
const { abs, hypot, max, min, sin, cos, tan, sqrt, PI, exp, round, random } = Math;
const lowOf = (x, y, k) => { const h = max(k - abs(x - y), 0) / max(k, 1e-4); return min(x, y) - h * h * k * .25; };
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const add = (u, v, s = 1) => [u[0] + v[0] * s, u[1] + v[1] * s, u[2] + v[2] * s];
const unit = (v) => { const l = hypot(...v); return v.map((x) => x / l); };
const turned = (v, q) => add(v, cross(q, add(cross(q, v), v, q[3])), 2);
const distance = (p, { kind, size: s }) => {
  if (kind === 0) return hypot(...p) - s[0];
  if (kind === 1) { const q = [0, 1, 2].map((i) => abs(p[i]) - s[i] + s[3]); return hypot(...q.map((x) => max(x, 0))) + min(max(...q), 0) - s[3]; }
  if (kind === 3) return hypot(p[0], p[1] - max(-s[1], min(s[1], p[1])), p[2]) - s[0];
  if (kind === 4) return hypot(hypot(p[0], p[2]) - s[0], p[1]) - s[1];
  const q = [hypot(p[0], p[2]) - s[0] + s[2], abs(p[1]) - s[1] + s[2]];
  return hypot(max(q[0], 0), max(q[1], 0)) + min(max(...q), 0) - s[2];
};
const field = (p, edits) => edits.reduce((at, edit) => {
  const n = distance(turned(add(p, edit.at, -1), edit.turn), edit);
  if (edit.op === OP.melt) return lowOf(at, n, max(edit.k, 1e-4));
  return edit.op === OP.cut ? -lowOf(-at, n, max(edit.k, 1e-4)) : at;
}, 1e6);

/// The picture

const LOOK = `#version 300 es
precision highp float; precision highp sampler3D;
uniform sampler3D far, paint; uniform vec3 low, wide, cells, eye, right, up, ahead, sun; uniform vec2 view; uniform float lens, reach; uniform int now, next;
out vec4 color;
float at(vec3 p) { return texture(far, (p - low) / wide).r; }
vec2 inside(vec3 o, vec3 d) { vec3 x = (low + 0.03 - o) / d, y = (low + wide - 0.03 - o) / d, n = min(x, y), f = max(x, y); return vec2(max(max(n.x, max(n.y, n.z)), 0.0), min(f.x, min(f.y, f.z))); }
float noise(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec4 h = vec4(0.0, 157.0, 113.0, 270.0) + dot(i, vec3(1.0, 157.0, 113.0));
  vec4 a = mix(fract(sin(h) * 43758.5453), fract(sin(h + 1.0) * 43758.5453), f.x); vec2 b = mix(a.xz, a.yw, f.y); return mix(b.x, b.y, f.z); }
float shade(vec3 p, vec3 l) { float s = 1.0, t = 0.09, end = inside(p, l).y;
  for (int i = 0; i < 30 && t < end; ++i) { float d = at(p + l * t); s = min(s, 0.5 + 0.5 * d / (0.07 * t + 0.01)); if (s <= 0.0) return 0.0; t += clamp(d * 0.95, 0.04, 0.5); }
  return s * s * (3.0 - 2.0 * s); }
float open(vec3 p, vec3 n) { float lost = 0.0, much = 1.0; for (int i = 1; i < 5; ++i) { float h = 0.045 * float(i * i); lost += max(h - at(p + n * h), 0.0) * much / h; much *= 0.62; } return clamp(1.0 - 0.5 * lost, 0.05, 1.0); }
vec3 heat(float x) { return clamp(vec3(1.5) - abs(4.0 * clamp(x, 0.0, 1.0) - vec3(3.0, 2.0, 1.0)), 0.0, 1.0); }
vec3 sky(vec3 d) { float h = d.y * 0.5 + 0.5; return mix(vec3(0.10, 0.045, 0.06), vec3(0.30, 0.36, 0.52), smoothstep(0.2, 1.0, h)) + vec3(1.0, 0.5, 0.2) * 0.5 * exp(-9.0 * pow(d.y - 0.08, 2.0)) * max(dot(d, normalize(sun * vec3(1.0, 0.0, 1.0))) * 0.5 + 0.5, 0.0); }
void main() {
  vec2 s = (gl_FragCoord.xy * 2.0 - view) / view.y; vec3 way = normalize(ahead * lens + right * s.x + up * s.y);
  vec2 span = inside(eye, way); color = vec4(0.0, 0.0, 0.0, 1.0);
  if (span.x >= span.y) return;
  float t = span.x, thin = 2.0 / (lens * view.y), close = 1e9, best = t; int steps = 0; bool met = false;
  for (; steps < 110 && t < span.y; ++steps) {
    float d = at(eye + way * t);
    if (d < 0.0006 * t) { met = true; break; }
    float px = d / (thin * t); if (px < close) { close = px; best = t; }
    t += max(d * 0.92, 0.002);
  }
  float cover = 1.0;
  if (!met) { if (close >= 1.0) return; t = best; cover = 1.0 - close; } // a near miss covers part of the pixel
  vec3 p = eye + way * t, n = vec3(0.0); float e = wide.x / cells.x * 0.9;
  for (int i = 0; i < 4; ++i) { vec3 k = vec3((i + 3 >> 1 & 1) * 2 - 1, (i >> 1 & 1) * 2 - 1, (i & 1) * 2 - 1); n += k * at(p + k * e); }
  n = normalize(n);
  int look = length(p - vec3(0.0, -0.3, 0.0)) < reach ? now : next; vec3 c;
  if (look == 1) { // a line for every ten centimetres, a bright one for each metre
    float m = distance(p, eye), w = clamp(fwidth(m), 1e-4, 0.02), one = abs(fract(m - 0.5) - 0.5) / w, ten = abs(fract(m * 10.0 - 0.5) - 0.5) / (w * 10.0);
    c = mix(vec3(0.05, 0.05, 0.22), vec3(0.24, 0.05, 0.28), clamp((8.5 - m) / 4.0, 0.0, 1.0)) * (0.5 + 0.5 * n.y + 0.3);
    c = mix(c, vec3(0.42, 0.40, 0.75), 0.6 * (1.0 - smoothstep(0.4, 1.4, ten))); c = mix(c, vec3(1.0), 1.0 - smoothstep(1.0, 2.2, one));
  } else if (look == 2) c = pow(heat(float(steps) / 56.0), vec3(1.5)) * (0.6 + 0.4 * n.y * n.y);
  else {
    vec3 base = texture(paint, (p - low) / wide).rgb; base *= base;
    float grain = noise(p * 26.0) - 0.5, fine = noise(p * 71.0) - 0.5;
    n = normalize(n + 0.07 * vec3(grain, fine, noise(p.zxy * 33.0) - 0.5)); base *= 1.0 + 0.22 * grain + 0.14 * fine;
    float ao = open(p, n), lit = max(dot(n, sun), 0.0); if (lit > 0.0) lit *= shade(p + n * 0.05, sun);
    vec3 h = normalize(sun - way); float gloss = 0.32, f = 0.04 + 0.96 * pow(1.0 - max(dot(-way, n), 0.0), 5.0);
    float nh = max(dot(n, h), 0.0), a2 = pow(gloss, 4.0), spec = a2 / (3.14 * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0)) * 0.05;
    c = base * (vec3(2.1, 1.55, 1.08) * lit + sky(n) * 0.8 * ao) + vec3(2.4, 1.9, 1.4) * spec * lit;
    c += base * base * (1.0 - ao) * 0.4 + sky(reflect(way, n)) * f * 0.5 * ao; // valleys glow with what their walls throw at each other
    c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14);
  }
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  color = vec4(pow(max(c, 0.0) * cover, vec3(1.0 / 2.2)) + dither / 255.0, 1.0);
}`;

/// What is there at first

const straight = [0, 0, 0, 1];
const about = (axis, angle) => [...unit(axis).map((x) => x * sin(angle / 2)), cos(angle / 2)];
const edit = (kind, at, size, color, k, op = OP.melt, turn = straight) => ({ kind, at, size: [...size, 0, 0, 0].slice(0, 4), color, k, op, turn });
const upright = (angle) => { const q = about([1, 0, 0], PI / 2), [x, y, z, w] = q, s = sin(angle / 2), c = cos(angle / 2); return [x * c - z * s, y * c + w * s, z * c + x * s, w * c - y * s]; };
const island = () => [
  edit(KIND.drum, [0, -.78, 0], [2.7, .2, .18], [.46, .17, .045], .1, OP.add),
  edit(KIND.ball, [.2, -1.05, 0], [.62], [.32, .13, .06], .8),
  edit(KIND.ball, [-1.6, -.62, .35], [.72], [.62, .25, .06], .7),
  edit(KIND.ball, [1.35, -.8, -.75], [.95], [.40, .13, .035], .8),
  edit(KIND.ball, [.4, -.62, 1.3], [.55], [.1, .5, .46], .5, OP.stain),
  edit(KIND.ring, [-.75, -.5, .1], [.92, .15], [.9, .2, .28], .26, OP.melt, upright(.5)),
  edit(KIND.ring, [-1.75, -.42, -.6], [.6, .11], [.95, .42, .2], .24, OP.melt, upright(-.3)),
  edit(KIND.box, [1.05, -.2, .55], [.4, .4, .4, .07], [.26, .07, .75], .2, OP.melt, about([.3, 1, .25], .7)),
  edit(KIND.pill, [.75, .18, -1.1], [.13, .85], [.16, .14, .6], .5),
  edit(KIND.ball, [.75, 1.12, -1.1], [.3], [.98, .6, .08], .12),
  edit(KIND.pill, [2, -.1, -.7], [.09, .5], [.06, .42, .5], .4),
  edit(KIND.ball, [2, .5, -.7], [.19], [.98, .32, .1], .1),
  edit(KIND.ball, [-.1, -.6, .75], [.3], [.55, .07, .04], .4, OP.cut),
];
const COLORS = [[.95, .55, .08], [.92, .16, .24], [.1, .55, .5], [.3, .09, .8], [.98, .34, .08], [.2, .45, .95], [.85, .8, .7], [.9, .25, .55]];

export const mount = (root) => {
  if (!hasGpu()) throw new Error('no GPU');
  const canvas = root.querySelector('canvas'), report = root.querySelector('.report'), melt = root.querySelector('[data-melt]');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('no float targets');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: coarse)').matches ? .65 : 1;
  const cells = [160, 80, 128].map((n) => round(n * fine));
  const fill = program(gl, COVER, FILL), look = program(gl, COVER, LOOK);
  gl.bindVertexArray(gl.createVertexArray());

  const volume = (slot, format) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_3D, texture);
    gl.texStorage3D(gl.TEXTURE_3D, 1, format, ...cells);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, name, gl.LINEAR);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, name, gl.CLAMP_TO_EDGE);
    return texture;
  };
  const far = volume(0, gl.R16F), paint = volume(1, gl.RGBA8), target = gl.createFramebuffer();

  /// Filling: only the cells an edit reaches
  let edits = island(), first = edits.length, dirty = null, share = 100;
  const everything = () => { dirty = [LOW, add(LOW, WIDE)]; };
  const touch = ({ at, size, k }) => {
    const r = hypot(size[0], size[1], size[2]) + size[3] + k + BAND, box = [at.map((x) => x - r), at.map((x) => x + r)];
    dirty = dirty ? [dirty[0].map((x, i) => min(x, box[0][i])), dirty[1].map((x, i) => max(x, box[1][i]))] : box;
  };
  const refill = () => {
    const cell = (x, i, up) => max(0, min(cells[i], Math[up ? 'ceil' : 'floor']((x - LOW[i]) / WIDE[i] * cells[i])));
    const from = dirty[0].map((x, i) => cell(x, i)), to = dirty[1].map((x, i) => cell(x, i, true)), size = to.map((x, i) => max(0, x - from[i]));
    dirty = null;
    share = size[0] * size[1] * size[2] / (cells[0] * cells[1] * cells[2]) * 100;
    if (!share) return;
    gl.useProgram(fill.id);
    const pack = (pick) => Float32Array.from(edits.flatMap(pick));
    gl.uniform4fv(fill.at.a, pack(({ at, kind, op }) => [...at, kind + 8 * op]));
    gl.uniform4fv(fill.at.b, pack(({ size: s }) => s));
    gl.uniform4fv(fill.at.c, pack(({ turn }) => turn));
    gl.uniform4fv(fill.at.d, pack(({ color, k }) => [...color, k]));
    gl.uniform1i(fill.at.count, edits.length);
    gl.uniform3fv(fill.at.low, LOW); gl.uniform3fv(fill.at.wide, WIDE); gl.uniform3fv(fill.at.cells, cells);
    // Nothing may be read while it is written.
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, null);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, cells[0], cells[1]);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(from[0], from[1], size[0], size[1]);
    for (let z = from[2]; z < to[2]; z += 1) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, far, 0, z);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, paint, 0, z);
      if (z === from[2]) gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.uniform1f(fill.at.layer, z);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  /// Looking
  const camera = { angle: .35, high: .36, spin: 0, idle: 0 };
  let views = { now: 0, next: 0, reach: 20 }, flying = null, landed = null;
  const frame = () => {
    const tall = canvas.clientWidth / canvas.clientHeight, lens = 2.5, away = max(7.4, 9.6 / min(tall, 1.4));
    const eye = [sin(camera.angle) * cos(camera.high) * away, sin(camera.high) * away - .15, cos(camera.angle) * cos(camera.high) * away];
    const ahead = unit(add([0, -.12, 0], eye, -1)), right = unit(cross(ahead, [0, 1, 0]));
    return { eye, ahead, right, up: cross(right, ahead), lens };
  };
  const wake = clock(canvas, (delta) => {
    const still = calm.matches;
    camera.idle += delta;
    if (!still) { camera.angle += (camera.spin + .11 * min(1, max(0, (camera.idle - 1.5) / 2))) * delta; camera.spin *= exp(-3.5 * delta); }
    views.reach += (still ? 99 : 5 + views.reach * 3) * max(delta, still ? .1 : 0);
    if (flying) {
      flying.time += still ? 9 : delta;
      const t = min(1, flying.time / flying.takes), { shape, from, to } = flying;
      touch(shape);
      shape.at = add(from, add(to, from, -1), t);
      if (t === 1) { landed = { shape, time: 0, size: shape.size, k: shape.k }; flying = null; }
      touch(shape);
    } else if (landed) { // it swells and settles, as something soft does
      landed.time += delta;
      const { shape, time, size, k } = landed, swell = still || time > 1.1 ? 1 : 1 + .22 * exp(-4.5 * time) * sin(time * 17);
      touch(shape);
      shape.size = size.map((x) => x * swell);
      shape.k = still ? k : k * min(1, .15 + time * 2.6);
      touch(shape);
      if (swell === 1) { shape.k = k; landed = null; said(); }
    }
    if (dirty) refill();
    const { eye, ahead, right, up, lens } = frame();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(look.id);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, far); gl.uniform1i(look.at.far, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, paint); gl.uniform1i(look.at.paint, 1);
    for (const [name, value] of Object.entries({ low: LOW, wide: WIDE, cells, eye, ahead, right, up, sun: unit([-.62, .58, .42]) })) gl.uniform3fv(look.at[name], value);
    gl.uniform2f(look.at.view, canvas.width, canvas.height);
    gl.uniform1f(look.at.lens, lens); gl.uniform1f(look.at.reach, views.reach);
    gl.uniform1i(look.at.now, views.now); gl.uniform1i(look.at.next, views.next);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.ready = 'true';
    return !still || flying || landed || views.reach < 12;
  });

  /// Throwing
  const chosen = (name) => root.querySelector(`[name=${name}]:checked`).value;
  const said = () => {
    const extra = edits.length - first;
    report.textContent = `${edits.length} shapes, one surface.${extra ? ` The last one refilled ${share < 1 ? 'less than 1' : round(share)}% of the grid; the rest stayed as it was.` : ' A ray finds it by asking how far it may go.'}`;
    root.dataset.edits = edits.length;
  };
  const make = () => {
    const tool = chosen('soft-tool'), k = Number(melt.value), color = COLORS[(edits.length * 3 + 1) % COLORS.length], r = .24 + random() * .14;
    const turn = about([random() - .5, random() - .5, random() - .5], random() * PI);
    if (tool === 'dig') return edit(KIND.ball, [0, 0, 0], [r * 1.35], color, max(.04, k * .5), OP.cut);
    if (tool === 'stain') return edit(KIND.ball, [0, 0, 0], [r * 1.5], color, max(.08, k), OP.stain);
    if (tool === 'box') return edit(KIND.box, [0, 0, 0], [r, r, r, r * .18], color, k, OP.melt, turn);
    if (tool === 'pill') return edit(KIND.pill, [0, 0, 0], [r * .55, r * 1.2], color, k, OP.melt, turn);
    if (tool === 'ring') return edit(KIND.ring, [0, 0, 0], [r * 1.45, r * .38], color, k, OP.melt, turn);
    return edit(KIND.ball, [0, 0, 0], [r * 1.15], color, k);
  };
  const land = () => { // whatever is in the air or still swelling gets where it was going
    if (flying) { touch(flying.shape); flying.shape.at = flying.to; touch(flying.shape); flying = null; }
    if (landed) { landed.shape.size = landed.size; landed.shape.k = landed.k; touch(landed.shape); landed = null; }
  };
  const cast = (sx, sy) => {
    const { eye, ahead, right, up, lens } = frame(), way = unit(add(add(ahead.map((x) => x * lens), right, sx), up, sy));
    land();
    let t = 2;
    for (let i = 0; i < 160 && t < 20; i += 1) {
      const d = field(add(eye, way, t), edits);
      if (d < .004) {
        if (edits.length === MOST) { edits.splice(first, 1); everything(); }
        const shape = make(), to = add(eye, way, t - (shape.op === OP.melt ? shape.size[0] * .35 : 0)), from = add(add(eye, way, max(2.5, t - 4)), up, -.9);
        shape.at = calm.matches ? to : from;
        shape.k = shape.k || .01;
        edits.push(shape);
        flying = { shape, from, to, time: 0, takes: .3 };
        wake();
        return true;
      }
      t += max(d * .95, .004);
    }
    return false;
  };
  let press = null;
  canvas.addEventListener('pointerdown', (event) => { if (event.button) return; press = { x: event.clientX, y: event.clientY, angle: camera.angle, high: camera.high, moved: false, last: event.clientX, time: event.timeStamp }; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener('pointermove', (event) => {
    if (!press) return;
    const dx = event.clientX - press.x, dy = event.clientY - press.y;
    if (hypot(dx, dy) > 7) press.moved = true;
    if (!press.moved) return;
    camera.spin = -(event.clientX - press.last) * .006 / max(.008, (event.timeStamp - press.time) / 1000) * .5;
    press.last = event.clientX; press.time = event.timeStamp;
    camera.angle = press.angle - dx * .006;
    camera.high = max(-.15, min(1.25, press.high + dy * .005));
    camera.idle = 0;
    wake();
  });
  canvas.addEventListener('pointerup', (event) => {
    if (press && !press.moved) {
      const box = canvas.getBoundingClientRect();
      camera.idle = 0;
      if (!cast(((event.clientX - box.left) * 2 - box.width) / box.height, 1 - (event.clientY - box.top) / box.height * 2)) report.textContent = 'That one flew past, into nothing.';
    }
    press = null;
  });
  canvas.addEventListener('pointercancel', () => { press = null; });
  canvas.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[event.key];
    if (step) { event.preventDefault(); camera.angle += step[0]; camera.high = max(-.15, min(1.25, camera.high + step[1])); camera.idle = 0; wake(); }
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toss(); }
  });
  const toss = () => { for (let i = 0; i < 20; i += 1) if (cast((random() - .5) * 1.1, (random() - .55) * .7)) return; };
  root.querySelector('[data-throw]').addEventListener('click', toss);
  root.querySelector('[data-undo]').addEventListener('click', () => { land(); if (edits.length > first) { touch(edits.pop()); refill(); said(); wake(); } });
  root.querySelector('[data-again]').addEventListener('click', () => { land(); edits = island(); everything(); said(); wake(); });
  root.addEventListener('change', (event) => {
    if (event.target.name !== 'soft-view') return;
    views = { now: Number(event.target.value), next: views.now, reach: 0 };
    wake();
  });
  canvas.addEventListener('webglcontextlost', () => root.classList.add('unlit'));
  everything();
  said();
  wake();
};
