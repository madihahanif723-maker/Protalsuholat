import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['customer', 'provider', 'admin', 'senior', 'staff', 'user'], default: 'customer' },
  avatarUrl: { type: String, default: '' },
  avatarFileId: { type: String, default: '' },
  tokenVersion: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const providerProfileSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', unique: true, required: true },
  bio: { type: String, default: '' },
  serviceCategories: [{ type: String }],
  serviceAreas: [{ type: String }],
  verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  documents: [{ url: String, fileId: String, originalName: String }],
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

const favoriteSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  provider: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
favoriteSchema.index({ user: 1, provider: 1 }, { unique: true });

const messageSchema = new Schema({
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  readAt: { type: Date, default: null },
}, { timestamps: true });
messageSchema.index({ booking: 1, createdAt: 1 });
messageSchema.index({ recipient: 1, readAt: 1 });

const complaintSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
  category: { type: String, enum: ['Service quality', 'Provider conduct', 'Scheduling', 'Payment', 'Other'], required: true },
  subject: { type: String, trim: true, required: true, minlength: 4, maxlength: 120 },
  description: { type: String, trim: true, required: true, minlength: 10, maxlength: 3000 },
  status: { type: String, enum: ['open', 'in_review', 'resolved', 'closed'], default: 'open', index: true },
  adminNote: { type: String, trim: true, maxlength: 1000, default: '' },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true });
complaintSchema.index({ customer: 1, createdAt: -1 });

const subscriptionSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  plan: { type: String, enum: ['sahulat-plus'], default: 'sahulat-plus' },
  status: { type: String, enum: ['pending', 'active', 'declined', 'cancelled'], default: 'pending' },
  billingPeriod: { type: String, enum: ['monthly', 'yearly'], default: 'monthly' },
  requestedAt: { type: Date, default: Date.now },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true });

const jobQuoteSchema = new Schema({
  provider: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true, min: 1 },
  estimatedDays: { type: Number, required: true, min: 1, max: 365 },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
}, { timestamps: true });

const jobSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 4, maxlength: 120 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 3000 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  location: { type: String, required: true, trim: true, minlength: 4, maxlength: 300 },
  budgetMin: { type: Number, required: true, min: 0 },
  budgetMax: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator(value) {
        return value >= this.budgetMin;
      },
      message: 'Maximum budget must be greater than or equal to minimum budget',
    },
  },
  preferredDate: { type: Date, required: true },
  status: { type: String, enum: ['open', 'awarded', 'cancelled'], default: 'open', index: true },
  quotes: { type: [jobQuoteSchema], default: [] },
  acceptedQuote: { type: Schema.Types.ObjectId, default: null },
  acceptedProvider: { type: Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });
jobSchema.index({ status: 1, category: 1, preferredDate: 1, createdAt: -1 });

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

const taskHistorySchema = new Schema({
  status: { type: String, enum: ['assigned', 'in_progress', 'submitted', 'needs_revision', 'approved'], required: true },
  changedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  note: { type: String, trim: true, maxlength: 1000, default: '' },
}, { timestamps: true });

const taskSchema = new Schema({
  title: { type: String, required: true, trim: true, minlength: 4, maxlength: 120 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 3000 },
  assignedTo: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  dueDate: { type: Date, default: null },
  status: { type: String, enum: ['assigned', 'in_progress', 'submitted', 'needs_revision', 'approved'], default: 'assigned', index: true },
  staffNote: { type: String, trim: true, maxlength: 1000, default: '' },
  reviewNote: { type: String, trim: true, maxlength: 1000, default: '' },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
  statusHistory: { type: [taskHistorySchema], default: [] },
}, { timestamps: true });
taskSchema.index({ assignedTo: 1, status: 1, createdAt: -1 });

export const User = model('User', userSchema);
export const ProviderProfile = model('ProviderProfile', providerProfileSchema);
export const Service = model('Service', serviceSchema);
export const AvailabilitySlot = model('AvailabilitySlot', availabilitySlotSchema);
export const Booking = model('Booking', bookingSchema);
export const Payment = model('Payment', paymentSchema);
export const Wallet = model('Wallet', walletSchema);
export const Review = model('Review', reviewSchema);
export const Favorite = model('Favorite', favoriteSchema);
export const Message = model('Message', messageSchema);
export const Complaint = model('Complaint', complaintSchema);
export const Subscription = model('Subscription', subscriptionSchema);
export const Job = model('Job', jobSchema);
export const Notification = model('Notification', notificationSchema);
export const AuditLog = model('AuditLog', auditLogSchema);
export const Task = model('Task', taskSchema);
