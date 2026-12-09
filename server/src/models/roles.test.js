import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import { Task, User } from './index.js';

test('user role schema keeps existing roles and accepts the new roles', () => {
  const allowedRoles = ['customer', 'provider', 'admin', 'senior', 'staff', 'user'];
  assert.deepEqual(User.schema.path('role').enumValues, allowedRoles);
  for (const role of allowedRoles) {
    const user = new User({
      name: 'Test account',
      email: `${role}@example.test`,
      phone: '12345678',
      passwordHash: 'hashed-password',
      role,
    });
    assert.equal(user.validateSync(), undefined);
  }
  assert.equal(User.schema.path('role').defaultValue, 'customer');
});

test('staff task schema accepts its workflow states and rejects unknown statuses', () => {
  const task = new Task({
    title: 'Review service requests',
    description: 'Check the assigned service requests and update their status.',
    assignedTo: new mongoose.Types.ObjectId(),
    assignedBy: new mongoose.Types.ObjectId(),
    status: 'submitted',
  });
  assert.equal(task.validateSync(), undefined);
  task.status = 'admin';
  assert.ok(task.validateSync().errors.status);
});
