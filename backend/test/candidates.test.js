import assert from 'node:assert/strict';
import { once } from 'node:events';
import { afterEach, beforeEach, test } from 'node:test';
import { createApp } from '../src/app.js';

let server;
let url;

beforeEach(async () => {
  server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = `http://127.0.0.1:${server.address().port}/candidates`;
});

afterEach(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

function post(body) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
}

test('GET returns the initial candidates', async () => {
  const response = await fetch(url);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), [{ id: 1, name: 'Ana' }, { id: 2, name: 'Luis' }]);
});

test('POST trims the name, assigns unique IDs and updates subsequent GET responses', async () => {
  const [first, second] = await Promise.all([
    post(JSON.stringify({ name: '  Sebastián  ' })),
    post(JSON.stringify({ name: 'Lucía' })),
  ]);
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  const created = await Promise.all([first.json(), second.json()]);
  assert.equal(created[0].name, 'Sebastián');
  assert.equal(created[1].name, 'Lucía');
  const response = await fetch(url);
  const candidates = await response.json();
  assert.equal(candidates.length, 4);
  assert.equal(new Set(candidates.map(({ id }) => id)).size, 4);
  for (const candidate of created) {
    assert.deepEqual(candidates.find(({ id }) => id === candidate.id), candidate);
  }
});

for (const payload of [{ name: '' }, { name: '   ' }, { name: 42 }, { name: null }, {}, []]) {
  test(`POST rejects ${JSON.stringify(payload)} without changing the list`, async () => {
    const response = await post(JSON.stringify(payload));
    assert.equal(response.status, 400);
    assert.equal(typeof (await response.json()).message, 'string');
    assert.equal((await (await fetch(url)).json()).length, 2);
  });
}

test('POST reports malformed JSON', async () => {
  const response = await post('{"name":');
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { message: 'El cuerpo debe ser JSON válido.' });
});

test('POST rejects bodies beyond the configured limit', async () => {
  const response = await post(JSON.stringify({ name: 'a'.repeat(8192) }));
  assert.equal(response.status, 413);
  assert.equal(typeof (await response.json()).message, 'string');
});

test('CORS permits the frontend preflight and omits permission for unknown origins', async () => {
  const origin = 'http://localhost:5173';
  const preflight = await fetch(url, {
    method: 'OPTIONS',
    headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
  const other = await fetch(url, { headers: { Origin: 'https://example.org' } });
  assert.equal(other.headers.get('access-control-allow-origin'), null);
});
