# Undangan Pernikahan Digital — Meta & Ridho

Undangan pernikahan digital bertema **elegan** (ivory + emas, ornamen kawung & kayon),
dibangun dengan **Astro** — statis, tanpa server, siap di-hosting gratis.

## ✨ Fitur

- **Sampul kelir wayang** — lapisan parallax mengikuti kursor, blencong (cahaya) berkedip,
  **kayon yang garisnya menggambar dirinya sendiri**, medan kawung, debu melayang,
  amplop 3D dengan segel berdenyut + animasi buka
- **Personalisasi tamu** — `?to=Nama%20Tamu` tampil sebagai "Kepada Yth. …"
- **Lampahan · Kisah Kami** — section bergaya film: gulir untuk menonton adegan
  (siang → hujan → malam → perayaan) dengan animasi hujan, bintang berkedip,
  konfeti & hati melayang, plus tombol **Putar Kisah** (auto-scroll)
- Profil mempelai (foto / placeholder monogram)
- Kartu **Akad Nikah & Resepsi** + **hitung mundur**
- **Simpan ke Kalender** (file `.ics`, mencakup semua acara)
- **Galeri foto** dengan lightbox (keyboard: ← → Esc)
- **Lokasi** — peta embed + tombol Google Maps + salin alamat
- **Wedding Gift** — rekening dengan tombol salin
- **Ucapan & Doa** — buku tamu localStorage dengan **chip reaksi emoji**
  (😄 🤲 😮, terhitung otomatis dari isi pesan)
- **Konfirmasi kehadiran (RSVP)** + **hujan konfeti** saat terkirim
- **Penghuni kecil** — kupu-kupu 🦋 (melayang, sayap mengepak) & kepik 🐞
  yang berkeliaran dan bisa di-klik untuk disapa
- **Musik latar** dengan tombol play/pause
- Animasi reveal saat scroll, `prefers-reduced-motion` dihormati

> Catatan: tidak memakai React — seluruh animasi berupa CSS/JS murni di atas Astro
> sehingga hasil akhirnya kecil dan cepat.

## 🚀 Menjalankan

```bash
npm install
npm run dev      # preview di http://localhost:4321
npm run build    # build statis ke folder dist/
npm run preview  # preview hasil build
```

## ✏️ Mengubah Isi Undangan

**Semua isi ada di satu file: `src/config/invitation.ts`** — nama, tanggal, jam,
alamat, rekening, cerita, galeri, kutipan, musik, dan lainnya.

Catatan penting:

| Hal | Cara |
| --- | --- |
| Tanggal & jam | Format ISO: `"2027-02-20T08:00:00+07:00"`. Teks hari/tanggal **otomatis** dihitung (tidak mungkin salah hari). |
| Foto mempelai | Taruh file di `public/images/`, lalu isi `photo: "/images/meta.jpg"`. Jika `null`, tampil placeholder monogram elegan. |
| Galeri | Sama — isi `src: "/images/prewed-1.jpg"`, atau `null` untuk placeholder. |
| Peta | Google Maps → Share → Embed, salin URL-nya ke `maps.embed`, dan link di `maps.url`. |
| Musik | Taruh file **"Memori Baik — Sheila On 7"** di `public/music/latar.mp3` (atau ubah `music.src`). Jika tidak ada, tombol musik otomatis disembunyikan. |
| Gambar preview link (OG) | Isi `meta.ogImage` dengan URL gambar 1200×630. |

## 🌐 Hosting

Hasil `npm run build` ada di folder `dist/` — murni statis, bisa langsung di-upload ke
Netlify, Vercel, GitHub Pages, Cloudflare Pages, atau hosting apa pun.

Contoh (Netlify): build command `npm run build`, publish directory `dist`.

## 📤 Membagikan Link dengan Nama Tamu

```
https://domain-anda.com/?to=Budi%20Santoso
```

Nama akan tampil di sampul sebagai "Kepada Yth. Budi Santoso" dan otomatis
mengisi kolom nama pada form RSVP & ucapan.

## 📂 Struktur

```
src/
├── config/invitation.ts   ← semua data undangan (EDIT INI)
├── layouts/Layout.astro   ← meta, font, latar berornamen, penghuni kecil
├── pages/index.astro      ← rangkaian section
├── components/            ← Cover, Opening, Couple, Film (kisah bergaya film),
│                            Event, Gallery, Location, Gift, Wishes, Rsvp,
│                            Closing, MusicToggle
├── scripts/main.js        ← interaksi (parallax, mesin film, .ics, salin,
│                            lightbox, reaksi, konfeti, kritter, musik, dll.)
├── styles/global.css      ← design token + seluruh gaya + animasi
└── utils/dates.ts         ← format tanggal bahasa Indonesia (WIB)
```
