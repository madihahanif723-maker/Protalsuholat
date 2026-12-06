import assert from 'node:assert/strict';
import test from 'node:test';
import { requireRole } from './auth.js';

function runGuard(user, roles) {
  let statusCode;
  let responseBody;
  let nextCalled = false;
  const response = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };

  requireRole(...roles)({ user }, response, () => { nextCalled = true; });
  return { nextCalled, statusCode, responseBody };
}

test('each role can access routes reserved for that role', () => {
  for (const role of ['customer', 'provider', 'admin']) {
    assert.equal(runGuard({ role }, [role]).nextCalled, true);
  }
});

test('roles cannot access routes reserved for another role', () => {
  const roleMatrix = {
    customer: ['provider', 'admin'],
    provider: ['customer', 'admin'],
    admin: ['customer', 'provider'],
  };

  for (const [role, deniedRoles] of Object.entries(roleMatrix)) {
    for (const deniedRole of deniedRoles) {
      const result = runGuard({ role }, [deniedRole]);
      assert.equal(result.nextCalled, false);
      assert.equal(result.statusCode, 403);
      assert.deepEqual(result.responseBody, { message: 'Access denied' });
    }
  }
});

test('unauthenticated requests cannot pass a role guard', () => {
  const result = runGuard(undefined, ['customer']);
  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 403);
});
