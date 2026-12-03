/* Halaman /buat: dari daftar nama menjadi link & pesan WhatsApp */
import { $, escapeHtml, copyText, showToast, store } from './lib.js';
import { parseNames, guestLink, guestMessage, whatsappUrl } from './guestlink.js';

const NAMES_KEY = 'ur_gen_names';
const MESSAGE_KEY = 'ur_gen_message';

const namesEl = $('#gen-names');
const messageEl = $('#gen-message');
const listEl = $('#gen-list');
const countEl = $('#gen-count');
const emptyEl = $('#gen-empty');
const defaultMessage = messageEl.defaultValue;

let guests = [];

const card = ({ name, link, message }, i) => `
  <li class="gen-item">
    <p class="gen-name">${escapeHtml(name)}</p>
    <p class="gen-link mono">${escapeHtml(link)}</p>
    <div class="gen-actions">
      <a class="btn btn-cta gen-wa" href="${escapeHtml(whatsappUrl(message))}" target="_blank" rel="noopener">Kirim WhatsApp</a>
      <button class="btn btn-sm" type="button" data-act="message" data-i="${i}">Salin pesan</button>
      <button class="btn btn-sm" type="button" data-act="link" data-i="${i}">Salin link</button>
      <a class="btn btn-sm" href="${escapeHtml(link)}" target="_blank" rel="noopener">Buka</a>
    </div>
  </li>`;

function render() {
  guests = parseNames(namesEl.value).map((name) => {
    const link = guestLink(window.location.origin, name);
    return { name, link, message: guestMessage(messageEl.value, name, link) };
  });
  listEl.innerHTML = guests.map(card).join('');
  countEl.textContent = guests.length ? `${guests.length} tamu` : '';
  emptyEl.hidden = guests.length > 0;
}

namesEl.value = store.get(NAMES_KEY, '') || '';
messageEl.value = store.get(MESSAGE_KEY, null) ?? defaultMessage;

namesEl.addEventListener('input', () => {
  store.set(NAMES_KEY, namesEl.value);
  render();
});
messageEl.addEventListener('input', () => {
  store.set(MESSAGE_KEY, messageEl.value);
  render();
});
$('#gen-reset').addEventListener('click', () => {
  messageEl.value = defaultMessage;
  store.set(MESSAGE_KEY, null);
  render();
});

listEl.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const isLink = btn.dataset.act === 'link';
  try {
    await copyText(guests[btn.dataset.i][btn.dataset.act]);
    showToast(isLink ? 'Link tersalin' : 'Pesan tersalin');
  } catch {
    showToast('Gagal menyalin');
  }
});

$('#gen-local').hidden = !['localhost', '127.0.0.1'].includes(window.location.hostname);
render();
