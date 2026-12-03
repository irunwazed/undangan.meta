/* Koneksi Supabase — isi PUBLIC_SUPABASE_URL & PUBLIC_SUPABASE_ANON_KEY di .env */
import { createClient } from '@supabase/supabase-js';
import { store } from './lib.js';

const url = import.meta.env.PUBLIC_SUPABASE_URL;
const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

const db = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

export const isConnected = Boolean(db);

/* Panggil fungsi database. Melempar Error dengan pesan yang layak ditampilkan ke tamu. */
export async function rpc(fn, args) {
  if (!db) throw new Error('Belum tersambung ke server.');
  const { data, error } = await db.rpc(fn, args);
  if (!error) return data;
  console.error(`Supabase ${fn}:`, error);
  /* P0001 = pesan validasi dari fungsi SQL */
  throw new Error(error.code === 'P0001' ? error.message : 'Gagal terhubung. Coba lagi sebentar.');
}

/* ID acak per perangkat, untuk reaksi & RSVP */
const ID_KEY = 'ur_client_id';
let cachedId = '';

const randomUuid = () => {
  if (crypto.randomUUID) return crypto.randomUUID();
  /* randomUUID tidak ada di halaman non-HTTPS */
  return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16)
  );
};

export function clientId() {
  if (cachedId) return cachedId;
  cachedId = store.get(ID_KEY, '') || randomUuid();
  store.set(ID_KEY, cachedId);
  return cachedId;
}
