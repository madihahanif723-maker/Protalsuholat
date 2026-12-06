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

test('root endpoint identifies the API and links to its health check', async () => {
  assert.deepEqual(await requestApp('/'), {
    status: 200,
    body: {
      message: 'Sahulat API is running',
      health: '/api/health',
    },
  });
});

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

test('development CORS allows the local Vite app to complete preflight requests', async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousClientUrl = process.env.CLIENT_URL;
  process.env.NODE_ENV = 'development';
  delete process.env.CLIENT_URL;

  const server = createServer(createApp());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type',
      },
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    if (previousClientUrl === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = previousClientUrl;
  }
});
