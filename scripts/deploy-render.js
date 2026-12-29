import { setTimeout as wait } from 'node:timers/promises';

const { GITHUB_SHA, PUBLIC_API_URL, RENDER_API_KEY, RENDER_SERVICE_ID } = process.env;

if (!RENDER_API_KEY || !/^srv-[a-z0-9]+$/i.test(RENDER_SERVICE_ID ?? '')
    || !/^[a-f0-9]{40}$/.test(GITHUB_SHA ?? '')) {
  throw new Error('Configura RENDER_API_KEY y RENDER_SERVICE_ID antes de desplegar desde GitHub Actions.');
}

const serviceUrl = `https://api.render.com/v1/services/${RENDER_SERVICE_ID}`;

async function requestRender(url, options) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${RENDER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Render respondió HTTP ${response.status}.`);
  return response.json();
}

const service = await requestRender(serviceUrl);
if (service.type !== 'web_service' || service.serviceDetails?.plan !== 'free'
    || service.branch !== 'main' || service.autoDeployTrigger !== 'off') {
  throw new Error('Render debe tener un servicio Web Free, enlazado a main y con Auto-Deploy en Off.');
}
if (PUBLIC_API_URL?.replace(/\/$/, '') !== service.serviceDetails.url?.replace(/\/$/, '')) {
  throw new Error('PUBLIC_API_URL debe coincidir con la URL pública del servicio Render.');
}

const deploy = await requestRender(`${serviceUrl}/deploys`, {
  method: 'POST',
  body: JSON.stringify({ commitId: GITHUB_SHA }),
});
if (!/^dep-[a-z0-9]+$/i.test(deploy.id ?? '')) {
  throw new Error('Render no devolvió un identificador de despliegue válido.');
}

const pending = new Set(['created', 'queued', 'build_in_progress', 'pre_deploy_in_progress', 'update_in_progress']);
for (let attempt = 0; attempt < 48; attempt++) {
  const { status, commit } = await requestRender(`${serviceUrl}/deploys/${deploy.id}`);
  if (status === 'live') {
    if (commit?.id !== GITHUB_SHA) throw new Error('Render publicó una revisión diferente a la validada.');
    console.log('Render confirmó que el commit validado está activo.');
    break;
  }
  if (!pending.has(status)) throw new Error('Render terminó el despliegue sin publicar el commit.');
  if (attempt === 47) throw new Error('Render no activó el commit dentro del tiempo de verificación.');
  await wait(10000);
}
