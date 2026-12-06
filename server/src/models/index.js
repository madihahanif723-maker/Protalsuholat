import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer' },
  avatarUrl: { type: String, default: '' },
  avatarPublicId: { type: String, default: '' },
  tokenVersion: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const providerProfileSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', unique: true, required: true },
  bio: { type: String, default: '' },
  serviceCategories: [{ type: String }],
  serviceAreas: [{ type: String }],
  verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  documents: [{ url: String, publicId: String, originalName: String }],
  rejectionReason: { type: String, default: '' },
  verifiedAt: Date,
  available: { type: Boolean, default: true },
}, { timestamps: true });

const serviceSchema = new Schema({
  title: { type: String, required: true },
  category: { type: String, required: true },
  description: String,
  basePrice: { type: Number, required: true },
  serviceArea: { type: String, default: 'Karachi' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const availabilitySlotSchema = new Schema({
  provider: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  startAt: { type: Date, required: true },
  endAt: { type: Date, required: true },
  status: { type: String, enum: ['available', 'booked'], default: 'available' },
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
}, { timestamps: true });
availabilitySlotSchema.index({ provider: 1, startAt: 1 }, { unique: true });

const bookingSchema = new Schema({
  trackingNumber: { type: String, unique: true, required: true },
  customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  provider: { type: Schema.Types.ObjectId, ref: 'User' },
  service: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
  availabilitySlot: { type: Schema.Types.ObjectId, ref: 'AvailabilitySlot' },
  scheduledAt: { type: Date, required: true },
  address: { type: String, required: true },
  notes: String,
  status: {
    type: String,
    enum: ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'],
    default: 'Requested',
  },
  amount: { type: Number, required: true },
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    note: String,
  }],
}, { timestamps: true });

const paymentSchema = new Schema({
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
  customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  idempotencyKey: { type: String, unique: true, sparse: true },
  receiptNumber: String,
  method: { type: String, enum: ['wallet', 'cash'], default: 'wallet' },
  status: { type: String, enum: ['pending', 'success', 'refunded'], default: 'pending' },
  transactionRef: String,
  paidAt: Date,
}, { timestamps: true });

const walletSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', unique: true, required: true },
  balance: { type: Number, default: 0 },
  currency: { type: String, default: 'PKR' },
  transactions: [{
    type: { type: String, enum: ['credit', 'debit'] },
    amount: Number,
    description: String,
    timestamp: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

const reviewSchema = new Schema({
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
  customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  provider: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, trim: true, maxlength: 1000, default: '' },
}, { timestamps: true });

const notificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, default: 'general' },
  title: { type: String, default: '' },
  message: { type: String, required: true },
  booking: { type: Schema.Types.ObjectId, ref: 'Booking' },
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

const auditLogSchema = new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User' },
  action: String,
  entity: String,
  entityId: String,
  details: Schema.Types.Mixed,
}, { timestamps: true });

export const User = model('User', userSchema);
export const ProviderProfile = model('ProviderProfile', providerProfileSchema);
export const Service = model('Service', serviceSchema);
export const AvailabilitySlot = model('AvailabilitySlot', availabilitySlotSchema);
export const Booking = model('Booking', bookingSchema);
export const Payment = model('Payment', paymentSchema);
export const Wallet = model('Wallet', walletSchema);
export const Review = model('Review', reviewSchema);
export const Notification = model('Notification', notificationSchema);
export const AuditLog = model('AuditLog', auditLogSchema);
