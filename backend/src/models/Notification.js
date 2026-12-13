const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    appointmentId: { type: mongoose.Schema.Types.ObjectId },
    // e.g. "appt-<id>-3" so the same reminder is never created twice
    key: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    type: { type: String, default: 'appointment' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ admin: 1, key: 1 }, { unique: true });
notificationSchema.index({ admin: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
