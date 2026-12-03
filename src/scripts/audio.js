/* Suara: gong pembuka (dibuat dengan WebAudio) + lagu latar */
import { $, store } from './lib.js';

const SOUND_KEY = 'ur_sound';
let enabled = store.get(SOUND_KEY, true) !== false;
let fadeTimer = 0;

export const soundEnabled = () => enabled;

export function setSoundEnabled(value) {
  enabled = value;
  store.set(SOUND_KEY, value);
}

export function playGong() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    const ctx = new Ctx();
    const t0 = ctx.currentTime + 0.01;
    const master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
    /* [frekuensi, volume, durasi] — nada rendah dengan harmoni tak selaras ala gong */
    [[73.4, 1, 6.5], [74.6, 0.7, 6.5], [146.2, 0.4, 4.4], [201, 0.28, 3.4], [276, 0.18, 2.4], [372, 0.1, 1.6]].forEach(
      ([freq, vol, dur]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(freq * 1.018, t0);
        osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.5);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain).connect(master);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
      }
    );
    window.setTimeout(() => ctx.close(), 7000);
  } catch {
    /* browser menolak audio — abaikan */
  }
}

const audio = () => $('#bg-music');
const button = () => $('#music-toggle');

function sync() {
  const el = audio();
  const btn = button();
  if (!el || !btn) return;
  const playing = !el.paused;
  btn.setAttribute('aria-pressed', String(playing));
  btn.setAttribute('aria-label', playing ? 'Jeda lagu' : 'Putar lagu');
}

const VOLUME = 0.8;

const fadeTo = (el, target, step, ms, done) => {
  window.clearInterval(fadeTimer);
  fadeTimer = window.setInterval(() => {
    el.volume = target > el.volume ? Math.min(target, el.volume + step) : Math.max(target, el.volume - step);
    if (el.volume !== target) return;
    window.clearInterval(fadeTimer);
    done?.();
  }, ms);
};

/*
 * Jam cerita: Kisah Kami diselaraskan dengan bagian ref lagu.
 * lead = jeda sebelum ref, step = detik per adegan, at(t) = posisi lagu untuk adegan t (0..5).
 */
export function storyClock() {
  const data = audio()?.dataset;
  const start = Number(data?.refStart) || 0;
  const length = Number(data?.refEnd) - start;
  const synced = length > 0;
  const len = synced ? length : 59;
  const lead = 1.5;
  const step = len / 6;
  return { synced, start, len, lead, step, at: (t) => (t <= 0 ? start - lead : start + (t + 0.5) * step) };
}

/* lompat ke posisi lagu dengan fade singkat; diabaikan bila lagu tidak sedang diputar */
export function seekMusic(time) {
  const el = audio();
  if (!el || el.paused || !storyClock().synced) return;
  if (Math.abs(el.currentTime - time) < 2) return;
  fadeTo(el, 0, 0.16, 50, () => {
    el.currentTime = Math.max(0, time);
    fadeTo(el, VOLUME, 0.1, 60);
  });
}

export function playMusic() {
  const el = audio();
  if (!el) return;
  el.volume = 0;
  el.play()
    .then(() => fadeTo(el, VOLUME, 0.05, 150))
    .catch(sync);
}

export function initAudio() {
  const el = audio();
  const btn = button();
  if (!el || !btn) return;
  el.addEventListener('play', sync);
  el.addEventListener('pause', sync);
  el.addEventListener('error', () => {
    btn.hidden = true;
  });
  btn.addEventListener('click', () => (el.paused ? playMusic() : el.pause()));
  let resume = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resume = !el.paused;
      el.pause();
    } else if (resume) playMusic();
  });
}
