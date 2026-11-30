/* Hitung mundur, kalender .ics, salin teks, dan peta lokasi */
import { invitation } from '../config/invitation';
import { $, $$, showToast, copyText } from './lib.js';

/* lapisan penahan agar guliran tidak tersangkut di peta */
function initMap() {
  const frame = $('#map-frame');
  const shield = $('#map-shield');
  if (!frame || !shield) return;
  shield.addEventListener('click', () => {
    shield.hidden = true;
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) shield.hidden = false;
    }).observe(frame);
  }
}

function initCountdown() {
  const box = $('#countdown');
  if (!box) return;
  const target = new Date(box.dataset.target).getTime();
  const cells = ['days', 'hours', 'minutes', 'seconds'].map((k) => $(`[data-cd="${k}"]`, box));
  let timer = 0;
  const tick = () => {
    const diff = target - Date.now();
    if (diff <= 0) {
      box.hidden = true;
      $('#countdown-done').hidden = false;
      window.clearInterval(timer);
      return;
    }
    const s = Math.floor(diff / 1000);
    [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].forEach((v, i) => {
      cells[i].textContent = String(v).padStart(2, '0');
    });
    box.setAttribute('aria-label', `${Math.floor(s / 86400)} hari menuju akad`);
  };
  timer = window.setInterval(tick, 1000);
  tick();
}

const icsEscape = (str) =>
  String(str).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsDate = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function initCalendar() {
  $('#btn-ics')?.addEventListener('click', () => {
    const { couple, event, maps } = invitation;
    const names = `${couple.bride.name} & ${couple.groom.name}`;
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//Undangan ${icsEscape(names)}//ID`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    event.moments.forEach((m) => {
      const end = m.end ?? new Date(new Date(m.start).getTime() + 2 * 3600 * 1000).toISOString();
      lines.push(
        'BEGIN:VEVENT',
        `UID:${m.id}-${icsDate(m.start)}@undangan`,
        `DTSTAMP:${icsDate(new Date().toISOString())}`,
        `DTSTART:${icsDate(m.start)}`,
        `DTEND:${icsDate(end)}`,
        `SUMMARY:${icsEscape(`${m.label} — ${names}`)}`,
        `LOCATION:${icsEscape(`${m.venue}, ${m.address}`)}`,
        `DESCRIPTION:${icsEscape(`Undangan pernikahan ${names}. Peta: ${maps.url}`)}`,
        'BEGIN:VALARM',
        'TRIGGER:-P1D',
        'ACTION:DISPLAY',
        `DESCRIPTION:${icsEscape(`${m.label} ${names} besok`)}`,
        'END:VALARM',
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `undangan-${couple.bride.name}-${couple.groom.name}.ics`.toLowerCase(),
    });
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('File kalender diunduh');
  });
}

function initCopy() {
  $$('[data-copy]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      try {
        await copyText(btn.dataset.copy);
        showToast(btn.dataset.copyMsg || 'Berhasil disalin');
      } catch {
        showToast('Gagal menyalin, coba salin manual');
      }
    })
  );
}

export function initEvent() {
  initCountdown();
  initCalendar();
  initCopy();
  initMap();
}
