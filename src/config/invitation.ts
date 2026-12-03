/**
 * ============================================================================
 *  KONFIGURASI UNDANGAN — Meta Fransiska & Ridho Permadi
 * ============================================================================
 *  Semua isi undangan ada di file ini. Ubah nilai-nilai di bawah lalu jalankan
 *  `npm run build` (atau biarkan `npm run dev` berjalan, halaman akan refresh
 *  otomatis).
 *
 *  Tips:
 *  - Tanggal ditulis dalam format ISO: "2027-01-01T13:30:00+07:00" (WIB).
 *    Teks hari/tanggal otomatis dihitung dari tanggal ini, jadi tidak perlu
 *    ditulis manual dan tidak mungkin salah hari.
 *  - Foto: simpan sebagai public/images/meta.jpg dan public/images/ridho.jpg
 *    (otomatis menggantikan gambar default). Lihat public/images/README.txt.
 *  - Musik: taruh file mp3 "Memori Baik" di `public/music/latar.mp3`.
 *    Jika file tidak ada, tombol musik otomatis disembunyikan.
 */

export interface Person {
  /** Nama panggilan (tampil besar) */
  name: string;
  /** Nama lengkap (tampil di profil) */
  fullName: string;
  /** "Putri pertama dari …" / "Putra kedua dari …" */
  desc: string;
  /** Nama ayah (tanpa gelar) */
  father: string;
  /** Nama ibu */
  mother: string;
  /** Path foto di folder public/, atau null untuk placeholder monogram */
  photo: string | null;
  /** Username Instagram (opsional, tanpa @) */
  instagram?: string;
}

export interface Moment {
  id: string;
  label: string;
  /** Tanggal & jam mulai (format ISO dengan zona waktu) */
  start: string;
  /** Tanggal & jam selesai (opsional) */
  end?: string;
  /** Jika acara "s/d selesai", tulis "Selesai" — tampil "13.30 WIB s/d Selesai" */
  until?: string;
  /** Nama tempat */
  venue: string;
  /** Alamat lengkap */
  address: string;
  /** Catatan tambahan */
  note?: string;
}

export interface StoryItem {
  /** Tahun / periode, mis. "2013" atau "April 2019" */
  when: string;
  title: string;
  text: string;
}

export interface GiftAccount {
  bank: string;
  number: string;
  holder: string;
}

export interface GiftShipping {
  name: string;
  address: string;
}

export const invitation = {
  /* ------------------------------------------------------------------ */
  /*  META HALAMAN (judul tab & preview link WhatsApp/OG)                */
  /* ------------------------------------------------------------------ */
  meta: {
    title: 'Undangan Pernikahan Meta & Ridho',
    description:
      'Dengan penuh kebahagiaan, kami mengundang Anda untuk hadir dan memberikan doa restu di hari pernikahan Meta Fransiska & Ridho Permadi.',
    themeColor: '#FDF7F5',
    /** Path gambar preview (1200x630), atau '' jika belum ada.
        Bila gambarnya diganti, pakai nama berkas baru agar tidak tertahan cache Facebook/WhatsApp */
    ogImage: '/images/og-v2.jpg',
  },

  /* ------------------------------------------------------------------ */
  /*  MEMPELAI                                                           */
  /* ------------------------------------------------------------------ */
  couple: {
    /** Monogram yang tampil di sampul amplop */
    monogram: 'M & R',
    bride: {
      name: 'Meta',
      fullName: 'Meta Fransiska',
      desc: 'Putri pertama dari',
      father: 'Bapak Muslim',
      mother: 'Ibu Ewi',
      photo: null,
      instagram: '',
    } as Person,
    groom: {
      name: 'Ridho',
      fullName: 'Ridho Permadi',
      desc: 'Putra kedua dari',
      father: 'Bapak Supriyadi',
      mother: 'Ibu Endah',
      photo: null,
      instagram: '',
    } as Person,
  },

  /* ------------------------------------------------------------------ */
  /*  SENTUHAN TEMA REJANG (Bengkulu)                                    */
  /* ------------------------------------------------------------------ */
  theme: {
    /** "Meta" & "Ridho" dalam aksara Rejang (Kaganga) */
    aksara: '\uA938\uA949\uA933 \uA95F \uA93D\uA947\uA934\uA94B',
    /** Kota yang tampil tegak di sisi halaman depan */
    city: 'Rejang Lebong · Bengkulu',
    /** Nomor pada karcis */
    ticketNo: '0101',
    proverb: {
      text: 'Cinta tumbuh karena terbiasa.',
      /** Keterangan di bawah kalimat (boleh dikosongkan) */
      meaning: '',
    },
    /** Kalimat janji di bawah kisah */
    vow: 'Dari teman sebangku, menjadi teman seumur hidup.',
  },

  /* ------------------------------------------------------------------ */
  /*  PEMBUKAAN (salam, kutipan, ayat)                                   */
  /* ------------------------------------------------------------------ */
  opening: {
    salam: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
    intro:
      'Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir memberikan doa restu pada acara pernikahan kami:',
    verse: {
      arabic:
        'وَمِنْ اٰيٰتِهٖٓ اَنْ خَلَقَ لَكُمْ مِّنْ اَنْفُسِكُمْ اَزْوَاجًا لِّتَسْكُنُوْٓا اِلَيْهَا وَجَعَلَ بَيْنَكُمْ مَّوَدَّةً وَّرَحْمَةً',
      translation:
        '“Dan di antara tanda-tanda kekuasaan-Nya diciptakan-Nya untukmu pasangan hidup dari jenismu sendiri, supaya kamu mendapat ketenangan hati dan dijadikan-Nya kasih sayang di antara kamu.”',
      source: 'QS. Ar-Rum: 21',
    },
  },

  /* ------------------------------------------------------------------ */
  /*  ACARA — tanggal, jam, tempat                                       */
  /* ------------------------------------------------------------------ */
  event: {
    /** Acara utama untuk hitung mundur (biasanya akad) */
    countdownTo: 'akad',
    moments: [
      {
        id: 'akad',
        label: 'Akad Nikah',
        start: '2027-01-01T13:30:00+07:00',
        until: 'Selesai',
        venue: 'Kediaman Mempelai Wanita',
        address: 'Jl. Padat Karya Gg. Kantor Lurah, Kel. Kesambe Baru, Kec. Curup Timur, Kab. Rejang Lebong',
        note: 'Mohon hadir 15 menit sebelum acara dimulai',
      },
      {
        id: 'resepsi',
        label: 'Resepsi',
        start: '2027-01-02T10:00:00+07:00',
        until: 'Selesai',
        venue: 'Kediaman Mempelai Wanita',
        address: 'Jl. Padat Karya Gg. Kantor Lurah, Kel. Kesambe Baru, Kec. Curup Timur, Kab. Rejang Lebong',
        note: 'Ramah tamah & jamuan bersama keluarga',
      },
    ] as Moment[],
  },

  /* ------------------------------------------------------------------ */
  /*  LOKASI & PETA                                                      */
  /* ------------------------------------------------------------------ */
  maps: {
    /** Link yang terbuka saat tombol "Buka di Google Maps" ditekan */
    url: 'https://maps.app.goo.gl/yu4pSa7P9fRDDpKr5',
    /** Embed peta (iframe) — koordinat dari link di atas */
    embed: 'https://maps.google.com/maps?q=-3.4584592,102.5462926&z=16&output=embed',
    /** Petunjuk / patokan lokasi */
    hint: 'Depan kontrakan Biade — kediaman mempelai wanita.',
  },

  /* ------------------------------------------------------------------ */
  /*  KISAH KAMI (adegan film) — 1 item = 1 adegan                       */
  /* ------------------------------------------------------------------ */
  story: [
    {
      when: '2013',
      title: 'Pertemuan Pertama',
      text: 'Kami pertama bertemu di SMA, pertengahan tahun 2013. Sempat menjadi teman sebangku di kelas 2 SMA (2014–2015), hingga akhirnya menjadi sahabat dari masa SMA hingga masa perkuliahan.',
    },
    {
      when: '2013 – 2019',
      title: 'Sahabat, Lalu Dekat',
      text: 'Persahabatan kami berlanjut sampai masa perkuliahan, hingga suatu waktu kami sempat berjarak karena kesibukan masing-masing. Dalam satu kesempatan kami akrab kembali, dan perlahan-lahan mulai dekat lebih dari sekadar sahabat.',
    },
    {
      when: 'April 2019',
      title: 'Backstreet',
      text: 'Kami memutuskan untuk berpacaran secara backstreet pada April 2019. Namun akhirnya ketahuan juga oleh sahabat-sahabat yang lain beserta seluruh keluarga.',
    },
    {
      when: '2019 – 2026',
      title: 'Bertahan Tujuh Tahun',
      text: 'Hubungan kami tidak luput dari permasalahan. Namun begitu, hubungan kami bertahan kurang lebih tujuh tahun — dari tahun 2019 hingga saat ini dan seterusnya.',
    },
    {
      when: '13 November 2026',
      title: 'Lamaran',
      text: 'Sampai akhirnya kami memutuskan untuk memiliki hubungan yang lebih serius. Kami pun melaksanakan lamaran pada tanggal 13 November 2026.',
    },
    {
      when: '01 Januari 2027',
      title: 'Hari Bahagia',
      text: 'Dengan restu kedua keluarga, kami melangkah pelan, pasti, dan bersama melaksanakan pernikahan pada 01 Januari 2027.',
    },
  ] as StoryItem[],

  /* ------------------------------------------------------------------ */
  /*  WEDDING GIFT (amplop digital + alamat kirim kado)                   */
  /* ------------------------------------------------------------------ */
  gift: {
    enabled: true,
    intro:
      'Doa restu Anda adalah karunia yang sangat berarti bagi kami. Namun jika memberi adalah tanda kasih, Anda dapat mengirimkan hadiah secara cashless kepada kami.',
    accounts: [
      { bank: 'Bank BCA', number: '1890686041', holder: 'Meta Fransiska' },
      { bank: 'Bank BRI', number: '562401017034538', holder: 'Meta Fransiska' },
      { bank: 'Bank BNI', number: '2014227489', holder: 'Ridho Permadi' },
    ] as GiftAccount[],
    /** Alamat pengiriman kado (opsional) */
    shipping: {
      name: 'Meta Fransiska',
      address:
        'Jl. Padat Karya Gg. Kantor Lurah (Depan kontrakan Biade), Kel. Kesambe Baru, Kec. Curup Timur, Kab. Rejang Lebong, Bengkulu 39125',
    } as GiftShipping,
  },

  /* ------------------------------------------------------------------ */
  /*  MUSIK LATAR                                                        */
  /* ------------------------------------------------------------------ */
  music: {
    /** Taruh file "Memori Baik" di public/music/latar.mp3 */
    src: '/music/latar.mp3',
    /** Judul lagu (tampil di tooltip tombol musik) */
    title: 'Memori Baik — Sheila On 7',
    /** Mulai otomatis setelah tombol "Buka Undangan" ditekan */
    autoplay: true,
    /** Bagian ref (menit:detik) yang diputar saat cerita Kisah Kami berjalan */
    ref: { start: '2:55', end: '4:16' },
  },

  /* ------------------------------------------------------------------ */
  /*  PENUTUP                                                            */
  /* ------------------------------------------------------------------ */
  closing: {
    thanks:
      'Merupakan suatu kebahagiaan dan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu.',
    greeting: 'Sampai jumpa di hari bahagia kami',
    signature: 'Kami yang berbahagia,',
    /** Nama keluarga yang menandatangani penutup */
    family: 'Meta & Ridho',
  },

  /* ------------------------------------------------------------------ */
  /*  UCAPAN KUPU-KUPU (muncul saat kupu-kupu disentuh)                   */
  /* ------------------------------------------------------------------ */
  /** Buat pendek saja (sekitar 22 huruf) agar muat di balon ucapan */
  critterWords: [
    'hai!',
    'halo!',
    'apa kabar?',
    '♥',
    'selamat ya!',
    'barakallah',
    'semoga sakinah',
    'mawaddah wa rahmah',
    'bahagia selalu',
    'langgeng ya!',
    'sampai kakek-nenek',
    'aamiin 🤲',
    'rezekinya lancar',
    'datang ya!',
    'ditunggu ya!',
    'jangan lupa hadir',
    'doain kami ya',
    'sudah isi ucapan?',
    'lihat ceritanya yuk',
    'makan yang kenyang ya',
    'dandan yang cakep ya',
    'cieee…',
    'geli ah!',
    'ups, ketahuan!',
    'jangan dipencet 😆',
    'aku terbang dulu ya',
    'tekan bunganya deh',
    'sah! sah! 🎉',
    'Meta ♥ Ridho',
  ],
};

export type InvitationConfig = typeof invitation;
