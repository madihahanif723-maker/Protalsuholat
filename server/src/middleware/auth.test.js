import assert from 'node:assert/strict';
import test from 'node:test';
import { getAdminInviteError, getAdminOwnerError } from '../controllers/helpers.js';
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
  for (const role of ['customer', 'provider', 'admin', 'senior', 'staff', 'user']) {
    assert.equal(runGuard({ role }, [role]).nextCalled, true);
  }
});

test('roles cannot access routes reserved for another role', () => {
  const roleMatrix = {
    customer: ['provider', 'admin'],
    provider: ['customer', 'admin'],
    admin: ['customer', 'provider'],
    senior: ['admin', 'staff', 'user'],
    staff: ['admin', 'senior', 'user'],
    user: ['admin', 'senior', 'staff'],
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

test('senior management policies preserve Admin-only controls and staff task ownership', () => {
  assert.equal(runGuard({ role: 'senior' }, ['admin', 'senior']).nextCalled, true);
  assert.equal(runGuard({ role: 'staff' }, ['admin', 'senior']).statusCode, 403);
  assert.equal(runGuard({ role: 'staff' }, ['staff']).nextCalled, true);
  assert.equal(runGuard({ role: 'senior' }, ['staff']).statusCode, 403);
  assert.equal(runGuard({ role: 'user' }, ['customer', 'user']).nextCalled, true);
  assert.equal(runGuard({ role: 'user' }, ['customer']).statusCode, 403);
});

test('unauthenticated requests cannot pass a role guard', () => {
  const result = runGuard(undefined, ['customer']);
  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 403);
});

test('admin registration requires a configured invite code', () => {
  assert.equal(getAdminInviteError('provided-code', '').status, 503);
  assert.equal(getAdminInviteError(undefined, 'configured-code').status, 403);
  assert.equal(getAdminInviteError('wrong-code', 'configured-code').status, 403);
  assert.equal(getAdminInviteError('configured-code', 'configured-code'), null);
});

test('only the configured owner email can claim admin access', () => {
  assert.equal(getAdminOwnerError('owner@example.com', '').status, 503);
  assert.equal(getAdminOwnerError('other@example.com', 'owner@example.com').status, 403);
  assert.equal(getAdminOwnerError('Owner@Example.com', 'owner@example.com'), null);
});
