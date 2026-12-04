/* og:url di HTML statis selalu halaman utama. Di sini ditambah ?to= dari link yang dibuka,
   supaya Instagram punya og:url dan Facebook tetap membuka link dengan nama tamu */
import type { Config, Context } from 'https://edge.netlify.com';

const OG_URL = /(<meta property="og:url" content=")([^"]*)(")/;
const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export default async (request: Request, context: Context) => {
  const response = await context.next();
  /* nilai ?to= dipakai apa adanya (tanpa decode) agar sama persis dengan link yang dikirim */
  const to = new URL(request.url).search.match(/[?&]to=([^&]*)/)?.[1];
  if (!to || !response.headers.get('content-type')?.includes('text/html')) return response;
  try {
    const html = await response.text();
    const out = html.replace(OG_URL, (_, start, home, end) => `${start}${home}?to=${escapeAttr(to)}${end}`);
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.delete('etag');
    return new Response(out, { status: response.status, headers });
  } catch {
    return context.next();
  }
};

export const config: Config = { path: '/' };
