import assert from 'node:assert/strict';
import test from 'node:test';
import { connectDBWithRetry } from './db.js';

test('database startup retries temporary DNS failures', async () => {
  let attempts = 0;
  const waits = [];
  const result = await connectDBWithRetry(async () => {
    attempts += 1;
    if (attempts === 1) {
      const error = new Error('Temporary DNS failure');
      error.code = 'ESERVFAIL';
      throw error;
    }
    return 'connected';
  }, { sleep: async (milliseconds) => waits.push(milliseconds) });

  assert.equal(result, 'connected');
  assert.equal(attempts, 2);
  assert.deepEqual(waits, [1000]);
});

test('database startup does not retry non-DNS errors', async () => {
  let attempts = 0;
  const error = Object.assign(new Error('Authentication failed'), { code: 18 });

  await assert.rejects(connectDBWithRetry(async () => {
    attempts += 1;
    throw error;
  }, { sleep: async () => assert.fail('Unexpected retry') }), error);

  assert.equal(attempts, 1);
});
