import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { createApp } from './app.js';

async function requestApp(path) {
  const server = createServer(createApp());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`);
    return { status: response.status, body: await response.json() };
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

test('health endpoint responds with API status', async () => {
  assert.deepEqual(await requestApp('/api/health'), {
    status: 200,
    body: { status: 'ok', app: 'Sahulat API' },
  });
});

test('unknown API routes return a JSON 404', async () => {
  assert.deepEqual(await requestApp('/api/not-a-route'), {
    status: 404,
    body: { message: 'Route not found' },
  });
});
