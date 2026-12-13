const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, select: false },
    // Forgot password (OTP is stored hashed, never in plain text)
    resetOtpHash: { type: String, select: false },
    resetOtpExpires: { type: Date, select: false },
    resetAttempts: { type: Number, default: 0, select: false },
    // For mobile push notifications
    expoPushTokens: { type: [String], default: [] },
    // How many days before an appointment to remind (default 7, 3, 1 days and same day)
    reminderDays: { type: [Number], default: [7, 3, 1, 0] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Admin', adminSchema);
