/* Semut, lebah, dan semangka — berkeliaran dan bisa disapa */
import { $, $$, reduceMotion, clamp } from './lib.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const between = (a, b) => a + Math.random() * (b - a);

export function initCritters() {
  const root = $('#critters');
  if (!root || reduceMotion) return;
  const antEl = $('.ant', root);
  const antBody = $('.ant-body', root);
  const beeEl = $('.bee', root);
  const beeBody = $('.bee-body', root);
  const melon = $('.melon', root);
  const bites = $$('.melon-bite', root);

  let W = window.innerWidth;
  let H = window.innerHeight;
  window.addEventListener('resize', () => {
    W = window.innerWidth;
    H = window.innerHeight;
  });

  const ant = { x: W * 0.6, y: H * 0.8, h: Math.PI, v: 0, mode: 'wander', until: 0, tx: 0, ty: 0 };
  const bee = { x: W * 0.3, y: H * 0.35, vx: 0, vy: 0, tx: W * 0.6, ty: H * 0.4, until: 0, mode: 'roam', phase: 0, dir: 1 };
  const sayUntil = new Map();
  let eaten = 0;
  let nextBite = 0;

  const say = (el, text, ms = 1400) => {
    $('.say', el).textContent = text;
    el.setAttribute('data-say', '');
    sayUntil.set(el, performance.now() + ms);
  };
  const hop = (el) => {
    el.classList.remove('is-hop');
    void el.offsetWidth;
    el.classList.add('is-hop');
  };
  const setAnt = (mode, ms) => {
    ant.mode = mode;
    ant.until = performance.now() + ms;
  };
  const steer = (tx, ty, rate, dt) => {
    const want = Math.atan2(ty - ant.y, tx - ant.x);
    const diff = Math.atan2(Math.sin(want - ant.h), Math.cos(want - ant.h));
    ant.h += clamp(diff, -rate * dt, rate * dt);
  };

  antBody.addEventListener('pointerdown', (e) => {
    hop(antEl);
    say(antEl, pick(['hai!', 'hehe', 'geli!', '♥', 'halo!']));
    ant.tx = e.clientX;
    ant.ty = e.clientY;
    setAnt('flee', 900);
  });
  beeBody.addEventListener('pointerdown', () => {
    hop(beeEl);
    say(beeEl, pick(['bzz!', 'bzzz ♥', 'selamat ya!']));
    bee.mode = 'loop';
    bee.until = performance.now() + 900;
    bee.tx = bee.x;
    bee.ty = bee.y;
  });
  melon.addEventListener('pointerdown', () => {
    melon.classList.remove('is-wobble');
    void melon.offsetWidth;
    melon.classList.add('is-wobble');
    setAnt('eat', 9000);
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      if (ant.mode !== 'flee' && Math.hypot(ant.x - e.clientX, ant.y - e.clientY) < 56) {
        ant.tx = e.clientX;
        ant.ty = e.clientY;
        setAnt('flee', 700);
      }
    },
    { passive: true }
  );

  let prev = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    sayUntil.forEach((until, el) => {
      if (now < until) return;
      el.removeAttribute('data-say');
      sayUntil.delete(el);
    });

    const melonRect = melon.getBoundingClientRect();
    const food = { x: melonRect.right + 10, y: melonRect.top + 12 };
    const top = H * 0.55;
    const bottom = H - 90;

    /* ---- semut ---- */
    if (now > ant.until) {
      if (ant.mode === 'wander') setAnt(Math.random() < 0.3 ? 'eat' : 'rest', between(1600, 7000));
      else setAnt('wander', between(3000, 7000));
    }
    let speed = 0;
    if (ant.mode === 'wander') {
      ant.h += between(-1, 1) * dt * 4;
      if (ant.x < 26 || ant.x > W - 26 || ant.y < top || ant.y > bottom) steer(W / 2, (top + bottom) / 2, 3, dt);
      speed = 28;
    } else if (ant.mode === 'flee') {
      steer(2 * ant.x - ant.tx, 2 * ant.y - ant.ty, 8, dt);
      speed = 125;
    } else if (ant.mode === 'eat') {
      const dist = Math.hypot(food.x - ant.x, food.y - ant.y);
      if (dist > 12) {
        steer(food.x, food.y, 6, dt);
        speed = 55;
      } else {
        steer(food.x - 30, food.y, 8, dt);
        if (now > nextBite) {
          nextBite = now + 2400;
          if (eaten < bites.length) {
            bites[eaten++].setAttribute('r', '6.5');
            say(antEl, pick(['nyam', 'segar!', 'manis ♥']), 1100);
          } else {
            eaten = 0;
            bites.forEach((b) => b.setAttribute('r', '0'));
          }
        }
      }
    }
    ant.v += (speed - ant.v) * Math.min(1, 6 * dt);
    ant.x = clamp(ant.x + Math.cos(ant.h) * ant.v * dt, 12, W - 12);
    ant.y = clamp(ant.y + Math.sin(ant.h) * ant.v * dt, 12, H - 14);
    antEl.style.transform = `translate3d(${ant.x.toFixed(1)}px, ${ant.y.toFixed(1)}px, 0)`;
    antBody.style.rotate = `${ant.h.toFixed(3)}rad`;
    antEl.toggleAttribute('data-gait', ant.v > 4);

    /* ---- lebah ---- */
    if (now > bee.until) {
      bee.mode = Math.random() < 0.25 ? 'visit' : 'roam';
      bee.until = now + between(2500, 5000);
      bee.tx = between(40, W - 40);
      bee.ty = between(H * 0.18, H * 0.68);
    }
    bee.phase += dt;
    let gx = bee.tx;
    let gy = bee.ty;
    if (bee.mode === 'visit') {
      gx = melonRect.left + 32 + 34 * Math.cos(2.2 * bee.phase);
      gy = melonRect.top - 26 + 12 * Math.sin(2.2 * bee.phase);
    } else if (bee.mode === 'loop') {
      gx += 40 * Math.cos(9 * bee.phase);
      gy += 40 * Math.sin(9 * bee.phase);
    }
    bee.vx += ((gx - bee.x) * 2.4 - 1.6 * bee.vx) * dt;
    bee.vy += ((gy - bee.y) * 2.4 - 1.6 * bee.vy) * dt;
    bee.x = clamp(bee.x + bee.vx * dt, 16, W - 16);
    bee.y = clamp(bee.y + bee.vy * dt, 16, H - 16);
    if (Math.abs(bee.vx) > 12) bee.dir = bee.vx > 0 ? 1 : -1;
    beeEl.style.transform = `translate3d(${bee.x.toFixed(1)}px, ${(bee.y + 2.5 * Math.sin(now / 160)).toFixed(1)}px, 0)`;
    beeBody.style.scale = `${bee.dir} 1`;

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  root.setAttribute('data-ready', '');
}
