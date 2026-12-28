// The walk through the museum. How far the page is scrolled says how far one has gone;
// a little inertia turns the steps of a mouse wheel into a walk.
const { min, max, abs, exp } = Math;
const ease = (x) => { const t = min(1, max(0, x)); return t * t * (3 - 2 * t); };

export const mount = (root) => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rooms = [...root.querySelectorAll('figure')].map((room) => ({ room, image: room.querySelector('img'), words: room.querySelector('figcaption') }));
  const dots = [...root.querySelectorAll('.count i')];
  const last = rooms.length - 1;
  let at = null, before = 0, request = 0;

  const goal = () => {
    const box = root.getBoundingClientRect();
    return min(1, max(0, -box.top / (box.height - innerHeight))) * last;
  };
  const place = () => {
    rooms.forEach(({ room, image, words }, i) => {
      const t = at - i; // -1: one room away; 0: here; 1: gone on to the next
      const seen = t > -1 && t < 1;
      room.style.visibility = seen ? 'visible' : 'hidden';
      if (!seen) return;
      // The first third of the way one stands still and looks; then the door comes closer.
      const open = i ? ease((t + .72) / .72) : 1, through = i < last ? ease((t - .28) / .72) : 0;
      const side = (1 - open) * 43, lintel = (1 - open) * 34, sill = (1 - open) * 26;
      room.style.clipPath = open < 1 ? `inset(${lintel}% ${side}% ${sill}%)` : 'none';
      image.style.transform = `scale(${(1.22 - .22 * open) * (1 + .5 * through * through)})`;
      room.style.opacity = i ? min(1, open * 2.4) : 1;
      const said = min(ease((t + .3) / .22), 1 - ease((t - .2) / .2));
      words.style.opacity = i || t > 0 ? said : 1;
      words.style.transform = `translateY(${(1 - said) * (t < 0 ? 1.6 : -1.2)}rem)`;
    });
    dots.forEach((dot, i) => dot.style.setProperty('--full', min(1, max(0, 1 + (at - i) * 1.4)).toFixed(3)));
  };
  const step = (now) => {
    request = 0;
    const to = goal(), wait = before ? min(.05, (now - before) / 1000) : 1 / 60;
    at = at === null || abs(to - at) > 1.6 ? to : to + (at - to) * exp(-wait * 9);
    if (abs(to - at) < .0008) at = to;
    if (abs(at - Math.round(at)) < .002 && at === to) at = Math.round(at); // pixels do not divide evenly into rooms
    place();
    before = abs(to - at) > .002 ? now : 0;
    if (abs(to - at) > .002) wake();
  };
  const wake = () => { if (root.classList.contains('going')) request ||= requestAnimationFrame(step); };
  const choose = () => {
    const go = !calm.matches;
    root.classList.toggle('going', go);
    if (!go) for (const { room, image, words } of rooms) for (const node of [room, image, words]) node.removeAttribute('style');
    // The next frame should be there before its door opens.
    if (go) new IntersectionObserver(([entry], watcher) => { if (entry.isIntersecting) { watcher.disconnect(); for (const { image } of rooms) image.loading = 'eager'; } }, { rootMargin: '150% 0px' }).observe(root);
    wake();
  };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
  calm.addEventListener('change', choose);
  choose();
};
