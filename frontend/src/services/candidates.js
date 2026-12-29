const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');
const candidatesUrl = `${apiUrl}/candidates`;

export class CandidateApiError extends Error {}

async function request(options = {}) {
  const timeout = AbortSignal.timeout(10000);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  const response = await fetch(candidatesUrl, { ...options, signal });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new CandidateApiError(error?.message || 'El servidor devolvió un error.');
  }

  return response;
}

export async function getCandidates(signal) {
  const response = await request({ signal });
  return response.json();
}

export async function addCandidate(name) {
  await request({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
}
