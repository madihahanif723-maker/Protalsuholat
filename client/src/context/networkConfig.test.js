import assert from 'node:assert/strict';
import test from 'node:test';
import { isLoopbackUrl } from './networkConfig.js';

globalThis.window = { location: { origin: 'https://protalsuholat.vercel.app' } };

test('loopback API and socket URLs are detected', () => {
  for (const url of ['http://localhost:5000/api', 'http://127.0.0.1:5000', 'http://[::1]:5000']) {
    assert.equal(isLoopbackUrl(url), true);
  }
});

test('deployed and relative API URLs are not treated as loopback', () => {
  assert.equal(isLoopbackUrl('https://protalsuholat-l7nc.vercel.app/api'), false);
  assert.equal(isLoopbackUrl('/api'), false);
  assert.equal(isLoopbackUrl(undefined), false);
});
