import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import test from 'node:test';
import { Job } from './index.js';

function validJob(overrides = {}) {
  return new Job({
    customer: new mongoose.Types.ObjectId(),
    title: 'Repair a leaking tap',
    description: 'The kitchen tap has a leak and needs inspection.',
    category: 'Home Repair',
    location: 'Gulshan, Karachi',
    budgetMin: 1500,
    budgetMax: 5000,
    preferredDate: new Date('2030-01-01T10:00:00.000Z'),
    ...overrides,
  });
}

test('job marketplace listing accepts a valid request and provider quote', () => {
  const job = validJob({
    quotes: [{
      provider: new mongoose.Types.ObjectId(),
      amount: 3200,
      estimatedDays: 1,
      message: 'I can inspect and repair the kitchen tap.',
    }],
  });

  assert.equal(job.validateSync(), undefined);
  assert.equal(job.status, 'open');
  assert.equal(job.quotes[0].status, 'pending');
});

test('job marketplace rejects a maximum budget below the minimum', () => {
  const error = validJob({ budgetMin: 5000, budgetMax: 3000 }).validateSync();

  assert.equal(error.errors.budgetMax.message, 'Maximum budget must be greater than or equal to minimum budget');
});

test('job marketplace rejects invalid provider quote amounts and durations', () => {
  const error = validJob({
    quotes: [{
      provider: new mongoose.Types.ObjectId(),
      amount: 0,
      estimatedDays: 400,
      message: 'An invalid quote.',
    }],
  }).validateSync();

  assert.ok(error.errors['quotes.0.amount']);
  assert.ok(error.errors['quotes.0.estimatedDays']);
});
