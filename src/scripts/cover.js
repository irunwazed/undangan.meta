/* Sampul: animasi masuk, parallax, debu, dan membuka amplop */
import { $, $$, reduceMotion, clamp } from './lib.js';
import { soundEnabled, setSoundEnabled, playGong, playMusic } from './audio.js';

const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
const EASE_IN_OUT = 'cubic-bezier(0.7, 0, 0.2, 1)';

function play(el, frames, seconds, delay = 0, easing = EASE_OUT, fill = 'backwards') {
  return el.animate(frames, { duration: seconds * 1000, delay: delay * 1000, easing, fill });
}

function intro(cover) {
  const list = [];
  const add = (sel, frames, dur, at, easing, step = 0) =>
    $$(sel, cover).forEach((el, i) => list.push(play(el, frames, dur, at + i * step, easing)));
  const fade = [{ opacity: 0 }, { opacity: 1 }];
  const rise = [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }];

  add('.lamp', fade, 1.4, 0, 'ease-out');
  add('.layer-far', fade, 1.6, 0.2);
  add('.layer-mid', fade, 1.6, 0.5);
  add(
    '.big-flower',
    [
      { opacity: 0, transform: 'translateY(38%) scale(.86)', filter: 'blur(16px)' },
      { opacity: 0.62, transform: 'translateY(0) scale(1)', filter: 'blur(0px)', offset: 0.58 },
      { opacity: 0.24, transform: 'translateY(0) scale(1.18)', filter: 'blur(1px)' },
    ],
    2.65, 1, 'ease-in-out'
  );
  add('.layer-near', [{ opacity: 0, translate: '0 -24px' }, { opacity: 1, translate: '0 0' }], 1.2, 2.4);
  add(
    '.envelope',
    [
      { opacity: 0, transform: 'translateY(36px) scale(.78) rotateX(22deg)' },
      { opacity: 1, transform: 'translateY(0) scale(1) rotateX(0deg)' },
    ],
    1.2, 2.2
  );
  add('.cover-text > *', rise, 0.8, 2.35, EASE_OUT, 0.12);
  add('.cover-guest > *', rise, 0.8, 2.8, EASE_OUT, 0.1);
  cover.dataset.draw = '';
  cover.dataset.phase = 'idle';
  return list;
}

function dust(cover) {
  const canvas = $('#cover-dust');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return () => {};
  const style = getComputedStyle(document.documentElement);
  const colors = [style.getPropertyValue('--old-rose').trim(), style.getPropertyValue('--burgundy').trim()];
  let w = 0;
  let h = 0;
  const resize = () => {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  resize();
  const spawn = (anywhere) => ({
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : h + 8,
    vx: (Math.random() - 0.5) * 6,
    vy: -(6 + 14 * Math.random()),
    r: 0.6 + 1.8 * Math.random(),
    a: 0.35 + 0.45 * Math.random(),
    t: 10 * Math.random(),
  });
  const dots = Array.from({ length: w < 480 ? 28 : 40 }, () => spawn(true));
  let raf = 0;
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (const d of dots) {
      d.t += dt;
      d.x += (d.vx + 6 * Math.sin(d.t * 0.6)) * dt;
      d.y += d.vy * dt;
      if (d.y < -10) Object.assign(d, spawn(false));
      ctx.globalAlpha = d.a * (0.55 + 0.45 * Math.sin(d.t * 1.6));
      ctx.fillStyle = colors[d.r > 1.7 ? 1 : 0];
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  window.addEventListener('resize', resize);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
  };
}

function parallax(cover) {
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const loop = () => {
    x += (tx - x) * 0.06;
    y += (ty - y) * 0.06;
    cover.style.setProperty('--px', x.toFixed(3));
    cover.style.setProperty('--py', y.toFixed(3));
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(loop) : 0;
  };
  const aim = (nx, ny) => {
    tx = clamp(nx, -1, 1);
    ty = clamp(ny, -1, 1);
    if (!raf) raf = requestAnimationFrame(loop);
  };
  const onPointer = (e) => aim((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  const onTilt = (e) => {
    if (e.gamma != null && e.beta != null) aim(e.gamma / 25, (e.beta - 45) / 25);
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('deviceorientation', onTilt, { passive: true });
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('deviceorientation', onTilt);
  };
}

export function initCover(onOpen) {
  const inv = $('#inv');
  const cover = $('#cover');
  const main = $('#main-content');
  const openBtn = $('#cover-open');

  const finish = () => {
    if (cover) cover.hidden = true;
    inv.dataset.stage = 'open';
    document.body.classList.remove('is-locked');
    main?.removeAttribute('inert');
    $('#hero-title')?.focus({ preventScroll: true });
    onOpen();
  };

  if (!cover || !openBtn) {
    finish();
    return;
  }

  main?.setAttribute('inert', '');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  const soundBtn = $('#cover-sound');
  const syncSound = () => {
    const on = soundEnabled();
    soundBtn?.setAttribute('aria-pressed', String(on));
    soundBtn?.setAttribute('aria-label', on ? 'Matikan suara dan lagu' : 'Nyalakan suara dan lagu');
  };
  syncSound();
  soundBtn?.addEventListener('click', () => {
    setSoundEnabled(!soundEnabled());
    syncSound();
  });

  let introList = [];
  let stopDust = () => {};
  let stopParallax = () => {};
  if (reduceMotion || !cover.animate) {
    cover.dataset.phase = 'idle';
    cover.dataset.draw = '';
  } else {
    introList = intro(cover);
    stopDust = dust(cover);
    stopParallax = parallax(cover);
  }
  const skipIntro = () => introList.forEach((a) => a.finish());
  cover.addEventListener('pointerdown', skipIntro, { once: true });

  /* amplop bersegel "buka dong!" sama dengan menekan tombol buka */
  $('.envelope', cover)?.addEventListener('click', () => openBtn.click());

  openBtn.addEventListener('click', () => {
    openBtn.disabled = true;
    skipIntro();
    if (soundEnabled()) {
      playGong();
      if ($('#bg-music')?.dataset.autoplay !== 'false') playMusic();
    }
    const done = () => {
      stopDust();
      stopParallax();
      finish();
    };
    if (reduceMotion || !cover.animate) {
      done();
      return;
    }
    stopParallax();
    cover.dataset.opening = '';
    const q = (sel) => $(sel, cover);
    play(q('.lamp'), [{ scale: 1 }, { scale: 1.35 }], 0.6, 0, 'ease-out', 'forwards');
    play(q('.env-seal'), [{ scale: 1, rotate: '0deg', opacity: 1 }, { scale: 1.18, rotate: '-8deg', opacity: 1 }, { scale: 0.2, rotate: '24deg', opacity: 0 }], 0.42, 0, 'ease-in', 'forwards');
    play(q('.seal-ring'), [{ scale: 0.6, opacity: 0.9 }, { scale: 3.2, opacity: 0 }], 0.9, 0.18, EASE_OUT, 'forwards');
    $$('.cover-text, .cover-guest, .cover-sound', cover).forEach((el) =>
      play(el, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 10px' }], 0.35, 0.1, 'ease-in', 'forwards')
    );
    play(q('.env-sheen'), [{ transform: 'translateX(-130%)' }, { transform: 'translateX(130%)' }], 0.9, 1.45, EASE_IN_OUT, 'forwards');
    play(
      q('.big-flower'),
      [
        { opacity: 0.24, transform: 'translateX(0) scale(1.18) rotate(0deg)', filter: 'blur(1px)' },
        { opacity: 0.75, transform: 'translateX(-70%) scale(2.6) rotate(-16deg)', filter: 'blur(6px)' },
      ],
      0.95, 2.2, EASE_IN_OUT, 'forwards'
    );
    const out = play(cover, [{ opacity: 1 }, { opacity: 0 }], 0.55, 2.55, 'ease-in', 'forwards');
    out.finished.then(done, done);
  });
}
