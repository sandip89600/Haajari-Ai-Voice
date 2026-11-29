import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    ownerUserId: { type: String, required: true, index: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['contractor', 'supervisor'], required: true },
    status: { type: String, enum: ['active', 'pending', 'suspended'], default: 'active' },
    companyId: { type: String, default: null, index: true },
    requestedCompanyName: { type: String, default: '', trim: true },
    assignedSiteIds: { type: [String], default: [] },
    permissions: {
      canMarkAttendance: { type: Boolean, default: true },
      canManageWorkers: { type: Boolean, default: false },
      canViewReports: { type: Boolean, default: true },
      canRecordPayments: { type: Boolean, default: false },
    },
    resetTokenHash: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const siteSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    companyId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    location: { type: String, default: '', trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const workerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    companyId: { type: String, required: true, index: true },
    siteId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    aliases: { type: [String], default: [] },
    profession: { type: String, required: true, trim: true },
    dailyWagePaise: { type: Number, required: true, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const attendanceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    companyId: { type: String, required: true, index: true },
    siteId: { type: String, required: true },
    workerId: { type: String, required: true },
    businessDate: { type: String, required: true },
    status: { type: String, enum: ['present', 'absent', 'half_day', 'overtime'], required: true },
    wageRatePaise: { type: Number, required: true, min: 0 },
    source: { type: String, enum: ['voice', 'manual'], default: 'voice' },
    recordedByUserId: { type: String, default: null },
  },
  { timestamps: true }
);
attendanceSchema.index({ companyId: 1, siteId: 1, workerId: 1, businessDate: 1 }, { unique: true });

const paymentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    companyId: { type: String, required: true, index: true },
    siteId: { type: String, required: true, index: true },
    workerId: { type: String, required: true, index: true },
    businessDate: { type: String, required: true },
    type: { type: String, enum: ['advance', 'wage_payment'], required: true },
    amountPaise: { type: Number, required: true, min: 1 },
    source: { type: String, enum: ['voice', 'manual'], default: 'voice' },
    notes: { type: String, default: '' },
    requestId: { type: String, required: true },
    recordedByUserId: { type: String, default: null },
  },
  { timestamps: true }
);
paymentSchema.index({ companyId: 1, requestId: 1, type: 1 }, { unique: true });

const commandReceiptSchema = new mongoose.Schema(
  {
    requestId: { type: String, required: true, unique: true },
    companyId: { type: String, required: true, index: true },
    workspaceId: { type: String, required: true },
    payloadHash: { type: String, required: true },
    result: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

const activitySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    companyId: { type: String, required: true, index: true },
    siteId: { type: String, required: true, index: true },
    workerId: { type: String, required: true },
    action: { type: String, required: true },
    status: { type: String },
    amountPaise: { type: Number },
    source: { type: String, enum: ['voice', 'manual'], default: 'voice' },
    timestamp: { type: String, required: true },
    recordId: { type: String, required: true },
  },
  { timestamps: true }
);

export const Company = mongoose.models.Company || mongoose.model('Company', companySchema);
export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Site = mongoose.models.Site || mongoose.model('Site', siteSchema);
export const Worker = mongoose.models.Worker || mongoose.model('Worker', workerSchema);
export const Attendance = mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema);
export const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
export const CommandReceipt =
  mongoose.models.CommandReceipt || mongoose.model('CommandReceipt', commandReceiptSchema);
export const Activity = mongoose.models.Activity || mongoose.model('Activity', activitySchema);
