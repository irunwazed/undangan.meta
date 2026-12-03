/* Pembuat link & pesan undangan per tamu (fungsi murni, tanpa DOM) */
export const NAME_MAX = 60; // sama dengan batas guestName di lib.js

/* potong tanpa membelah emoji, supaya encodeURIComponent tidak gagal */
function truncate(text) {
  let out = '';
  for (const char of text) {
    if (out.length + char.length > NAME_MAX) break;
    out += char;
  }
  return out.trim();
}

/* satu nama per baris; baris kosong & nama kembar dibuang */
export function parseNames(text) {
  const names = text.split(/\r?\n/).map((line) => truncate(line.replace(/\s+/g, ' ').trim()));
  return [...new Set(names.filter(Boolean))];
}

/* tanda baca ikut di-encode: WhatsApp memotong link yang berakhir "." atau ")" */
const encodeName = (name) =>
  encodeURIComponent(name).replace(/[.!'()*_~]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

export const guestLink = (origin, name) => `${origin}/?to=${encodeName(name)}`;

export function guestMessage(template, name, link) {
  const text = template.includes('{link}') ? template : `${template.trimEnd()}\n\n{link}`;
  return text.replace(/\{(nama|link)\}/g, (_, key) => (key === 'nama' ? name : link));
}

export const whatsappUrl = (message) => `https://wa.me/?text=${encodeURIComponent(message)}`;

/* Facebook hanya menerima link; Instagram tidak punya tautan kirim, hanya bisa dibuka */
export const facebookUrl = (link) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`;
export const INSTAGRAM = 'https://www.instagram.com/';
export const INSTAGRAM_DM = 'https://www.instagram.com/direct/inbox/';
