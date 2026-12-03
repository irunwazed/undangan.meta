/* Lampahan — kamera 3D yang digerakkan gulir */
import { $, $$, reduceMotion, clamp, smooth } from './lib.js';
import { storyClock, seekMusic } from './audio.js';

const P = 360; // harus sama dengan perspective di CSS
const LEAD = 0.12; // jeda gulir di awal & akhir film
export const PLAY_EVENT = 'inv:film-play';

/* [waktu, nilai] untuk langit & hujan */
const SKY = {
  dusk: [[1.45, 0], [1.75, 1], [2.4, 1], [2.65, 0]],
  storm: [[0.55, 0], [0.8, 1], [1.0, 1], [1.16, 0], [2.55, 0], [2.8, 1], [3.03, 1], [3.18, 0]],
  night: [[3.55, 0], [3.85, 1]],
};
SKY.rain = SKY.storm;

function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      return v0 + (v1 - v0) * smooth((t - t0) / (t1 - t0 || 1));
    }
  }
  return keys[keys.length - 1][1];
}

const ramp = (t, a, b) => clamp((t - a) / (b - a || 1));
const backOut = (p) => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2;
const parse = (value) => (value ? value.split(',').map(Number) : null);

export function initFilm() {
  const film = $('#kisah');
  const trackEl = film && $('.film-track', film);
  if (!trackEl) return;

  const stations = JSON.parse(film.dataset.stations);
  const last = stations.length - 1;
  const world = $('.world', film);
  const stage = $('.film-stage', film);
  const scene = $('.film-scene', film);
  const caps = $$('.film-cap', film);
  const countEl = $('#film-count');
  const thread = $('.thread-fill', film);
  const playBtn = $('#film-play');
  const skies = $$('[data-sky]', film).map((el) => ({ el, keys: SKY[el.dataset.sky], v: -1 }));

  /* posisi kamera untuk tiap stasiun: mundur sejauh P dari titik adegan */
  const cams = stations.map((s) => {
    const a = (s.yaw * Math.PI) / 180;
    return { x: s.x - P * Math.sin(a), z: s.z + P * Math.cos(a), yaw: s.yaw };
  });

  const camera = (t) => {
    const i = Math.min(last - 1, Math.floor(t));
    const m = smooth(clamp((t - i - 0.2) / 0.6));
    const a = cams[i];
    const b = cams[i + 1];
    const lift = -90 * Math.sin(Math.PI * m);
    return {
      x: a.x + (b.x - a.x) * m,
      y: lift,
      z: a.z + (b.z - a.z) * m,
      yaw: a.yaw + (b.yaw - a.yaw) * m,
    };
  };

  const layers = $$('.pl', film).map((el) => {
    const s = Number(el.dataset.s);
    const z = Number(el.dataset.z);
    const a = (stations[s].yaw * Math.PI) / 180;
    return { el, s, x: stations[s].x - z * Math.sin(a), z: stations[s].z + z * Math.cos(a), o: -1 };
  });

  const actors = $$('[data-in],[data-out],[data-from],[data-to],[data-pop]', film).map((el) => ({
    el,
    layer: Number(el.closest('.pl')?.dataset.s ?? -1),
    in: parse(el.dataset.in),
    out: parse(el.dataset.out),
    from: parse(el.dataset.from),
    to: parse(el.dataset.to),
    pop: parse(el.dataset.pop),
    last: '',
  }));

  const renderActors = (t) => {
    for (const a of actors) {
      if (a.layer >= 0 && Math.abs(t - a.layer) > 0.75) continue;
      let opacity = null;
      let x = 0;
      let y = 0;
      let scale = null;
      if (a.in) opacity = ramp(t, a.in[0], a.in[1]);
      if (a.out) opacity = (opacity ?? 1) * (1 - ramp(t, a.out[0], a.out[1]));
      if (a.from) {
        const k = 1 - smooth(ramp(t, a.from[0], a.from[1]));
        x += a.from[2] * k;
        y += a.from[3] * k;
      }
      if (a.to) {
        const k = smooth(ramp(t, a.to[0], a.to[1]));
        x += a.to[2] * k;
        y += a.to[3] * k;
      }
      if (a.pop) {
        const k = ramp(t, a.pop[0], a.pop[1]);
        scale = k <= 0 ? 0.001 : backOut(k);
        opacity = (opacity ?? 1) * clamp(k * 3);
      }
      const key = `${opacity?.toFixed(3)}|${x.toFixed(1)}|${y.toFixed(1)}|${scale?.toFixed(3)}`;
      if (key === a.last) continue;
      a.last = key;
      if (opacity !== null) a.el.style.opacity = opacity.toFixed(3);
      if (a.from || a.to) a.el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      if (scale !== null) a.el.style.scale = scale.toFixed(3);
    }
  };

  let live = false;

  const render = (t) => {
    const cam = camera(t);
    world.style.transform = `translateZ(${P}px) rotateY(${cam.yaw.toFixed(2)}deg) translate3d(${(-cam.x).toFixed(1)}px, ${(-cam.y).toFixed(1)}px, ${(-cam.z).toFixed(1)}px)`;

    const a = (cam.yaw * Math.PI) / 180;
    for (const layer of layers) {
      const d = t - layer.s;
      let o = d > 0 ? clamp((0.52 - d) / 0.22) : clamp((0.7 + d) / 0.28);
      if (o > 0) {
        const depth = (layer.x - cam.x) * Math.sin(a) - (layer.z - cam.z) * Math.cos(a);
        o *= clamp((depth - 70) / 110);
      }
      o = Math.round(o * 100) / 100;
      if (o === layer.o) continue;
      layer.o = o;
      layer.el.style.opacity = o;
      layer.el.style.visibility = o > 0 ? 'visible' : 'hidden';
    }

    renderActors(t);

    for (const sky of skies) {
      const v = Math.round(track(sky.keys, t) * 100) / 100;
      if (v === sky.v) continue;
      sky.v = v;
      sky.el.style.opacity = v;
    }

    if (live) {
      caps.forEach((cap, i) => {
        const o = clamp(1.6 - 3.2 * Math.abs(t - i));
        cap.style.opacity = o.toFixed(3);
        cap.style.transform = `translateY(${(-18 * (t - i)).toFixed(1)}px)`;
      });
    }
    if (countEl) countEl.textContent = String(Math.round(t) + 1).padStart(2, '0');
    if (thread) thread.style.strokeDashoffset = (1 - t / last).toFixed(4);
  };

  /* skala kanvas 360px ke lebar kartu */
  const fit = () => scene.style.setProperty('--k', (scene.clientWidth / 360).toFixed(4));
  new ResizeObserver(fit).observe(scene);

  if (reduceMotion) {
    fit();
    render(last);
    return;
  }

  /* bawaannya tertutup supaya tamu bisa langsung menggulir melewati cerita */
  const cover = $('#film-cover', film);
  const openBtn = $('#film-open', film);
  film.dataset.closed = '';
  cover.hidden = false;
  fit();

  /* jarak gulir selama panggung menempel; tinggi panggung (100svh) tidak ikut berubah saat address bar HP muncul/hilang */
  const travel = (rect) => Math.max(0, rect.height - (stage?.offsetHeight || window.innerHeight));
  const progress = () => {
    const rect = trackEl.getBoundingClientRect();
    return clamp(-rect.top / Math.max(1, travel(rect)));
  };
  const timeNow = () => clamp(progress() * (last + 2 * LEAD) - LEAD, 0, last);
  const scrollFor = (t) => {
    const rect = trackEl.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    return top + ((t + LEAD) / (last + 2 * LEAD)) * travel(rect);
  };

  let raf = 0;
  const request = () => {
    if (raf || !live) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (live) render(timeNow());
    });
  };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  render(0);

  new IntersectionObserver(([e]) => {
    film.toggleAttribute('data-play', e.isIntersecting);
    if (e.isIntersecting) request();
  }).observe(trackEl);

  /* ---- tombol putar ---- */
  let playing = false;
  let playRaf = 0;
  const label = playBtn && $('span', playBtn);

  const setButton = (state) => {
    playBtn?.setAttribute('aria-pressed', String(state));
    if (label) label.textContent = state ? 'Jeda' : timeNow() >= last - 0.05 ? 'Ulang' : 'Putar';
  };
  const stop = () => {
    if (!playing) return;
    playing = false;
    cancelAnimationFrame(playRaf);
    setButton(false);
  };

  const start = () => {
    window.dispatchEvent(new Event(PLAY_EVENT));
    let t = timeNow() >= last - 0.05 ? 0 : timeNow();
    let y = scrollFor(t);
    window.scrollTo({ left: 0, top: y, behavior: 'instant' });
    playing = true;
    setButton(true);
    const clock = storyClock();
    seekMusic(clock.at(t));
    let prev = performance.now();
    const startedAt = prev;
    const step = (now) => {
      if (!playing) return;
      const dt = clamp((now - prev) / 1000, 0, 0.05);
      prev = now;
      const ease = smooth(clamp((now - startedAt) / 800)); // mulai pelan
      if (Math.abs(window.scrollY - y) > 40) return stop();
      t = Math.min(last, t + (dt * ease) / clock.step); // kecepatan mengikuti ref lagu
      y = scrollFor(t);
      window.scrollTo({ left: 0, top: y, behavior: 'instant' });
      if (t >= last) return stop();
      playRaf = requestAnimationFrame(step);
    };
    playRaf = requestAnimationFrame(step);
  };

  const jump = (el) => window.scrollTo({ left: 0, top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant' });

  const open = () => {
    delete film.dataset.closed;
    film.dataset.live = '';
    cover.hidden = true;
    live = true;
    fit();
    jump(trackEl);
    render(timeNow());
    start();
    playBtn?.focus({ preventScroll: true });
  };

  const close = () => {
    stop();
    live = false;
    delete film.dataset.live;
    film.dataset.closed = '';
    cover.hidden = false;
    caps.forEach((cap) => cap.removeAttribute('style'));
    fit();
    render(0);
    jump($('.proverb', film) ?? film);
    openBtn.focus({ preventScroll: true });
  };

  openBtn.addEventListener('click', open);
  $('#film-skip', film)?.addEventListener('click', close);
  playBtn?.addEventListener('click', () => (playing ? stop() : start()));
  window.addEventListener('wheel', stop, { passive: true });
  window.addEventListener('touchmove', stop, { passive: true });
}
