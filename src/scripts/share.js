/* Bagikan ke Facebook & Instagram: tombol di penutup undangan dan gambar siap unggah */
import { $, copyText, showToast, touchDevice } from './lib.js';
import { facebookUrl, INSTAGRAM, INSTAGRAM_DM } from './guestlink.js';

export const STORY_IMAGE = '/images/share/story.jpg';
export const FEED_IMAGE = '/images/share/feed.jpg';

const files = new Map();
const fileName = (url) => `undangan-${url.split('/').pop()}`;

/* gambar diambil lebih dulu: iOS menolak menu bagikan bila jedanya terlalu lama */
export function prepareImage(url) {
  if (!files.has(url)) {
    files.set(
      url,
      fetch(url)
        .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(res.status))))
        .then((blob) => new File([blob], fileName(url), { type: 'image/jpeg' }))
        .catch(() => {
          files.delete(url);
          return null;
        })
    );
  }
  return files.get(url);
}

export function downloadImage(url) {
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName(url);
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* lewat menu bagikan HP (Instagram muncul di sana); kalau tidak bisa, gambar diunduh */
export async function shareImage(url) {
  const file = await prepareImage(url);
  if (file && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
    }
  }
  downloadImage(url);
  return 'downloaded';
}

/* DM Instagram tidak bisa diandalkan menampilkan preview link, jadi undangan dikirim
   dua langkah: gambar sebagai foto, lalu teks berisi link yang sudah tersalin */
export async function shareToDm(message) {
  const copied = copyText(message).then(
    () => true,
    () => false
  );
  let result = 'downloaded';
  if (touchDevice) {
    result = await shareImage(FEED_IMAGE);
    if (result === 'cancelled') return;
  } else {
    /* dibuka sebelum menunggu apa pun agar tidak diblokir */
    downloadImage(FEED_IMAGE);
    window.open(INSTAGRAM_DM, '_blank', 'noopener');
  }
  if (!(await copied)) showToast('Teks undangan gagal disalin');
  else if (result === 'shared') showToast('Teks tersalin, tempel di chat setelah gambar');
  else showToast('Gambar diunduh. Kirim di DM, lalu tempel teksnya');
}

/* tombol "Bagikan undangan" di penutup: selalu link umum, tanpa nama tamu */
export function initShare() {
  const box = $('#share');
  if (!box) return;
  const link = `${window.location.origin}/`;
  $('#share-fb').href = facebookUrl(link);

  if (touchDevice && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      prepareImage(FEED_IMAGE);
      prepareImage(STORY_IMAGE);
    });
    seen.observe(box);
  }

  const igButton = $('#share-ig');
  igButton.addEventListener('click', () => shareToDm(`${igButton.dataset.title}

${link}`));

  $('#share-story').addEventListener('click', async () => {
    if (!touchDevice) {
      /* komputer: unduh gambar lalu buka Instagram (dibuka segera agar tidak diblokir) */
      downloadImage(STORY_IMAGE);
      window.open(INSTAGRAM, '_blank', 'noopener');
    } else if ((await shareImage(STORY_IMAGE)) !== 'downloaded') {
      return;
    }
    showToast('Gambar diunduh, unggah di Instagram');
  });
}
