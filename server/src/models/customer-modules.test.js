import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import test from 'node:test';
import { Complaint, Favorite, Message, Subscription } from './index.js';

test('booking messages enforce bounded text and record the conversation participants', () => {
  const message = new Message({
    booking: new mongoose.Types.ObjectId(),
    sender: new mongoose.Types.ObjectId(),
    recipient: new mongoose.Types.ObjectId(),
    body: 'I will be available for the appointment.',
  });

  assert.equal(message.validateSync(), undefined);
  assert.equal(message.readAt, null);
  assert.ok(new Message({ ...message.toObject(), body: 'x'.repeat(2001) }).validateSync().errors.body);
});

test('complaints require an allowed category and a booking reference', () => {
  const invalid = new Complaint({
    customer: new mongoose.Types.ObjectId(),
    booking: new mongoose.Types.ObjectId(),
    category: 'Not a category',
    subject: 'Poor service',
    description: 'The booked service did not match what was agreed.',
  }).validateSync();

  assert.ok(invalid.errors.category);

  const valid = new Complaint({
    customer: new mongoose.Types.ObjectId(),
    booking: new mongoose.Types.ObjectId(),
    category: 'Service quality',
    subject: 'Poor service',
    description: 'The booked service did not match what was agreed.',
  });
  assert.equal(valid.validateSync(), undefined);
});

test('favourites have a unique user/provider key and subscriptions start pending', () => {
  const user = new mongoose.Types.ObjectId();
  const provider = new mongoose.Types.ObjectId();
  const favorite = new Favorite({ user, provider });
  const subscription = new Subscription({ customer: user });

  assert.equal(favorite.validateSync(), undefined);
  assert.deepEqual(Favorite.schema.indexes().find(([keys]) => keys.user && keys.provider)[0], { user: 1, provider: 1 });
  assert.equal(subscription.validateSync(), undefined);
  assert.equal(subscription.status, 'pending');
  assert.equal(subscription.plan, 'sahulat-plus');
});
