import { readFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';

const { PUBLIC_API_URL, PUBLIC_FRONTEND_ORIGIN, PUBLIC_FRONTEND_URL } = process.env;
const endpoint = new URL('/candidates', PUBLIC_API_URL);
const frontend = PUBLIC_FRONTEND_URL && new URL(PUBLIC_FRONTEND_URL);

if (endpoint.protocol !== 'https:' || !PUBLIC_FRONTEND_ORIGIN?.startsWith('https://')
    || (frontend && frontend.origin !== PUBLIC_FRONTEND_ORIGIN)) {
  throw new Error('La verificación requiere la API y el origen público de Pages por HTTPS.');
}

function request(url, options) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
}

async function verifyApi() {
  const headers = { Origin: PUBLIC_FRONTEND_ORIGIN };
  const response = await request(endpoint, { headers });
  if (!response.ok || response.headers.get('access-control-allow-origin') !== PUBLIC_FRONTEND_ORIGIN) {
    throw new Error('La API todavía no responde al origen de Pages.');
  }

  const candidates = await response.json();
  if (!Array.isArray(candidates) || !candidates.every((candidate) =>
    Number.isInteger(candidate?.id) && typeof candidate.name === 'string')) {
    throw new Error('GET /candidates no devolvió el listado esperado.');
  }

  const preflight = await request(endpoint, {
    method: 'OPTIONS',
    headers: {
      ...headers,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    },
  });
  if (!preflight.ok || preflight.headers.get('access-control-allow-origin') !== PUBLIC_FRONTEND_ORIGIN
      || !preflight.headers.get('access-control-allow-methods')?.split(/,\s*/).includes('POST')
      || !preflight.headers.get('access-control-allow-headers')?.toLowerCase().split(/,\s*/).includes('content-type')) {
    throw new Error('La API todavía no autoriza el envío de JSON desde Pages.');
  }
}

async function verifyPages() {
  const html = await readFile('frontend/dist/index.html', 'utf8');
  const entry = html.match(/<script\b[^>]*\bsrc="([^"]+)"/)?.[1];
  const response = await request(frontend);
  if (!entry || !response.ok || !(await response.text()).includes(`src="${entry}"`)) {
    throw new Error('Pages todavía no sirve la compilación esperada.');
  }
  const bundle = await request(new URL(entry, frontend));
  if (!bundle.ok || !bundle.headers.get('content-type')?.includes('javascript')) {
    throw new Error('Pages todavía no sirve el JavaScript de la aplicación.');
  }
}

for (let attempt = 0; attempt < 8; attempt++) {
  try {
    await verifyApi();
    if (frontend) await verifyPages();
    console.log(frontend ? 'Pages y la API verificados.' : 'API y CORS verificados.');
    break;
  } catch (error) {
    if (attempt === 7) throw new Error('No se pudo verificar el despliegue.', { cause: error });
    await wait(10000);
  }
}
