// Light for the sound section. Every spark belongs to one resonance of the blow: its
// colour and place come from the pitch, its number from the loudness, its life from the
// decay. Nothing is drawn while nothing moves, so black pixels stay off.

const LIFT = 12; // resonances the synthesiser reports at most
const common = `#version 300 es
precision highp float;
uniform vec2 view, origin; uniform vec4 slice; // left, right, bottom, height
uniform float age, seed, energy, scale; uniform vec3 tint[3];
uniform vec4 modes[${LIFT}]; uniform int count; // height, decay, level, running share
vec3 hue(float m) { m = clamp(m, 0.0, 1.0) * 2.0; return m < 1.0 ? mix(tint[0], tint[1], m) : mix(tint[1], tint[2], m - 1.0); }
`;
const SPARKS = `${common}
uniform float motion[6];
out vec3 light; out vec2 at;
uint state;
float roll() { state = state * 747796405u + 2891336453u; uint w = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u; return float((w >> 22u) ^ w) / 4294967296.0; }
vec2 path(float t, vec2 way, float turn) {
  vec2 p = way * (1.0 - exp(-motion[1] * t)) / motion[1] - vec2(0.0, 0.5 * motion[2] * scale * t * t);
  float curl = motion[3] * scale * (1.0 - exp(-1.6 * t));
  for (float f = 1.0; f < 7.0; f *= 2.1) {
    vec2 q = p / (150.0 * scale) * f + seed + turn * 0.12;
    p += curl / f * vec2(sin(q.y + t * 1.3), cos(q.x * 1.3 - t * 0.9)) * smoothstep(0.0, 220.0 * scale, length(p));
  }
  return p + origin;
}
void main() {
  state = uint(gl_InstanceID) * 1973u + uint(seed * 9973.0) * 9277u; roll();
  float pick = roll(), y = 0.5, decay = 0.02;
  for (int i = 0; i < count; ++i) { y = modes[i].x; decay = modes[i].y; if (pick < modes[i].w) break; }
  float life = clamp(0.45 + decay * 4.0, 0.45, 2.7) * mix(0.35, 1.25, roll());
  float t = age - roll() * 0.035;
  at = vec2(0.0); light = vec3(0.0); gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
  if (t <= 0.0 || t >= life) return;
  float a = roll() * 6.2831853, quick = roll(), turn = roll();
  vec2 way = vec2(cos(a), sin(a));
  way.y += 0.9 * motion[4];
  way *= motion[0] * scale * (0.02 + 1.55 * pow(quick, 1.35)) * mix(0.55, 1.25, energy);
  vec2 p = path(t, way, turn), q = path(max(t - 0.028 * (1.0 - 0.6 * t / life), 0.0), way, turn);
  // The walls of a slice throw sparks back.
  float wide = slice.y - slice.x, cp = floor((p.x - slice.x) / wide), cq = floor((q.x - slice.x) / wide);
  p.x -= cp * wide; q.x -= cq * wide;
  if (mod(cp, 2.0) > 0.5) p.x = slice.x + slice.y - p.x;
  if (mod(cq, 2.0) > 0.5) q.x = slice.x + slice.y - q.x;
  if (cp != cq) q = p;
  p.y = slice.z + abs(p.y - slice.z); q.y = slice.z + abs(q.y - slice.z);
  vec2 along = p - q; float far = length(along), thick = motion[5] * scale * mix(0.7, 1.5, roll() * roll());
  along = far > 0.01 ? along / far : vec2(0.0, 1.0);
  at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec2 corner = (at.x > 0.0 ? p + along * thick : q - along * thick) + vec2(-along.y, along.x) * at.y * thick * 1.6;
  float left = 1.0 - t / life;
  light = hue(y + (roll() - 0.5) * 0.7) * left * left * (0.75 + 0.45 * sin(t * (30.0 + 90.0 * y) + turn * 6.28));
  light *= (1.15 + 3.2 * exp(-t * 14.0)) * min(1.0, 7.0 * scale / (far + 3.0 * scale)) * mix(0.55, 1.2, energy);
  gl_Position = vec4(corner / view * 2.0 - 1.0, 0.0, 1.0);
}`;
const SPARK = `#version 300 es
precision highp float; in vec3 light; in vec2 at; out vec4 color;
void main() { float d = at.y * at.y; color = vec4(light * exp(-3.2 * d) * smoothstep(1.0, 0.72, abs(at.x)), 1.0); }`;

const COVER = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0); }`;
// The blow itself: waves that meet their own echoes, and one bar for every resonance.
const WAVES = `${common}
out vec4 color;
void main() {
  vec2 p = gl_FragCoord.xy; float wide = slice.y - slice.x; vec3 sum = vec3(0.0);
  float front = age * 980.0 * scale, spread = (30.0 + 190.0 * age) * scale;
  for (int k = -2; k <= 2; ++k) {
    float image = (k & 1) == 0 ? origin.x + float(k) * wide : slice.x + slice.y - origin.x + float(k) * wide;
    vec2 d = p - vec2(image, origin.y); float r = length(d);
    float packet = exp(-pow((r - front) / spread, 2.0));
    for (int i = 0; i < min(count, 5); ++i) {
      float size = mix(64.0, 9.0, modes[i].x) * scale;
      float w = 0.5 + 0.5 * cos((r - front) / size * 6.2831853);
      sum += hue(modes[i].x) * packet * pow(w, 7.0) * modes[i].z * 0.8;
    }
    if (k == 0) sum += hue(0.75) * exp(-r / (22.0 * scale)) * 4.0 * exp(-age * 15.0) + vec3(exp(-r * r / (90.0 * scale * scale))) * 9.0 * exp(-age * 20.0);
  }
  sum *= exp(-age * 4.2) * energy;
  float reach = smoothstep(0.0, 30.0 * scale, age * 2600.0 * scale - abs(p.x - origin.x));
  for (int i = 0; i < count; ++i) {
    float d = (p.y - slice.z - (0.10 + 0.84 * modes[i].x) * slice.w) / scale;
    sum += hue(modes[i].x) * (exp(-d * d * 0.9) * 2.6 + exp(-abs(d) * 0.16) * 0.10) * modes[i].z * exp(-age / max(modes[i].y * 1.6, 0.05)) * reach;
  }
  color = vec4(sum, 1.0);
}`;
// A string down the middle of each slice, moved by the samples being heard.
const STRING = `#version 300 es
precision highp float;
in float swing; uniform vec2 view; uniform vec4 slice; uniform float scale, foot, points;
out float side; out float loud;
void main() {
  float u = float(gl_VertexID >> 1) / (points - 1.0); side = float(gl_VertexID & 1) * 2.0 - 1.0;
  float pinned = sin(u * 3.14159265); loud = abs(swing);
  float x = mix(slice.x, slice.y, 0.5) + swing * pinned * (slice.y - slice.x) * 0.45 + side * 1.6 * scale * (1.0 + 3.0 * loud);
  gl_Position = vec4(vec2(x, foot + u * (slice.w - foot)) / view * 2.0 - 1.0, 0.0, 1.0);
}`;
const THREAD = `#version 300 es
precision highp float; in float side; in float loud; uniform vec3 paint; uniform float glow; out vec4 color;
void main() { color = vec4(paint * exp(-3.0 * side * side) * (glow + loud * 3.0), 1.0); }`;
const DOWN = `#version 300 es
precision highp float; uniform sampler2D from; uniform vec2 texel; out vec4 color;
void main() { vec2 at = gl_FragCoord.xy * 2.0 * texel; vec3 c = textureLod(from, at, 0.0).rgb * 4.0;
  for (int i = 0; i < 4; ++i) c += textureLod(from, at + vec2((i & 1) * 2 - 1, (i >> 1) * 2 - 1) * texel, 0.0).rgb;
  color = vec4(c / 8.0, 1.0); }`;
const UP = `#version 300 es
precision highp float; uniform sampler2D from; uniform vec2 texel; out vec4 color;
void main() { vec2 at = gl_FragCoord.xy * 0.5 * texel; vec3 c = vec3(0.0);
  for (int i = 0; i < 4; ++i) { vec2 o = vec2((i & 1) * 2 - 1, (i >> 1) * 2 - 1);
    c += textureLod(from, at + o * 0.5 * texel, 0.0).rgb * 2.0 + textureLod(from, at + vec2(o.x + o.y, o.x - o.y) * 0.5 * texel, 0.0).rgb; }
  color = vec4(c / 12.0 * 0.9, 1.0); }`;
const FILM = `#version 300 es
precision highp float; uniform sampler2D from, halo; uniform vec2 view; out vec4 color;
void main() {
  vec3 c = texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb + textureLod(halo, gl_FragCoord.xy / view, 0.0).rgb * 0.24;
  float peak = max(c.r, max(c.g, c.b)) + 1e-5, m = 1.0 - exp(-1.15 * peak);
  c = mix(c / peak * m, vec3(m), smoothstep(1.6, 14.0, peak) * 0.85);
  c *= max(m - 0.004, 0.0) / m;
  c = pow(c, vec3(1.0 / 2.2));
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  color = vec4(c + step(0.004, c) * n / 255.0, 1.0); // off stays off
}`;

const linear = (color) => color.map((v) => v ** 2.2);
/* Where a pitch sits between 30 Hz and 15 kHz. */
export const height = (hz) => Math.min(1, Math.max(0, Math.log(hz / 30) / Math.log(500)));

export class Bursts {
  constructor(canvas, slices, surfaces, small) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('no float targets');
    if ('drawingBufferColorSpace' in gl && matchMedia('(color-gamut: p3)').matches) gl.drawingBufferColorSpace = 'display-p3';
    Object.assign(this, { gl, canvas, slices, live: [], strings: surfaces.map(() => null), points: 420, most: small ? 5000 : 18000, request: 0 });
    this.colors = surfaces.map((surface) => surface.colors.map(linear));
    this.motions = surfaces.map((surface) => surface.motion);
    this.sparks = this.program(SPARKS, SPARK);
    this.waves = this.program(COVER, WAVES);
    this.string = this.program(STRING, THREAD);
    this.down = this.program(COVER, DOWN);
    this.up = this.program(COVER, UP);
    this.film = this.program(COVER, FILM);
    this.empty = gl.createVertexArray();
    this.swing = new Float32Array(this.points * 2);
    this.swings = gl.createBuffer();
    this.thread = gl.createVertexArray();
    gl.bindVertexArray(this.thread);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.swings);
    gl.bufferData(gl.ARRAY_BUFFER, this.swing.byteLength, gl.DYNAMIC_DRAW);
    const at = gl.getAttribLocation(this.string.id, 'swing');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 1, gl.FLOAT, false, 0, 0);
    this.foot = 190; // room for the names below the strings
    this.ratio = Math.min(devicePixelRatio, 2);
    this.slow = 0;
    canvas.addEventListener('webglcontextlost', () => { this.lost = true; });
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }
  program(vertex, fragment) {
    const { gl } = this, id = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(id, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader));
    }
    gl.linkProgram(id);
    const uniform = {};
    for (let i = 0, n = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) ?? 0; i < n; i += 1) {
      const { name } = gl.getActiveUniform(id, i);
      uniform[name.replace('[0]', '')] = gl.getUniformLocation(id, name);
    }
    return { id, uniform };
  }
  resize() {
    const { gl, canvas } = this, w = Math.round(canvas.clientWidth * this.ratio), h = Math.round(canvas.clientHeight * this.ratio);
    if (!w || !h || (w === this.w && h === this.h)) return;
    canvas.width = this.w = w; canvas.height = this.h = h;
    for (const { texture, frame } of this.chain ?? []) { gl.deleteTexture(texture); gl.deleteFramebuffer(frame); }
    this.chain = Array.from({ length: 7 }, (_, level) => {
      const texture = gl.createTexture(), frame = gl.createFramebuffer(), tw = Math.max(1, w >> level), th = Math.max(1, h >> level);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, tw, th);
      for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      return { texture, frame, w: tw, h: th };
    });
    this.wake(true);
  }
  /* x and y are shares of the slice, from its lower left corner. */
  add({ surface, x, y, energy, modes, samples }) {
    const total = modes.reduce((sum, [, , level]) => sum + level, 0) || 1, peak = Math.max(...modes.map(([, , level]) => level)) || 1;
    let share = 0;
    const packed = new Float32Array(LIFT * 4);
    modes.forEach(([hz, decay, level], i) => packed.set([height(hz), decay, (level / peak) ** .6, share += level / total], i * 4));
    let loudest = 0;
    for (const v of samples) loudest = Math.max(loudest, Math.abs(v));
    const start = performance.now(), longest = Math.max(...modes.map(([, decay]) => decay));
    this.live.push({ surface, x, y, energy, packed, count: modes.length, start, seed: Math.random() * 40, lasts: Math.min(3.6, 1 + longest * 5.2) });
    if (this.live.length > 9) this.live.shift();
    this.strings[surface] = { samples, start, gain: .95 / (loudest || 1) };
    this.wake();
  }
  wake(once) {
    if (this.lost) return;
    this.once ||= once;
    this.request ||= requestAnimationFrame((now) => this.draw(now));
  }
  use(program, values) {
    const { gl } = this;
    gl.useProgram(program.id);
    for (const [name, value] of Object.entries(values)) {
      const at = program.uniform[name];
      if (!at) continue;
      if (name === 'count' || name === 'from' || name === 'halo') gl.uniform1i(at, value);
      else if (name === 'modes') gl.uniform4fv(at, value);
      else if (name === 'tint') gl.uniform3fv(at, value);
      else if (name === 'motion') gl.uniform1fv(at, value);
      else if (typeof value === 'number') gl.uniform1f(at, value);
      else gl[`uniform${value.length}fv`](at, value);
    }
  }
  draw() {
    this.request = 0;
    const { gl, w, h, canvas } = this, now = performance.now();
    if (!w) return;
    this.live = this.live.filter(({ start, lasts }) => now - start < lasts * 1000);
    const box = canvas.getBoundingClientRect(), k = w / box.width, scale = h / 860, view = [w, h], foot = this.foot * k;
    const rects = this.slices.map((slice) => { const r = slice.getBoundingClientRect(); return [(r.left - box.left) * k, (r.right - box.left) * k, 0, h]; });
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.chain[0].frame);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    gl.bindVertexArray(this.thread);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.swings);
    let moving = false;
    this.strings.forEach((string, i) => {
      const from = string ? Math.floor((now - string.start) * 48) : 0;
      const alive = string && from < string.samples.length;
      if (alive) moving = true; else this.strings[i] = null;
      for (let p = 0; p < this.points; p += 1) this.swing[p * 2] = this.swing[p * 2 + 1] = alive ? (string.samples[from + p * 2] ?? 0) * string.gain : 0;
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.swing);
      this.use(this.string, { view, slice: rects[i], scale, foot, points: this.points, paint: this.colors[i][1], glow: alive ? .55 : this.hover === i ? .5 : .16 });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.points * 2);
    });

    gl.bindVertexArray(this.empty);
    gl.enable(gl.SCISSOR_TEST);
    for (const burst of this.live) {
      const slice = rects[burst.surface], age = (now - burst.start) / 1000;
      gl.scissor(Math.round(slice[0]), 0, Math.max(1, Math.round(slice[1]) - Math.round(slice[0])), h);
      const values = {
        view, slice, scale, age, origin: [slice[0] + burst.x * (slice[1] - slice[0]), burst.y * h], seed: burst.seed, energy: burst.energy,
        tint: this.colors[burst.surface].flat(), modes: burst.packed, count: burst.count, motion: this.motions[burst.surface],
      };
      if (age < 2.2) { this.use(this.waves, values); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      this.use(this.sparks, values);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(this.most * (.35 + .65 * burst.energy)));
    }
    gl.disable(gl.SCISSOR_TEST);

    const pass = (program, from, to, blend) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
      gl.viewport(0, 0, to.w, to.h);
      gl[blend ? 'enable' : 'disable'](gl.BLEND);
      gl.bindTexture(gl.TEXTURE_2D, from.texture);
      this.use(program, { from: 0, texel: [1 / from.w, 1 / from.h] });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    gl.activeTexture(gl.TEXTURE0);
    for (let i = 1; i < 7; i += 1) pass(this.down, this.chain[i - 1], this.chain[i], false);
    for (let i = 6; i > 1; i -= 1) pass(this.up, this.chain[i], this.chain[i - 1], true);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.chain[1].texture);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.chain[0].texture);
    this.use(this.film, { from: 0, halo: 1, view });
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const settling = now < (this.until ?? 0);
    if (this.live.length || moving || settling) {
      // Give up resolution, not smoothness, on slow machines.
      const step = this.last ? now - this.last : 0;
      this.slow = step > 26 && step < 200 ? this.slow + 1 : Math.max(0, this.slow - .5);
      if (this.slow > 14 && this.ratio > .8) { this.ratio *= .75; this.most *= .7; this.slow = 0; this.resize(); }
      this.last = now;
      this.wake();
    } else this.last = 0;
  }
  /* Keep drawing while the slices change width. */
  settle(ms = 650) { this.until = performance.now() + ms; this.wake(); }
}
