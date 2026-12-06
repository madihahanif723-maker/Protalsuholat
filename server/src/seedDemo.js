import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { Booking, ProviderProfile, Review, Service, User, Wallet } from './models/index.js';

const demoPassword = 'DemoPass123!';
const users = [
  { key: 'customer', name: 'Sahulat Demo Customer', email: 'demo.customer@sahulat.local', phone: '03000000001', role: 'customer' },
  { key: 'provider', name: 'Sahulat Demo Provider', email: 'demo.provider@sahulat.local', phone: '03000000002', role: 'provider' },
  { key: 'pendingProvider', name: 'Sahulat Pending Provider', email: 'demo.pending@sahulat.local', phone: '03000000003', role: 'provider' },
  { key: 'admin', name: 'Sahulat Demo Admin', email: 'demo.admin@sahulat.local', phone: '03000000004', role: 'admin' },
];

const services = [
  { title: 'Demo Home Cleaning', description: 'Sample home cleaning service', category: 'Home Cleaning', basePrice: 2500 },
  { title: 'Demo Plumbing', description: 'Sample plumbing and repair service', category: 'Home Repair', basePrice: 1800 },
];

function assertSafeTarget(uri) {
  if (process.env.DEMO_SEED_ENABLED !== 'true') {
    throw new Error('Set DEMO_SEED_ENABLED=true to explicitly enable demo seeding.');
  }
  if (!uri) {
    throw new Error('MONGODB_URI is required.');
  }

  const parsed = new URL(uri);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname)) {
    throw new Error('Demo seeding is restricted to a local MongoDB instance.');
  }
  if (parsed.pathname.replace(/^\/+/, '') !== 'sahulat_demo') {
    throw new Error('Demo seeding only runs against the local sahulat_demo database.');
  }
}

async function ensureUser(details) {
  let user = await User.findOne({ email: details.email });
  if (user) {
    if (user.role !== details.role || !user.isActive || !await bcrypt.compare(demoPassword, user.passwordHash)) {
      throw new Error(`Existing demo account ${details.email} does not match the demo credentials; it was not changed.`);
    }
    return user;
  }

  user = await User.create({
    name: details.name,
    email: details.email,
    phone: details.phone,
    role: details.role,
    passwordHash: await bcrypt.hash(demoPassword, 10),
  });
  return user;
}

async function ensureWallet(user) {
  await Wallet.updateOne(
    { user: user._id },
    { $setOnInsert: { user: user._id, balance: 10000, currency: 'PKR' } },
    { upsert: true },
  );
}

async function ensureService(details) {
  let service = await Service.findOne({ title: details.title, category: details.category });
  if (!service) {
    service = await Service.create({ ...details, serviceArea: 'Karachi' });
  }
  return service;
}

async function ensureBooking(details) {
  const existing = await Booking.findOne({ trackingNumber: details.trackingNumber });
  if (existing) return existing;
  return Booking.create(details);
}

async function seedDemo() {
  assertSafeTarget(process.env.MONGODB_URI);
  await mongoose.connect(process.env.MONGODB_URI);

  const accounts = {};
  for (const details of users) {
    accounts[details.key] = await ensureUser(details);
  }

  for (const user of Object.values(accounts)) {
    if (user.role !== 'admin') await ensureWallet(user);
  }

  const provider = accounts.provider;
  const pendingProvider = accounts.pendingProvider;
  const customer = accounts.customer;
  const profileDefaults = { user: provider._id, bio: 'Verified demo service provider.', serviceCategories: ['Home Repair'] };
  await ProviderProfile.updateOne(
    { user: provider._id },
    { $setOnInsert: { ...profileDefaults, verificationStatus: 'verified', verifiedAt: new Date(), available: true } },
    { upsert: true },
  );
  await ProviderProfile.updateOne(
    { user: pendingProvider._id },
    { $setOnInsert: { user: pendingProvider._id, bio: 'Sample provider awaiting admin review.', serviceCategories: ['Home Repair'], verificationStatus: 'pending', available: true } },
    { upsert: true },
  );

  const [cleaning, plumbing] = await Promise.all(services.map(ensureService));
  const now = Date.now();
  const bookingRows = [
    { trackingNumber: 'SH-DEMO-0001', service: plumbing, status: 'Requested', provider: null },
    { trackingNumber: 'SH-DEMO-0002', service: cleaning, status: 'Accepted', provider },
    { trackingNumber: 'SH-DEMO-0003', service: plumbing, status: 'In Progress', provider },
    { trackingNumber: 'SH-DEMO-0004', service: cleaning, status: 'Completed', provider },
  ];

  for (const [index, row] of bookingRows.entries()) {
    const historyStatuses = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'];
    const finalIndex = historyStatuses.indexOf(row.status);
    const statusHistory = historyStatuses.slice(0, finalIndex + 1).map((status, historyIndex) => ({
      status,
      changedBy: historyIndex === 0 ? customer._id : provider._id,
      timestamp: new Date(now - (finalIndex - historyIndex) * 60 * 60 * 1000),
    }));

    await ensureBooking({
      trackingNumber: row.trackingNumber,
      customer: customer._id,
      provider: row.provider?._id || null,
      service: row.service._id,
      address: `${index + 1} Demo Street, Karachi`,
      scheduledAt: new Date(now + (index + 1) * 24 * 60 * 60 * 1000),
      amount: row.service.basePrice,
      status: row.status,
      statusHistory,
    });
  }

  const completedBooking = await Booking.findOne({ trackingNumber: 'SH-DEMO-0004', customer: customer._id, status: 'Completed' });
  if (completedBooking?.provider) {
    await Review.updateOne(
      { booking: completedBooking._id },
      { $setOnInsert: { booking: completedBooking._id, customer: customer._id, provider: completedBooking.provider, rating: 5, comment: 'Friendly and professional demo service.' } },
      { upsert: true },
    );
  }

  console.log('Demo data is ready in the local sahulat_demo database.');
  console.log(`Demo login password: ${demoPassword}`);
  for (const user of users) console.log(`${user.role}: ${user.email}`);
}

seedDemo()
  .catch((error) => {
    console.error(`Demo seeding failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect();
  });
