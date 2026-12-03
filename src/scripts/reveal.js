/* Muncul saat digulir, garis kemajuan, dan parallax kedalaman */
import { $, $$, reduceMotion, touchDevice, clamp } from './lib.js';

export function initReveal() {
  const targets = $$('[data-rise]');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.setAttribute('data-shown', ''));
  } else {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.setAttribute('data-shown', '');
          io.unobserve(e.target);
        }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    targets.forEach((el) => io.observe(el));
  }

  if (reduceMotion) return;

  const hero = $('.hero');
  const spine = $('.spine');
  /* di layar sentuh parallax tertinggal satu frame dari gulir sehingga tampak goyang */
  const layers = (touchDevice ? [] : $$('[data-depth]')).map((el) => ({ el, k: Number(el.dataset.depth) || 0, y: 0 }));
  let raf = 0;

  const update = () => {
    raf = 0;
    const vh = window.innerHeight;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    hero?.style.setProperty('--gd-scroll', clamp(window.scrollY / vh).toFixed(3));
    spine?.style.setProperty('--gd-prog', clamp(window.scrollY / max).toFixed(3));
    for (const layer of layers) {
      const rect = layer.el.getBoundingClientRect();
      if (rect.bottom < -vh * 0.2 || rect.top > vh * 1.2) continue;
      const center = rect.top - layer.y + rect.height / 2 - vh / 2;
      const y = clamp(-center * layer.k, -90, 90);
      if (Math.abs(y - layer.y) < 0.25) continue;
      layer.y = y;
      layer.el.style.translate = `0 ${y.toFixed(1)}px`;
    }
  };
  const request = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  request();
}
