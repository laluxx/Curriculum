// What the drawn pieces share: finding a GPU, building programs, and a clock that
// only runs while its canvas is on screen.
let found;
export const hasGpu = () => {
  if (location.search.includes('stage=always')) return true;
  if (found !== undefined) return found;
  const probe = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!probe) return (found = false);
  const info = probe.getExtension('WEBGL_debug_renderer_info');
  const name = String(probe.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : probe.RENDERER));
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  return (found = !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name));
};

export const COVER = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0); }`;

export const program = (gl, vertex, fragment) => {
  const id = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(id, shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader));
  }
  gl.linkProgram(id);
  const at = {};
  for (let i = 0, n = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) ?? 0; i < n; i += 1) {
    const { name } = gl.getActiveUniform(id, i);
    at[name.replace('[0]', '')] = gl.getUniformLocation(id, name);
  }
  return { id, at };
};

export const near = (root, start, margin = '60% 0px') => new IntersectionObserver(([{ isIntersecting }], watcher) => {
  if (isIntersecting) { watcher.disconnect(); start(); }
}, { rootMargin: margin }).observe(root);

// Calls draw(seconds since the last frame, resized) for as long as it returns true.
// It gives up resolution, not smoothness, on slow machines.
export const clock = (canvas, draw, most = 1.5) => {
  let ratio = Math.min(devicePixelRatio, most), request = 0, last = 0, slow = 0, seen = false, sized = true;
  const frame = (now) => {
    request = 0;
    if (!seen || document.hidden) { last = 0; return; }
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio)), height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; sized = true; }
    const step = last ? now - last : 0;
    const more = draw(Math.min(step / 1000, .05), sized);
    sized = false;
    if (!more) { last = 0; return; }
    slow = step > 26 && step < 250 ? slow + 1 : Math.max(0, slow - .5);
    if (slow > 16 && ratio > .55) { ratio *= .78; slow = 0; }
    last = now;
    wake();
  };
  const wake = () => { if (seen) request ||= requestAnimationFrame(frame); };
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }).observe(canvas);
  new ResizeObserver(wake).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  return wake;
};
