/* Titik masuk skrip undangan */
import { $$, guestName } from './lib.js';
import { initAudio } from './audio.js';
import { initCover } from './cover.js';
import { initReveal } from './reveal.js';
import { initEvent } from './event.js';
import { initGuestbook } from './guestbook.js';
import { initFilm } from './film.js';
import { initTour } from './tour.js';
import { initCritters } from './critters.js';
import { initTyping } from './typing.js';
import { initShare } from './share.js';

/* Personalisasi tamu — ?to=Nama%20Tamu */
if (guestName) {
  $$('[data-guest]').forEach((el) => {
    el.textContent = guestName;
  });
}

initAudio();
initEvent();
initGuestbook();
initFilm();
initTyping();
initShare();

/* dijalankan setelah amplop dibuka */
initCover(() => {
  initReveal();
  initTour();
  initCritters();
});
