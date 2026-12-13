const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    visaCategory: { type: String, required: true, trim: true },
    countries: { type: [String], default: [] }, // more than one country allowed
    notes: { type: String, default: '' },
    status: { type: String, enum: ['upcoming', 'done', 'cancelled'], default: 'upcoming' },
  },
  { timestamps: true }
);

const clientSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },

    firstName: { type: String, required: true, trim: true },
    middleName: { type: String, default: '', trim: true },
    surname: { type: String, required: true, trim: true },
    fullName: { type: String, index: true }, // used for search
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: '', trim: true, lowercase: true },
    address: { type: String, default: '', trim: true },
    dateOfBirth: { type: Date },

    passportNumber: { type: String, default: '', trim: true, uppercase: true },
    idCardNumber: { type: String, default: '', trim: true },
    idCardPlain: { type: String, default: '' }, // digits/letters only (search without dashes)

    // GridFS file ids (images are stored inside MongoDB)
    photo: { type: mongoose.Schema.Types.ObjectId },
    passportPhoto: { type: mongoose.Schema.Types.ObjectId },
    idCardPhoto: { type: mongoose.Schema.Types.ObjectId },
    idCardBackPhoto: { type: mongoose.Schema.Types.ObjectId },

    appointments: { type: [appointmentSchema], default: [] },
  },
  { timestamps: true }
);

clientSchema.pre('save', function () {
  this.fullName = [this.firstName, this.middleName, this.surname].filter(Boolean).join(' ');
  this.idCardPlain = (this.idCardNumber || '').replace(/[^0-9A-Za-z]/g, '');
});

// Indexes for fast search (each admin's data is separate)
clientSchema.index({ admin: 1, passportNumber: 1 });
clientSchema.index({ admin: 1, idCardPlain: 1 });
clientSchema.index({ admin: 1, fullName: 1 });
clientSchema.index({ admin: 1, 'appointments.date': 1 });

module.exports = mongoose.model('Client', clientSchema);
