import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { createApp } from './app.js';

async function requestApp(path, options) {
  const server = createServer(createApp());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, options);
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

test('registration API validates requests before attempting database writes', async () => {
  assert.deepEqual(await requestApp('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  }), {
    status: 400,
    body: { message: 'All fields are required' },
  });
});

test('public registration cannot grant management roles', async () => {
  assert.deepEqual(await requestApp('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'New account',
      email: 'new-account@example.test',
      phone: '12345678',
      password: 'secure-password',
      role: 'senior',
    }),
  }), {
    status: 400,
    body: { message: 'Invalid role' },
  });
});

test('staff and management task endpoints require authentication', async () => {
  for (const path of ['/api/management/tasks', '/api/management/staff', '/api/management/reports', '/api/staff/tasks']) {
    assert.deepEqual(await requestApp(path), {
      status: 401,
      body: { message: 'Login required' },
    });
  }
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

test('production CORS normalizes a trailing slash on the configured frontend origin', async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousClientUrl = process.env.CLIENT_URL;
  process.env.NODE_ENV = 'production';
  process.env.CLIENT_URL = 'https://protalsuholat.vercel.app/';

  const server = createServer(createApp());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://protalsuholat.vercel.app',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type,authorization',
      },
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), 'https://protalsuholat.vercel.app');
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
