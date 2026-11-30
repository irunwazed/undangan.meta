/* Buku tamu #doa-restu (disimpan di browser tamu, tanpa server) */
import { $, escapeHtml, showToast, store, guestName } from './lib.js';

const KEY = 'ur_guestbook_v2';
const NAME_KEY = 'ur_guestbook_name';
const REACTIONS = { love: ['❤️', 'Suka'], pray: ['🤲', 'Aamiin'], laugh: ['😄', 'Tertawa'], wow: ['😮', 'Takjub'], clap: ['👏', 'Tepuk tangan'] };
const PAGE = 15;

const LINK = /(https?:\/\/|www\.|\bwa\.me\b|\bt\.me\b|\bbit\.ly\b|\b[a-z0-9-]{2,}\.(com|net|org|id|co|io|me|xyz|site|online|link|info)\b)/i;
const PHONE = /(?:\+?62[\s.-]?|0)8(?:[\s.-]?\d){7,11}(?!\d)/;

function check(name, text) {
  if (!name) return 'Tulis namamu dulu.';
  if (!text) return 'Tulis pesan dulu.';
  if (LINK.test(`${name} ${text}`)) return 'Pesan tidak boleh berisi tautan.';
  if (PHONE.test(`${name} ${text}`)) return 'Sebaiknya jangan menulis nomor telepon di buku tamu.';
  return '';
}

const ago = (at) => {
  const minutes = Math.max(0, Math.round((Date.now() - at) / 60000));
  if (minutes < 1) return 'baru saja';
  if (minutes < 60) return `${minutes} mnt lalu`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' }).format(at);
};

const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function initGuestbook() {
  const form = $('#gb-form');
  const feed = $('#gb-threads');
  if (!form || !feed) return;
  const stored = store.get(KEY, []);
  let list = Array.isArray(stored) ? stored : [];
  let limit = PAGE;
  let replyTo = '';
  let pickerFor = '';

  const nameInput = $('.gb-name', form);
  const textInput = $('.gb-text', form);
  const errorEl = $('.gb-error', form);
  const leftEl = $('.gb-left', form);
  const myName = () => store.get(NAME_KEY, '') || guestName.slice(0, 40);
  nameInput.value = myName();

  const comment = (c, rootId) => {
    const reactions = c.reactions || [];
    const chips = reactions
      .filter((r) => REACTIONS[r])
      .map((r) => `<button type="button" class="gb-chip" data-react="${r}" aria-pressed="true" aria-label="${REACTIONS[r][1]}">${REACTIONS[r][0]} 1</button>`)
      .join('');
    const picker = Object.entries(REACTIONS)
      .map(([key, [emoji, label]]) => `<button type="button" class="gb-chip" data-react="${key}" aria-pressed="${reactions.includes(key)}" aria-label="${label}">${emoji}</button>`)
      .join('');
    return `<div class="gb-c" data-id="${escapeHtml(c.id)}" data-root="${escapeHtml(rootId)}">
      <span class="gb-av" aria-hidden="true">${escapeHtml(initials(c.name) || '•')}</span>
      <div class="gb-c-body">
        <p class="gb-c-head"><b>${escapeHtml(c.name)}</b><span class="gb-c-time mono">${escapeHtml(ago(c.at))}</span></p>
        <p class="gb-c-text">${escapeHtml(c.text)}</p>
        <div class="gb-chips">
          ${chips}
          <button type="button" class="gb-chip" data-ghost data-pick aria-expanded="${pickerFor === c.id}">+ reaksi</button>
          <button type="button" class="gb-chip" data-ghost data-reply>Balas</button>
          <button type="button" class="gb-chip" data-ghost data-remove>Hapus</button>
          <span class="gb-picker" ${pickerFor === c.id ? 'data-open' : ''}>${picker}</span>
        </div>
      </div>
    </div>`;
  };

  const replyForm = () => `<form class="gb-form gb-reply-form" novalidate>
      <input class="gb-input gb-name" name="name" placeholder="Nama kamu" maxlength="40" aria-label="Nama" value="${escapeHtml(myName())}" />
      <textarea class="gb-input gb-text" name="text" rows="2" maxlength="500" placeholder="Tulis balasan…" aria-label="Balasan"></textarea>
      <p class="gb-error" role="alert" hidden></p>
      <div class="gb-form-foot">
        <button type="button" class="btn btn-sm" data-close>Batal</button>
        <button type="submit" class="btn btn-cta btn-sm">Balas</button>
      </div>
    </form>`;

  const render = () => {
    feed.innerHTML = list
      .slice(0, limit)
      .map(
        (c) => `<li class="gb-thread">
          ${comment(c, c.id)}
          <div class="gb-replies">${(c.replies || []).map((r) => comment(r, c.id)).join('')}</div>
          ${replyTo === c.id ? replyForm() : ''}
        </li>`
      )
      .join('');
    const total = list.reduce((sum, c) => sum + 1 + (c.replies?.length || 0), 0);
    $('#gb-count').textContent = total ? `${total} pesan` : 'belum ada pesan';
    $('#gb-empty').hidden = total > 0;
    $('#gb-more').hidden = list.length <= limit;
  };

  const save = () => store.set(KEY, list);

  /* kirim dari form utama atau form balasan; mengembalikan true bila terkirim */
  const submit = (el, rootId) => {
    const name = $('.gb-name', el).value.trim().slice(0, 40);
    const text = $('.gb-text', el).value.trim().slice(0, 500);
    const error = check(name, text);
    const box = $('.gb-error', el);
    box.textContent = error;
    box.hidden = !error;
    if (error) return false;
    const entry = { id: newId(), name, text, at: Date.now(), reactions: [] };
    if (rootId) {
      const root = list.find((c) => c.id === rootId);
      if (!root) return false;
      (root.replies ||= []).push(entry);
    } else {
      list.unshift({ ...entry, replies: [] });
    }
    store.set(NAME_KEY, name);
    save();
    showToast('Terima kasih atas doa & ucapannya');
    return true;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!submit(form)) return;
    textInput.value = '';
    leftEl.textContent = '0/500';
    render();
  });
  textInput.addEventListener('input', () => {
    leftEl.textContent = `${textInput.value.length}/500`;
    errorEl.hidden = true;
  });

  feed.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!submit(e.target, replyTo)) return;
    replyTo = '';
    render();
  });

  feed.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.hasAttribute('data-close')) {
      replyTo = '';
      render();
      return;
    }
    const node = btn.closest('.gb-c');
    if (!node) return;
    const { id, root } = node.dataset;
    const parent = list.find((c) => c.id === root);
    const target = id === root ? parent : parent?.replies?.find((r) => r.id === id);
    if (!target) return;

    if (btn.dataset.react) {
      const set = new Set(target.reactions || []);
      if (!set.delete(btn.dataset.react)) set.add(btn.dataset.react);
      target.reactions = [...set];
      pickerFor = '';
      save();
    } else if (btn.hasAttribute('data-pick')) {
      pickerFor = pickerFor === id ? '' : id;
    } else if (btn.hasAttribute('data-reply')) {
      replyTo = root;
    } else if (btn.hasAttribute('data-remove')) {
      if (!window.confirm('Hapus pesan ini?')) return;
      if (id === root) list = list.filter((c) => c.id !== root);
      else parent.replies = parent.replies.filter((r) => r.id !== id);
      save();
    }
    render();
    if (btn.hasAttribute('data-reply')) $('.gb-reply-form .gb-text', feed)?.focus({ preventScroll: true });
  });

  $('#gb-more').addEventListener('click', () => {
    limit += PAGE;
    render();
  });

  render();
}
