/**
 * Foto mempelai.
 * Simpan foto di public/images/ dengan nama `meta.*` atau `ridho.*`
 * (jpg, jpeg, png, webp) — otomatis menggantikan gambar default.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG'];

export function resolvePhoto(baseName: string, fallback: string, custom?: string | null) {
  if (custom) return { src: custom, isDefault: false };
  for (const ext of EXTENSIONS) {
    const file = join(process.cwd(), 'public', 'images', `${baseName}.${ext}`);
    if (existsSync(file)) return { src: `/images/${baseName}.${ext}`, isDefault: false };
  }
  return { src: fallback, isDefault: true };
}

/** true jika file di folder public/ tersedia */
export function publicFileExists(path: string) {
  return existsSync(join(process.cwd(), 'public', path.replace(/^\//, '')));
}
