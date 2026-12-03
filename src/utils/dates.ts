/** Format tanggal & jam dalam bahasa Indonesia (zona waktu WIB). */

const TZ = 'Asia/Jakarta';

function parts(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new Error(`Tanggal tidak valid: ${iso}`);
  return d;
}

/** Ejaan nama hari yang dipakai undangan: "Jum'at" */
export const ejaHari = (teks: string) => teks.replace('Jumat', "Jum'at");

/** "Sabtu, 20 Februari 2027" */
export function formatDateID(iso: string): string {
  return ejaHari(
    new Intl.DateTimeFormat('id-ID', {
      timeZone: TZ,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(parts(iso))
  );
}

/** "08.00 WIB" */
export function formatTimeID(iso: string): string {
  const t = new Intl.DateTimeFormat('id-ID', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(parts(iso))
    .replace(':', '.');
  return `${t} WIB`;
}

/** "13.30 WIB s/d Selesai" (jika tanpa akhir, tapi ada label "Selesai") */
export function formatRangeID(start: string, end?: string, until?: string): string {
  if (!end && until) return `${formatTimeID(start)} s/d ${until}`;
  if (!end) return formatTimeID(start);
  return `${formatTimeID(start)} – ${formatTimeID(end)}`;
}

/** "20 Februari 2027" (tanpa hari) */
export function formatShortID(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: TZ,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parts(iso));
}
