const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { rateLimit } = require('express-rate-limit');
const Admin = require('../models/Admin');
const auth = require('../middleware/auth');
const { sendEmail, sendSms } = require('../utils/messaging');

const sign = (id) => jwt.sign({ id, kind: 'auth' }, process.env.JWT_SECRET, { expiresIn: '30d' });
const publicAdmin = (a) => ({ id: a._id, name: a.name, email: a.email, phone: a.phone, reminderDays: a.reminderDays });
const normPhone = (p = '') => p.replace(/[^\d+]/g, '');
const findByIdentifier = (identifier = '') => {
  const id = identifier.trim();
  return id.includes('@') ? { email: id.toLowerCase() } : { phone: normPhone(id) };
};

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

// ---------- REGISTER (new admin) ----------
router.post('/register', limiter, async (req, res) => {
  const { name, email, phone, password } = req.body || {};
  if (!name || !email || !phone || !password) return res.status(400).json({ message: 'All fields are required' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  const exists = await Admin.findOne({ $or: [{ email: email.toLowerCase() }, { phone: normPhone(phone) }] });
  if (exists) return res.status(409).json({ message: 'An account with this email or phone already exists' });
  const admin = await Admin.create({
    name,
    email,
    phone: normPhone(phone),
    password: await bcrypt.hash(password, 10),
  });
  res.status(201).json({ token: sign(admin._id), admin: publicAdmin(admin) });
});

// ---------- LOGIN (email or phone + password) ----------
router.post('/login', limiter, async (req, res) => {
  const { identifier, password } = req.body || {};
  if (!identifier || !password) return res.status(400).json({ message: 'Enter your email/phone and password' });
  const admin = await Admin.findOne(findByIdentifier(identifier)).select('+password');
  if (!admin || !(await bcrypt.compare(password, admin.password)))
    return res.status(401).json({ message: 'Incorrect email/phone or password' });
  res.json({ token: sign(admin._id), admin: publicAdmin(admin) });
});

router.get('/me', auth, async (req, res) => {
  const admin = await Admin.findById(req.adminId);
  if (!admin) return res.status(404).json({ message: 'Admin not found' });
  res.json({ admin: publicAdmin(admin) });
});

// ---------- FORGOT PASSWORD: 6-digit OTP by email or mobile ----------
router.post('/forgot', limiter, async (req, res) => {
  const { identifier } = req.body || {};
  if (!identifier) return res.status(400).json({ message: 'Enter your email or mobile number' });
  const admin = await Admin.findOne(findByIdentifier(identifier));
  // Security: same response whether or not the account exists
  const generic = { message: 'If the account exists, an OTP has been sent' };
  if (!admin) return res.json(generic);

  const otp = String(crypto.randomInt(100000, 1000000));
  admin.resetOtpHash = await bcrypt.hash(otp, 8);
  admin.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
  admin.resetAttempts = 0;
  await admin.save();

  const text = `Client Management System: Your password reset OTP is ${otp}. It is valid for 10 minutes.`;
  let sent = false;
  try {
    if (identifier.includes('@')) {
      sent = await sendEmail(admin.email, '🔐 Password Reset OTP', `<h2>Client Management System</h2><p>Your OTP: <b style="font-size:24px">${otp}</b></p><p>Valid for 10 minutes.</p>`);
    } else {
      sent = await sendSms(admin.phone, text);
      if (!sent) sent = await sendEmail(admin.email, '🔐 Password Reset OTP', `<p>${text}</p>`);
    }
  } catch (e) {
    console.warn('OTP send error:', e.message);
  }

  // DEV_MODE: when email/SMS is not set up, the OTP is returned in the response for testing
  if (!sent && process.env.DEV_MODE === 'true') {
    console.log(`🔑 DEV OTP for ${identifier}: ${otp}`);
    return res.json({ ...generic, devOtp: otp });
  }
  if (!sent) return res.status(500).json({ message: 'No OTP delivery service is configured (check SMTP/Twilio in .env)' });
  res.json(generic);
});

router.post('/reset', limiter, async (req, res) => {
  const { identifier, otp, newPassword } = req.body || {};
  if (!identifier || !otp || !newPassword) return res.status(400).json({ message: 'All fields are required' });
  if (newPassword.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  const admin = await Admin.findOne(findByIdentifier(identifier)).select('+resetOtpHash +resetOtpExpires +resetAttempts');
  if (!admin || !admin.resetOtpHash || admin.resetOtpExpires < new Date())
    return res.status(400).json({ message: 'OTP has expired, please request a new one' });
  if (admin.resetAttempts >= 5) return res.status(429).json({ message: 'Too many attempts, please request a new OTP' });
  if (!(await bcrypt.compare(String(otp), admin.resetOtpHash))) {
    admin.resetAttempts += 1;
    await admin.save();
    return res.status(400).json({ message: 'Incorrect OTP' });
  }
  admin.password = await bcrypt.hash(newPassword, 10);
  admin.resetOtpHash = undefined;
  admin.resetOtpExpires = undefined;
  admin.resetAttempts = 0;
  await admin.save();
  res.json({ message: 'Password changed ✅', token: sign(admin._id), admin: publicAdmin(admin) });
});

// ---------- Save phone push token ----------
router.post('/push-token', auth, async (req, res) => {
  const { token } = req.body || {};
  if (token) await Admin.updateOne({ _id: req.adminId }, { $addToSet: { expoPushTokens: token } });
  res.json({ ok: true });
});

router.put('/settings', auth, async (req, res) => {
  const { reminderDays } = req.body || {};
  const update = {};
  if (Array.isArray(reminderDays))
    update.reminderDays = reminderDays.map(Number).filter((n) => n >= 0 && n <= 60);
  const admin = await Admin.findByIdAndUpdate(req.adminId, update, { returnDocument: 'after' });
  res.json({ admin: publicAdmin(admin) });
});

module.exports = router;
