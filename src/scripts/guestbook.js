/* Buku tamu #doa-restu (tersimpan di Supabase, tampil untuk semua tamu) */
import { $, $$, escapeHtml, showToast, store, guestName, reduceMotion } from './lib.js';
import { isConnected, rpc, clientId } from './supabase.js';

const NAME_KEY = 'ur_guestbook_name';
const REACTIONS = { love: ['❤️', 'Suka'], pray: ['🤲', 'Aamiin'], laugh: ['😄', 'Tertawa'], wow: ['😮', 'Takjub'], clap: ['👏', 'Tepuk tangan'] };
const PAGE = 15;
/* jawaban kehadiran terakhir di perangkat ini */
const RSVP_KEY = 'ur_rsvp_v2';
const ATTEND = { hadir: ['✓', 'Akan hadir'], ragu: ['?', 'Masih ragu'], tidak: ['✕', 'Tidak bisa hadir'] };

/* simbol kehadiran di samping nama */
const mark = (c) => {
  if (!ATTEND[c.attendance]) return '';
  const [symbol, label] = ATTEND[c.attendance];
  return `<span class="gb-mark" data-s="${c.attendance}" role="img" aria-label="${label}" title="${label}">${symbol}</span>`;
};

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

const LINK = /(https?:\/\/|www\.|\bwa\.me\b|\bt\.me\b|\bbit\.ly\b|\b[a-z0-9-]{2,}\.(com|net|org|id|co|io|me|xyz|site|online|link|info)\b)/i;
const PHONE = /(?:\+?62[\s.-]?|0)8(?:[\s.-]?\d){7,11}(?!\d)/;

/* aturan yang sama diperiksa ulang di server (supabase/schema.sql) */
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

export function initGuestbook() {
  const form = $('#gb-form');
  const feed = $('#gb-threads');
  if (!form || !feed) return;
  let list = [];
  let total = 0;
  let threadCount = 0;
  let limit = PAGE;
  let status = isConnected ? 'loading' : 'off'; // off | loading | ready | error
  let replyTo = '';
  let replyDraft = null; // { name, text, error, sending }
  let pickerFor = '';
  let request = 0;
  const reacting = new Set();

  const nameInput = $('.gb-name', form);
  const textInput = $('.gb-text', form);
  const errorEl = $('.gb-error', form);
  const leftEl = $('.gb-left', form);
  const sendBtn = $('[type="submit"]', form);
  const saved = store.get(RSVP_KEY, null);
  /* nama pada link undangan didahulukan; nama tersimpan dipakai bila link tanpa nama */
  const myName = () => guestName.slice(0, 40) || store.get(NAME_KEY, '') || saved?.name?.slice(0, 40) || '';

  /* pilihan kehadiran di formulir utama */
  let attend = ATTEND[saved?.status] ? saved.status : '';
  const attendEl = $('.gb-attend', form);
  const paintAttend = () =>
    $$('[data-s]', attendEl).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === attend)));
  attendEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    attend = btn.dataset.s;
    errorEl.hidden = true;
    paintAttend();
  });

  /* ucapan siap pakai: mengisi kotak kosong, atau menyambung tulisan sendiri */
  const quickButtons = $$('[data-quick]', form);
  quickButtons.forEach((btn) =>
    btn.addEventListener('click', () => {
      const current = textInput.value.trim();
      const replace = !current || quickButtons.some((b) => b.dataset.quick === current);
      textInput.value = (replace ? btn.dataset.quick : `${current} ${btn.dataset.quick}`).slice(0, 500);
      textInput.dispatchEvent(new Event('input'));
    })
  );

  nameInput.value = myName();
  sendBtn.disabled = !isConnected;

  const comment = (c, rootId) => {
    const counts = c.reactions || {};
    const mine = c.mine || [];
    const chip = (key, label) =>
      `<button type="button" class="gb-chip" data-react="${key}" aria-pressed="${mine.includes(key)}" aria-label="${REACTIONS[key][1]}">${label}</button>`;
    const chips = Object.keys(REACTIONS)
      .filter((key) => counts[key] > 0)
      .map((key) => chip(key, `${REACTIONS[key][0]} ${Number(counts[key])}`))
      .join('');
    const picker = Object.keys(REACTIONS)
      .map((key) => chip(key, REACTIONS[key][0]))
      .join('');
    return `<div class="gb-c" data-id="${escapeHtml(c.id)}" data-root="${escapeHtml(rootId)}">
      <span class="gb-av" aria-hidden="true">${escapeHtml(initials(c.name) || '•')}</span>
      <div class="gb-c-body">
        <p class="gb-c-head"><b>${escapeHtml(c.name)}</b>${mark(c)}<span class="gb-c-time mono">${escapeHtml(ago(Date.parse(c.created_at)))}</span></p>
        <p class="gb-c-text">${escapeHtml(c.body)}</p>
        <div class="gb-chips">
          ${chips}
          <button type="button" class="gb-chip" data-ghost data-pick aria-expanded="${pickerFor === c.id}">+ reaksi</button>
          <button type="button" class="gb-chip" data-ghost data-reply>Balas</button>
          <span class="gb-picker" ${pickerFor === c.id ? 'data-open' : ''}>${picker}</span>
        </div>
      </div>
    </div>`;
  };

  const replyForm = () => `<form class="gb-form gb-reply-form" novalidate>
      <input class="gb-input gb-name" name="name" placeholder="Nama kamu" maxlength="40" aria-label="Nama" value="${escapeHtml(replyDraft.name)}" />
      <textarea class="gb-input gb-text" name="text" rows="2" maxlength="500" placeholder="Tulis balasan…" aria-label="Balasan">${escapeHtml(replyDraft.text)}</textarea>
      <p class="gb-error" role="alert" ${replyDraft.error ? '' : 'hidden'}>${escapeHtml(replyDraft.error)}</p>
      <div class="gb-form-foot">
        <button type="button" class="btn btn-sm" data-close>Batal</button>
        <button type="submit" class="btn btn-cta btn-sm" ${replyDraft.sending ? 'disabled' : ''}>${replyDraft.sending ? 'Mengirim…' : 'Balas'}</button>
      </div>
    </form>`;

  const stateText = () => {
    if (status === 'off') return 'Buku tamu belum tersambung ke server.';
    if (status === 'loading') return 'Memuat doa restu…';
    if (status === 'error') return 'Doa restu gagal dimuat.';
    return total ? '' : 'Belum ada doa. Jadilah yang pertama menulis.';
  };

  const render = () => {
    /* render ulang tidak boleh melepas kursor dari form balasan */
    const focused = feed.contains(document.activeElement) && document.activeElement.closest('.gb-reply-form') ? document.activeElement : null;
    const caret = focused?.name ? [focused.name, focused.selectionStart, focused.selectionEnd] : null;

    feed.innerHTML = list
      .map(
        (c) => `<li class="gb-thread">
          ${comment(c, c.id)}
          <div class="gb-replies">${(c.replies || []).map((r) => comment(r, c.id)).join('')}</div>
          ${replyTo === c.id ? replyForm() : ''}
        </li>`
      )
      .join('');

    if (caret) {
      const field = $(`.gb-reply-form [name="${caret[0]}"]`, feed);
      field?.focus({ preventScroll: true });
      field?.setSelectionRange(caret[1], caret[2]);
    }

    const text = stateText();
    $('#gb-count').textContent = status !== 'ready' ? '' : total ? `${total} pesan` : 'belum ada pesan';
    $('#gb-empty').textContent = text;
    $('#gb-empty').hidden = !text;
    $('#gb-retry').hidden = status !== 'error';
    $('#gb-more').hidden = threadCount <= list.length;
  };

  const load = async () => {
    if (!isConnected) return;
    const current = ++request;
    try {
      const data = await rpc('get_guestbook', { p_client: clientId(), p_limit: limit });
      if (current !== request) return;
      list = data.threads;
      total = data.total;
      threadCount = data.thread_count;
      status = 'ready';
    } catch {
      if (current !== request) return;
      status = 'error';
    }
    render();
  };

  const send = async (name, text, parent, answer) => {
    await rpc('post_message', { p_name: name, p_body: text, p_parent: parent, ...answer });
    store.set(NAME_KEY, name);
    showToast(answer ? 'Terima kasih atas konfirmasi & doanya' : 'Terima kasih atas doa & ucapannya');
  };

  const showError = (message) => {
    errorEl.textContent = message;
    errorEl.hidden = !message;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isConnected || sendBtn.disabled) return;
    const name = nameInput.value.trim().slice(0, 40);
    const text = textInput.value.trim().slice(0, 500);
    const error = !name ? 'Tulis namamu dulu.' : !attend ? 'Pilih dulu: hadir, masih ragu, atau tidak bisa.' : check(name, text);
    showError(error);
    if (error) return;
    sendBtn.disabled = true;
    const answer = { p_client: clientId(), p_status: attend };
    try {
      await send(name, text, null, answer);
      store.set(RSVP_KEY, { name, status: attend, ts: Date.now() });
      if (!reduceMotion && attend === 'hadir') {
        const rect = sendBtn.getBoundingClientRect();
        confetti(rect.left + rect.width / 2, rect.top);
      }
      textInput.value = '';
      leftEl.textContent = '0/500';
      await load();
    } catch (err) {
      showError(err.message);
    } finally {
      sendBtn.disabled = false;
    }
  });
  textInput.addEventListener('input', () => {
    leftEl.textContent = `${textInput.value.length}/500`;
    errorEl.hidden = true;
  });

  feed.addEventListener('input', (e) => {
    if (replyDraft && e.target.name) replyDraft[e.target.name] = e.target.value;
  });

  feed.addEventListener('submit', async (e) => {
    e.preventDefault();
    const draft = replyDraft;
    const parent = replyTo;
    if (!draft || draft.sending) return;
    const name = draft.name.trim().slice(0, 40);
    const text = draft.text.trim().slice(0, 500);
    draft.error = check(name, text);
    if (draft.error) return render();
    draft.sending = true;
    render();
    try {
      await send(name, text, parent);
      if (replyDraft === draft) {
        replyTo = '';
        replyDraft = null;
      }
      await load();
    } catch (err) {
      draft.error = err.message;
      draft.sending = false;
      render();
    }
  });

  const react = async (id, kind) => {
    const tag = `${id}:${kind}`;
    if (reacting.has(tag)) return;
    reacting.add(tag);
    try {
      await rpc('toggle_reaction', { p_client: clientId(), p_message: id, p_kind: kind });
      await load();
    } catch (err) {
      showToast(err.message);
    } finally {
      reacting.delete(tag);
    }
  };

  feed.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.hasAttribute('data-close')) {
      replyTo = '';
      replyDraft = null;
      render();
      return;
    }
    const node = btn.closest('.gb-c');
    if (!node) return;
    const { id, root } = node.dataset;

    if (btn.dataset.react) {
      pickerFor = '';
      render();
      react(id, btn.dataset.react);
    } else if (btn.hasAttribute('data-pick')) {
      pickerFor = pickerFor === id ? '' : id;
      render();
    } else if (btn.hasAttribute('data-reply')) {
      replyTo = root;
      replyDraft = { name: myName(), text: '', error: '', sending: false };
      render();
      $('.gb-reply-form .gb-text', feed)?.focus({ preventScroll: true });
    }
  });

  $('#gb-more').addEventListener('click', () => {
    limit += PAGE;
    load();
  });

  $('#gb-retry').addEventListener('click', () => {
    status = 'loading';
    render();
    load();
  });

  paintAttend();
  render();
  load();
}
