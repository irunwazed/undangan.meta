// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

/* Supabase: terima nama PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY
   maupun SUPABASE_URL / SUPABASE_KEY (dari .env atau environment hosting) */
const env = loadEnv(process.env.NODE_ENV || 'production', process.cwd(), '');
const supabaseUrl = env.PUBLIC_SUPABASE_URL || env.SUPABASE_URL || '';
const supabaseKey = env.PUBLIC_SUPABASE_ANON_KEY || env.SUPABASE_KEY || '';

/* key ini ikut terkirim ke browser tamu, jadi secret key harus ditolak */
const role = () => {
  try {
    return JSON.parse(Buffer.from(supabaseKey.split('.')[1], 'base64url').toString()).role;
  } catch {
    return '';
  }
};
if (supabaseKey.startsWith('sb_secret_') || role() === 'service_role') {
  throw new Error('SUPABASE_KEY berisi secret/service_role key. Gunakan anon atau publishable key.');
}

// https://astro.build/config
export default defineConfig({
  output: 'static',
  /* URL diisi otomatis oleh Netlify dengan alamat utama situs */
  site: env.URL || 'http://localhost:4321',
  vite: {
    define: {
      'import.meta.env.PUBLIC_SUPABASE_URL': JSON.stringify(supabaseUrl),
      'import.meta.env.PUBLIC_SUPABASE_ANON_KEY': JSON.stringify(supabaseKey),
    },
  },
});
