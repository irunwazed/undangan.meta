/* Keyboard HP: kunci tinggi layar selama mengetik dan jaga kolom tetap terlihat */
import { touchDevice } from './lib.js';

const FIELDS = 'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="tel"], input[type="email"], input[type="number"], input[type="url"]';

export function initTyping() {
  if (!touchDevice) return;
  const root = document.documentElement;
  let locked = false;
  let releaseTimer = 0;
  let revealTimer = 0;

  const active = () => (document.activeElement?.matches(FIELDS) ? document.activeElement : null);

  /* sebagian browser mengecilkan layar saat keyboard muncul; tanpa dikunci, bagian
     setinggi layar (terutama film) ikut menyusut dan halaman meloncat */
  const lock = () => {
    if (locked) return;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;width:0;height:100vh;height:100svh;visibility:hidden';
    document.body.append(probe);
    root.style.setProperty('--svh', `${probe.offsetHeight / 100}px`);
    probe.remove();
    root.setAttribute('data-typing', '');
    locked = true;
  };

  const release = () => {
    if (active()) return;
    root.style.removeProperty('--svh');
    root.removeAttribute('data-typing');
    locked = false;
  };

  /* gulir hanya bila kolom tidak terlihat penuh di area di atas keyboard */
  const reveal = () => {
    const field = active();
    if (!field) return;
    const view = window.visualViewport;
    const top = view?.offsetTop ?? 0;
    const height = view?.height ?? window.innerHeight;
    const rect = field.getBoundingClientRect();
    if (rect.top >= top + 8 && rect.bottom <= top + height - 8) return;
    window.scrollBy({ top: rect.top + rect.height / 2 - (top + height / 2), behavior: 'instant' });
  };

  const queue = (ms) => {
    window.clearTimeout(revealTimer);
    revealTimer = window.setTimeout(reveal, ms);
  };

  document.addEventListener('focusin', (e) => {
    if (!e.target.matches(FIELDS)) return;
    window.clearTimeout(releaseTimer);
    lock();
    queue(350); // setelah keyboard selesai muncul
  });
  document.addEventListener('focusout', (e) => {
    if (!e.target.matches(FIELDS)) return;
    window.clearTimeout(releaseTimer);
    releaseTimer = window.setTimeout(release, 800); // beri waktu tombol "Kirim" tertekan
  });

  /* hanya saat tinggi layar berubah, bukan saat tamu menggulir sendiri */
  const resized = () => locked && queue(120);
  window.addEventListener('resize', resized);
  window.visualViewport?.addEventListener('resize', resized);
}
