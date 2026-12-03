/* Tur otomatis: undangan bergulir sendiri, berhenti saat disentuh, lalu lanjut */
import { $, reduceMotion, touchDevice, clamp, smooth } from './lib.js';
import { filmScrollY, PLAY_EVENT } from './film.js';
import { storyClock, seekMusic } from './audio.js';

/* cerita mulai di detik ini; panjangnya mengikuti bagian ref lagu */
const STORY_AT = 59;
/* lama percepatan saat tur mulai atau dilanjutkan */
const EASE_MS = 1200;

/* [detik, section, posisi 0..1 di dalam section] — atau film pada waktu t */
const timeline = ({ lead, len, step }) => [
  { at: 0, sec: '.hero', f: 0 },
  { at: 7, sec: '.hero', f: 0 },
  { at: 10, sec: '.opening', f: 0 },
  { at: 21, sec: '.opening', f: 1 },
  { at: 24, sec: '.paraga', f: 0 },
  { at: 36, sec: '.paraga', f: 1 },
  { at: 39, sec: '.pagelaran', f: 0 },
  { at: 54, sec: '.pagelaran', f: 1 },
  { at: STORY_AT, film: 0 },
  ...[1, 2, 3, 4, 5].map((k) => ({ at: STORY_AT + lead + (k + 0.5) * step, film: k })),
  { at: STORY_AT + lead + len, film: 5 },
];

export function initTour() {
  if (reduceMotion) return;
  const toggle = $('#tour-toggle');
  const left = $('#tour-left');
  const hint = $('#tour-hint');
  const nudge = $('#tour-nudge');
  const countEl = $('#tour-count');
  const ring = nudge && $('.tournote-ring', nudge);
  if (!toggle) return;
  const clock = storyClock();
  const TIMELINE = timeline(clock);
  const TOTAL = TIMELINE[TIMELINE.length - 1].at;

  let state = 'paused'; // running | paused | done
  let elapsed = 0;
  let y = 0;
  let raf = 0;
  let prev = 0;
  let startedAt = 0;
  let idleTimer = 0;
  let countTimer = 0;
  let cancels = 0;
  let autoResume = true;

  const main = $('#main-content');
  const filmTrack = $('#kisah .film-track');
  const filmStage = $('#kisah .film-stage');
  let shift = 0; // geseran pecahan piksel yang sedang dipasang di main

  const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

  const measure = (spot) => {
    const maxY = maxScroll();
    if ('film' in spot) {
      const top = filmScrollY(spot.film);
      return clamp(top === null ? window.scrollY : top - shift, 0, maxY);
    }
    const el = $(spot.sec);
    if (!el) return window.scrollY;
    const rect = el.getBoundingClientRect();
    return clamp(rect.top - shift + window.scrollY + spot.f * Math.max(0, rect.height - window.innerHeight), 0, maxY);
  };

  /* posisi titik timeline disimpan; diukur ulang hanya bila isi atau lebar layar berubah,
     jadi address bar HP yang muncul/hilang tidak menggeser target di tengah jalan */
  let spots = null;
  const spotY = (i) => (spots ??= TIMELINE.map(measure))[i];
  const forget = () => (spots = null);
  if (main && 'ResizeObserver' in window) new ResizeObserver(forget).observe(main);
  let width = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    forget();
  });

  /* HP membulatkan posisi gulir ke piksel utuh; sisanya digeser lewat transform agar langkahnya rata.
     Saat panggung film menempel sisanya nol, supaya panggung tidak ikut bergetar. */
  const smoothPixels = () => {
    if (!touchDevice || !main) return;
    const rect = filmTrack?.getBoundingClientRect();
    const pinned = rect && rect.top <= 0 && rect.bottom >= filmStage.offsetHeight;
    const rest = y - window.scrollY;
    shift = pinned || Math.abs(rest) >= 2 ? 0 : -rest;
    main.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0)`;
  };
  const releasePixels = () => {
    shift = 0;
    if (main) main.style.transform = '';
  };

  /* kecepatan rata-rata antara titik i dan i+1 (px per detik) */
  const secant = (i) => (spotY(i + 1) - spotY(i)) / (TIMELINE[i + 1].at - TIMELINE[i].at);

  /* kecepatan di titik i; nol di ujung dan di sekitar jeda supaya tidak melewati target */
  const slope = (i) => {
    if (i <= 0 || i >= TIMELINE.length - 1) return 0;
    const d0 = secant(i - 1);
    const d1 = secant(i);
    if (d0 * d1 <= 0) return 0;
    const h0 = TIMELINE[i].at - TIMELINE[i - 1].at;
    const h1 = TIMELINE[i + 1].at - TIMELINE[i].at;
    const w0 = 2 * h1 + h0;
    const w1 = h1 + 2 * h0;
    return (w0 + w1) / (w0 / d0 + w1 / d1);
  };

  /* kurva kubik monoton: kecepatan menyambung mulus antar titik timeline */
  const targetAt = (time) => {
    for (let i = 1; i < TIMELINE.length; i++) {
      const b = TIMELINE[i];
      if (time > b.at) continue;
      const a = TIMELINE[i - 1];
      const h = b.at - a.at;
      const k = clamp((time - a.at) / h);
      const k2 = k * k;
      const k3 = k2 * k;
      return (
        spotY(i - 1) * (2 * k3 - 3 * k2 + 1) +
        slope(i - 1) * h * (k3 - 2 * k2 + k) +
        spotY(i) * (3 * k2 - 2 * k3) +
        slope(i) * h * (k3 - k2)
      );
    }
    return spotY(TIMELINE.length - 1);
  };

  /* lanjutkan tur dari posisi gulir sekarang */
  const timeFromScroll = () => {
    let best = 0;
    let gap = Infinity;
    for (let t = 0; t <= TOTAL; t += 0.5) {
      const d = Math.abs(targetAt(t) - window.scrollY);
      if (d < gap) {
        gap = d;
        best = t;
      }
    }
    return best;
  };

  /* dipanggil tiap frame, jadi DOM hanya ditulis bila tampilannya berubah */
  let painted = '';
  const paint = () => {
    const s = Math.max(0, Math.ceil(TOTAL - elapsed));
    if (painted === `${state}|${s}`) return;
    painted = `${state}|${s}`;
    toggle.setAttribute('aria-pressed', String(state === 'running'));
    toggle.setAttribute('aria-label', state === 'running' ? 'Jeda tur otomatis' : 'Jalankan tur otomatis');
    left.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    toggle.hidden = state === 'done';
  };

  const clearNudge = () => {
    window.clearTimeout(idleTimer);
    window.clearInterval(countTimer);
    countTimer = 0;
    if (nudge) nudge.hidden = true;
  };

  /* samakan posisi lagu dengan adegan yang sedang ditayangkan tur */
  const syncSong = () => seekMusic(clock.start - clock.lead + (elapsed - STORY_AT));

  const frame = (now) => {
    if (state !== 'running') return;
    const dt = clamp((now - prev) / 1000, 0, 0.05);
    prev = now;
    if (Math.abs(window.scrollY - y) > 40) return pause();
    const before = elapsed;
    const ease = smooth(clamp((now - startedAt) / EASE_MS));
    elapsed = Math.min(TOTAL, elapsed + dt * ease);
    if (before < STORY_AT && elapsed >= STORY_AT) syncSong();
    const target = targetAt(elapsed);
    const move = (target - y) * (1 - Math.exp(-4 * dt));
    y = clamp(y + clamp(move, -1200 * dt, 1200 * dt) * ease, 0, maxScroll());
    window.scrollTo({ top: y, behavior: 'instant' });
    smoothPixels();
    if (elapsed >= TOTAL && Math.abs(target - y) < 2) {
      state = 'done';
      releasePixels();
      paint();
      return;
    }
    paint();
    raf = requestAnimationFrame(frame);
  };

  const run = () => {
    clearNudge();
    state = 'running';
    if (elapsed >= STORY_AT && elapsed < TOTAL - 1) syncSong();
    y = window.scrollY;
    prev = startedAt = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
    paint();
  };

  const waitIdle = () => {
    clearNudge();
    if (!autoResume || state !== 'paused') return;
    idleTimer = window.setTimeout(() => {
      const typing = document.activeElement?.matches('input, textarea');
      const pastEnd = window.scrollY > targetAt(TOTAL) + window.innerHeight * 0.5;
      if (typing || document.hidden || pastEnd) return waitIdle();
      let n = 5;
      const show = () => {
        countEl.textContent = String(n);
        ring?.style.setProperty('--n', String(n / 5));
      };
      show();
      nudge.hidden = false;
      countTimer = window.setInterval(() => {
        n -= 1;
        if (n > 0) return show();
        elapsed = timeFromScroll();
        run();
      }, 1000);
    }, 3500);
  };

  function pause(wait = true) {
    if (state !== 'running') return;
    state = 'paused';
    cancelAnimationFrame(raf);
    releasePixels();
    if (hint) hint.hidden = true;
    paint();
    if (wait) waitIdle();
  }

  const interrupted = () => {
    if (state === 'running') return pause();
    if (state !== 'paused') return;
    if (countTimer) {
      cancels += 1;
      if (cancels >= 2) autoResume = false;
    }
    waitIdle();
  };

  window.addEventListener('wheel', (e) => Math.abs(e.deltaY) > 4 && interrupted(), { passive: true });
  window.addEventListener('touchmove', interrupted, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) interrupted();
  });
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest?.('#tour-toggle, #tour-nudge, #music-toggle, .critters')) return;
    interrupted();
  });
  window.addEventListener('focusin', (e) => e.target.matches?.('input, textarea') && pause());
  window.addEventListener(PLAY_EVENT, () => {
    autoResume = false;
    clearNudge();
    pause(false);
  });

  toggle.addEventListener('click', () => {
    if (state === 'running') {
      autoResume = false;
      pause(false);
    } else {
      autoResume = true;
      cancels = 0;
      elapsed = timeFromScroll();
      /* sudah di akhir tur: ulangi dari atas */
      if (elapsed >= TOTAL - 1 || window.scrollY > targetAt(TOTAL) + window.innerHeight * 0.5) {
        elapsed = 0;
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      run();
    }
  });
  $('#tour-resume')?.addEventListener('click', () => {
    elapsed = timeFromScroll();
    run();
  });
  $('#tour-manual')?.addEventListener('click', () => {
    autoResume = false;
    clearNudge();
  });

  toggle.hidden = false;
  if (hint) {
    hint.hidden = false;
    window.setTimeout(() => (hint.hidden = true), 6000);
  }
  window.setTimeout(run, 600);
}
