/* Kupu-kupu dan bunga — beterbangan dan bisa disapa */
import { $, $$, reduceMotion, clamp } from './lib.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const between = (a, b) => a + Math.random() * (b - a);

export function initCritters() {
  const root = $('#critters');
  if (!root || reduceMotion) return;
  const bloom = $('.bloom', root);

  let W = window.innerWidth;
  let H = window.innerHeight;
  window.addEventListener('resize', () => {
    W = window.innerWidth;
    H = window.innerHeight;
  });

  const flies = $$('.bfly', root).map((el, i) => {
    const fly = { el, body: $('.bfly-body', el), say: $('.say', el), x: W * (0.2 + 0.3 * i), y: H * (0.3 + 0.18 * i), vx: 0, vy: 0, tx: W * 0.5, ty: H * 0.4, until: 0, mode: 'roam', phase: i * 2.1, sayUntil: 0 };
    fly.body.addEventListener('pointerdown', () => {
      el.classList.remove('is-hop');
      void el.offsetWidth;
      el.classList.add('is-hop');
      fly.say.textContent = pick(['hai!', 'halo!', 'selamat ya!', '♥']);
      el.setAttribute('data-say', '');
      fly.sayUntil = performance.now() + 1400;
      fly.mode = 'loop';
      fly.until = performance.now() + 900;
      fly.tx = fly.x;
      fly.ty = fly.y;
    });
    return fly;
  });

  /* bunga disentuh: semua kupu-kupu datang */
  bloom.addEventListener('pointerdown', () => {
    bloom.classList.remove('is-wobble');
    void bloom.offsetWidth;
    bloom.classList.add('is-wobble');
    flies.forEach((fly) => {
      fly.mode = 'visit';
      fly.until = performance.now() + 6000;
    });
  });

  let prev = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const flower = bloom.getBoundingClientRect();

    flies.forEach((fly, i) => {
      if (fly.sayUntil && now > fly.sayUntil) {
        fly.el.removeAttribute('data-say');
        fly.sayUntil = 0;
      }
      if (now > fly.until) {
        fly.mode = Math.random() < 0.18 ? 'visit' : 'roam';
        fly.until = now + between(2500, 5500);
        fly.tx = between(40, W - 40);
        fly.ty = between(H * 0.14, H * 0.82);
      }
      fly.phase += dt;
      let gx = fly.tx;
      let gy = fly.ty;
      if (fly.mode === 'visit') {
        gx = flower.left + flower.width / 2 + (26 + 8 * i) * Math.cos(1.8 * fly.phase);
        gy = flower.top - 6 - 12 * i + 12 * Math.sin(1.8 * fly.phase);
      } else if (fly.mode === 'loop') {
        gx += 40 * Math.cos(9 * fly.phase);
        gy += 40 * Math.sin(9 * fly.phase);
      }
      fly.vx += ((gx - fly.x) * 2.2 - 1.6 * fly.vx) * dt;
      fly.vy += ((gy - fly.y) * 2.2 - 1.6 * fly.vy) * dt;
      fly.x = clamp(fly.x + fly.vx * dt, 18, W - 18);
      fly.y = clamp(fly.y + fly.vy * dt, 18, H - 18);
      const bob = 5 * Math.sin(fly.phase * 7);
      fly.el.style.transform = `translate3d(${fly.x.toFixed(1)}px, ${(fly.y + bob).toFixed(1)}px, 0)`;
      fly.body.style.rotate = `${clamp(fly.vx * 0.18, -32, 32).toFixed(1)}deg`;
    });

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  root.setAttribute('data-ready', '');
}
