/* Kupu-kupu dan bunga — beterbangan dan bisa disapa */
import { $, $$, reduceMotion, clamp } from './lib.js';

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

  /* ucapan diambil acak bergiliran: tidak berulang sebelum semuanya keluar */
  const words = JSON.parse(root.dataset.words || '[]');
  let deck = [];
  let last = '';
  const nextWord = () => {
    if (!deck.length) {
      deck = [...words];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      /* kocokan baru tidak diawali ucapan yang barusan tampil */
      if (deck.length > 1 && deck[deck.length - 1] === last) deck.unshift(deck.pop());
    }
    last = deck.pop() ?? '♥';
    return last;
  };

  const flies = $$('.bfly', root).map((el, i) => {
    const fly = { el, body: $('.bfly-body', el), say: $('.say', el), x: W * (0.2 + 0.3 * i), y: H * (0.3 + 0.18 * i), vx: 0, vy: 0, tx: W * 0.5, ty: H * 0.4, until: 0, mode: 'roam', phase: i * 2.1, sayUntil: 0 };
    fly.body.addEventListener('pointerdown', () => {
      el.classList.remove('is-hop');
      void el.offsetWidth;
      el.classList.add('is-hop');
      const word = nextWord();
      fly.say.textContent = word;
      fly.sayHalf = fly.say.offsetWidth / 2;
      el.setAttribute('data-say', '');
      fly.sayUntil = performance.now() + clamp(1100 + 75 * word.length, 1400, 2800);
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
      /* balon ucapan digeser agar tidak terpotong di tepi layar */
      if (fly.sayUntil) {
        const edge = fly.sayHalf + 6;
        fly.say.style.translate = `${(clamp(fly.x, edge, Math.max(edge, W - edge)) - fly.x).toFixed(1)}px 0`;
      }
    });

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  root.setAttribute('data-ready', '');
}
