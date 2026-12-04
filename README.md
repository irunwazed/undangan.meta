# Undangan Pernikahan Digital — Meta & Ridho

Undangan pernikahan digital bertema **elegan** bernuansa **suku Rejang, Bengkulu** (wine + ivory, Rafflesia & pucuk rebung),
dibangun dengan **Astro** — statis, siap di-hosting gratis, dengan **Supabase** untuk ucapan & RSVP.

## ✨ Fitur

- **Sampul berlapis** — lapisan parallax mengikuti kursor, cahaya berkedip,
  **Rafflesia yang garisnya menggambar dirinya sendiri**, motif pucuk rebung, debu melayang,
  amplop 3D dengan segel berdenyut + animasi buka
- **Personalisasi tamu** — `?to=Nama%20Tamu` tampil sebagai "Kepada Yth. …"
- **Kisah Kami** — section bergaya film: gulir untuk menonton adegan
  (siang → hujan → malam → perayaan) dengan animasi hujan, bintang berkedip,
  konfeti & hati melayang, plus tombol **Putar Kisah** (auto-scroll)
- Profil mempelai (foto / placeholder monogram)
- Kartu **Akad Nikah & Resepsi** + **hitung mundur**
- **Simpan ke Kalender** (file `.ics`, mencakup semua acara)
- **Galeri foto** dengan lightbox (keyboard: ← → Esc)
- **Lokasi** — peta embed + tombol Google Maps + salin alamat
- **Wedding Gift** — rekening dengan tombol salin
- **Ucapan & Doa** — buku tamu bersama (Supabase) dengan balasan dan
  **reaksi emoji**
- **Konfirmasi kehadiran** dikirim bersama ucapan, tersimpan di Supabase + **hujan konfeti** saat terkirim
- **Penghuni kecil** — kupu-kupu 🦋 yang beterbangan, bisa disentuh, dan datang saat bunga ditekan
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

## 🗄️ Menyambungkan Supabase (ucapan & RSVP)

1. Buat proyek gratis di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, tempel seluruh isi `supabase/schema.sql`, lalu **Run**.
3. Salin `.env.example` menjadi `.env`, isi `PUBLIC_SUPABASE_URL` (Project URL) dan
   `PUBLIC_SUPABASE_ANON_KEY` (anon / publishable key) dari **Project Settings → API**.
4. Jalankan ulang `npm run dev`.
5. Di hosting, pasang dua variabel yang sama pada pengaturan *environment variables*,
   lalu build ulang (nilainya ditanam saat build).

Nama `SUPABASE_URL` dan `SUPABASE_KEY` juga diterima.
Key tersebut memang terlihat di browser. Jangan pernah memakai `service_role` /
secret key atau kata sandi database di `.env` ini.

Mengelola data lewat **Table Editor**:

| Keperluan | Cara |
| --- | --- |
| Menyembunyikan ucapan | Tabel `messages`, ubah `hidden` menjadi `true` |
| Menghapus ucapan | Hapus barisnya (balasan & reaksi ikut terhapus) |
| Melihat kehadiran | Tabel `rsvps` (kolom `status`: hadir / ragu / tidak; satu perangkat = satu jawaban) |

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
| Gambar preview link (OG) | Isi `meta.ogImage` dengan gambar 1200×630 (di bawah 300 KB). Tanggal di gambar **tidak** ikut berubah otomatis. |

## 🌐 Hosting

Hasil `npm run build` ada di folder `dist/` — murni statis, bisa langsung di-upload ke
Netlify, Vercel, GitHub Pages, Cloudflare Pages, atau hosting apa pun.

Contoh (Netlify): build command `npm run build`, publish directory `dist`.

### Tombol bagikan dan gambar Story/Feed

- `/buat`: tiap tamu punya tombol WhatsApp, Facebook, dan Salin undangan IG. Untuk dua yang
  terakhir pesan disalin otomatis, tinggal ditempel.
- Salin undangan IG: kirim `feed.jpg` ke DM sebagai foto (di HP lewat menu bagikan, di komputer
  diunduh), lalu tempel teks berisi link sebagai chat berikutnya.
- Penutup undangan: tamu bisa membagikan link umum (tanpa nama) ke Facebook atau Instagram,
  atau mengambil gambar Story.
- Gambar unggahan ada di `public/images/share/` (`story.jpg` 1080×1920, `feed.jpg` 1080×1350).
  Nama dan tanggal pada gambar **tidak** ikut berubah otomatis.

### Preview link di WhatsApp, Facebook, dan Instagram

- Alamat gambar preview otomatis benar bila dibangun di Netlify (memakai variabel `URL`).
  Di hosting lain, pasang variabel `URL=https://domain-anda.com` sebelum build.
- Setelah deploy, tempel link di [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
  lalu tekan **Scrape Again** agar preview lama diganti.
- `og:url` diisi halaman utama saat build, lalu ditambah `?to=Nama` oleh Netlify Edge Function
  (`netlify/edge-functions/og-url.ts`). Di hosting selain Netlify, og:url tetap halaman utama.
- Instagram memakai cache Meta per link: setelah deploy, uji dengan link `?to=` yang belum pernah dikirim.
- DM Instagram bisa tidak menampilkan preview link walau tag di situs sudah benar. Link di caption tidak bisa diklik,
  dan stiker link di Story tidak menampilkan gambar.

## 📤 Membagikan Link dengan Nama Tamu

Buka halaman **`/buat`** (mis. `https://domain-anda.com/buat`), isi nama tamu satu per
baris, lalu tekan **Kirim WhatsApp**. Isi pesan bisa diedit. Halaman ini tidak
ditautkan dari undangan, tetapi tidak berkata sandi.

Link juga bisa ditulis manual:

```
https://domain-anda.com/?to=Budi%20Santoso
```

Nama akan tampil di sampul sebagai "Kepada Yth. Budi Santoso" dan otomatis
mengisi kolom nama pada form kehadiran & ucapan.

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

