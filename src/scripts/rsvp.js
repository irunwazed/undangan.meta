/* Konfirmasi kehadiran (disimpan di browser). Semua slot [data-rsvp] selalu sama. */
import { $, $$, escapeHtml, showToast, store, guestName, reduceMotion } from './lib.js';

const KEY = 'ur_rsvp_v1';
const OPTIONS = {
  hadir: { label: 'Hadir', icon: '✓', done: 'Akan hadir' },
  ragu: { label: 'Masih ragu', icon: '?', done: 'Masih ragu' },
  tidak: { label: 'Tidak bisa', icon: '✕', done: 'Belum bisa hadir' },
};

let saved = store.get(KEY, null);
let draft = null; // { status, name, pax, error }

function confetti(x, y) {
  const colors = ['var(--burgundy)', 'var(--old-rose)', 'var(--rose-soft)', 'var(--blush)', 'var(--rosewood)'];
  for (let i = 0; i < 30; i++) {
    const bit = document.createElement('span');
    bit.className = 'confetti-bit';
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 150;
    bit.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % colors.length]}`;
    bit.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
    bit.style.setProperty('--ty', `${Math.sin(angle) * dist * 0.7 - 60}px`);
    bit.style.setProperty('--rot', `${(Math.random() - 0.5) * 720}deg`);
    document.body.appendChild(bit);
    window.setTimeout(() => bit.remove(), 1250);
  }
}

function markup(index) {
  if (draft) {
    const error = draft.error ? `<p class="rsvp-error" role="alert">${escapeHtml(draft.error)}</p>` : '';
    const pax =
      draft.status === 'hadir'
        ? `<div class="rsvp-pax"><span>Datang berapa orang?</span>
             <span class="rsvp-step">
               <button type="button" data-step="-1" aria-label="Kurangi" ${draft.pax <= 1 ? 'disabled' : ''}>−</button>
               <output>${draft.pax}</output>
               <button type="button" data-step="1" aria-label="Tambah" ${draft.pax >= 10 ? 'disabled' : ''}>+</button>
             </span>
           </div>`
        : '';
    return `<form class="rsvp" novalidate>
      <p class="rsvp-answer">${OPTIONS[draft.status].done}</p>
      <label class="rsvp-name" for="rsvp-name-${index}"><span>Nama kamu</span>
        <input id="rsvp-name-${index}" name="name" maxlength="60" autocomplete="name" value="${escapeHtml(draft.name)}" />
      </label>
      ${pax}${error}
      <div class="rsvp-foot">
        <button type="button" class="btn btn-sm" data-cancel>Batal</button>
        <button type="submit" class="btn btn-cta btn-sm">Kirim jawaban</button>
      </div>
    </form>`;
  }
  if (saved && OPTIONS[saved.status]) {
    const pax = saved.status === 'hadir' ? ` · ${Number(saved.pax) || 1} orang` : '';
    return `<div class="rsvp rsvp-done">
      <span class="rsvp-check" aria-hidden="true">✓</span>
      <div>
        <p class="rsvp-answer">${OPTIONS[saved.status].done}${pax}</p>
        <p class="small">Terima kasih, ${escapeHtml(saved.name)}.</p>
      </div>
      <button type="button" class="btn btn-sm" data-edit>Ubah jawaban</button>
    </div>`;
  }
  return `<div class="rsvp">
    <p class="meta">Konfirmasi kehadiran</p>
    <div class="rsvp-quick">
      ${Object.entries(OPTIONS)
        .map(([key, o]) => `<button type="button" data-s="${key}"><i aria-hidden="true">${o.icon}</i>${o.label}</button>`)
        .join('')}
    </div>
  </div>`;
}

export function initRsvp() {
  const slots = $$('[data-rsvp]');
  if (!slots.length) return;
  let active = 0; // slot yang sedang diisi; slot lain tampil ringkas

  const render = () => {
    slots.forEach((slot, i) => {
      const keep = draft;
      if (i !== active) draft = null;
      slot.innerHTML = markup(i);
      draft = keep;
    });
  };

  slots.forEach((slot, index) => {
    slot.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.s) {
        active = index;
        draft = { status: btn.dataset.s, name: saved?.name || guestName, pax: Number(saved?.pax) || 1, error: '' };
        render();
        $('input', slot)?.focus({ preventScroll: true });
      } else if (btn.hasAttribute('data-edit')) {
        /* kembali ke pilihan cepat, nama & jumlah tamu tetap diingat */
        saved = { ...saved, status: null };
        render();
      } else if (btn.dataset.step) {
        draft.pax = Math.min(10, Math.max(1, draft.pax + Number(btn.dataset.step)));
        render();
      } else if (btn.hasAttribute('data-cancel')) {
        draft = null;
        saved = store.get(KEY, null);
        render();
      }
    });
    slot.addEventListener('input', (e) => {
      if (draft && e.target.name === 'name') draft.name = e.target.value;
    });
    slot.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!draft) return;
      const name = draft.name.trim().slice(0, 60);
      if (!name) {
        draft.error = 'Mohon isi nama kamu dulu.';
        render();
        return;
      }
      saved = { name, status: draft.status, pax: draft.pax, ts: Date.now() };
      store.set(KEY, saved);
      draft = null;
      render();
      showToast('Terima kasih atas konfirmasinya!');
      if (!reduceMotion && saved.status === 'hadir') {
        const rect = slot.getBoundingClientRect();
        confetti(rect.left + rect.width / 2, rect.top + rect.height / 3);
      }
    });
  });

  render();
}
