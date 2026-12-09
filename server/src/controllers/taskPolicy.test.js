import assert from 'node:assert/strict';
import test from 'node:test';
import { canStaffUpdateTaskStatus, getStaffTaskFilter } from './taskPolicy.js';

test('Staff task queries are scoped to the signed-in staff member', () => {
  assert.deepEqual(getStaffTaskFilter({ role: 'staff', _id: 'staff-id' }), { assignedTo: 'staff-id' });
  assert.deepEqual(getStaffTaskFilter({ role: 'senior', _id: 'senior-id' }), {});
  assert.deepEqual(getStaffTaskFilter({ role: 'admin', _id: 'admin-id' }), {});
});

test('Staff can only progress assigned, returned, and in-progress tasks through valid states', () => {
  assert.equal(canStaffUpdateTaskStatus('assigned', 'in_progress'), true);
  assert.equal(canStaffUpdateTaskStatus('needs_revision', 'in_progress'), true);
  assert.equal(canStaffUpdateTaskStatus('in_progress', 'submitted'), true);
  assert.equal(canStaffUpdateTaskStatus('assigned', 'approved'), false);
  assert.equal(canStaffUpdateTaskStatus('submitted', 'approved'), false);
  assert.equal(canStaffUpdateTaskStatus('approved', 'in_progress'), false);
});
