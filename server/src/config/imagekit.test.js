import assert from 'node:assert/strict';
import test from 'node:test';
import { createImageKitClient } from './imagekit.js';

test('ImageKit uploads remain disabled when the backend private key is missing', () => {
  assert.equal(createImageKitClient({}), null);
});

test('ImageKit client is created with the configured backend private key', () => {
  const client = createImageKitClient({ IMAGEKIT_PRIVATE_KEY: 'test-private-key' });
  assert.equal(typeof client.files.upload, 'function');
});
