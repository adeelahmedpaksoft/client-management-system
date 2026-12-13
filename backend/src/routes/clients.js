const router = require('express').Router();
const mongoose = require('mongoose');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const { ZipArchive } = require('archiver');
const Client = require('../models/Client');
const Notification = require('../models/Notification');
const auth = require('../middleware/auth');
const { uploadBuffer, deleteFile, findFile, readBuffer } = require('../utils/gridfs');
const { buildClientPdf, fmtDate } = require('../utils/pdf');
const { checkRemindersForAdmin } = require('../utils/reminders');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB per image
  fileFilter: (req, file, cb) => cb(null, /^image\//.test(file.mimetype) || file.mimetype === 'application/octet-stream'),
});
const IMAGE_FIELDS = ['photo', 'passportPhoto', 'idCardPhoto', 'idCardBackPhoto'];
const uploadFields = upload.fields(IMAGE_FIELDS.map((name) => ({ name, maxCount: 1 })));

const TEXT_FIELDS = ['firstName', 'middleName', 'surname', 'phone', 'email', 'address', 'passportNumber', 'idCardNumber'];
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slug = (s) => (s || 'client').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_');

router.use(auth);

async function getOwned(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: 'Client not found' });
    return null;
  }
  const c = await Client.findOne({ _id: req.params.id, admin: req.adminId });
  if (!c) res.status(404).json({ message: 'Client not found' });
  return c;
}

function parseAppointments(raw) {
  if (!raw) return undefined;
  let list = raw;
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw);
    } catch {
      return undefined;
    }
  }
  if (!Array.isArray(list)) return undefined;
  return list
    .filter((a) => a && a.date && a.visaCategory)
    .map((a) => ({
      ...(a._id && mongoose.isValidObjectId(a._id) ? { _id: a._id } : {}),
      date: new Date(a.date),
      visaCategory: String(a.visaCategory),
      countries: (Array.isArray(a.countries) ? a.countries : String(a.countries || '').split(','))
        .map((x) => String(x).trim())
        .filter(Boolean),
      notes: a.notes || '',
      status: ['upcoming', 'done', 'cancelled'].includes(a.status) ? a.status : 'upcoming',
    }));
}

function nextAppointment(c) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return (c.appointments || [])
    .filter((a) => a.status === 'upcoming' && new Date(a.date) >= now)
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0] || null;
}

// ---------- LIST + FAST SEARCH (name, ID card, passport, phone) ----------
router.get('/', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const filter = { admin: req.adminId };
  if (q) {
    const re = new RegExp(escapeRe(q), 'i');
    const plain = q.replace(/[^0-9A-Za-z]/g, '');
    filter.$or = [{ fullName: re }, { passportNumber: re }, { idCardNumber: re }, { phone: re }, { email: re }];
    if (plain) filter.$or.push({ idCardPlain: new RegExp(escapeRe(plain), 'i') });
  }
  const [items, total] = await Promise.all([
    Client.find(filter)
      .select('firstName middleName surname fullName photo passportNumber idCardNumber phone appointments createdAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Client.countDocuments(filter),
  ]);
  res.json({
    total,
    page,
    items: items.map(({ appointments, ...c }) => ({ ...c, nextAppointment: nextAppointment({ appointments }) })),
  });
});

// ---------- DASHBOARD STATS ----------
router.get('/stats', async (req, res) => {
  const admin = new mongoose.Types.ObjectId(String(req.adminId));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const week = new Date(today.getTime() + 8 * 86400000);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [total, thisMonth, upcomingAgg, countriesAgg] = await Promise.all([
    Client.countDocuments({ admin }),
    Client.countDocuments({ admin, createdAt: { $gte: monthStart } }),
    Client.aggregate([
      { $match: { admin } },
      { $unwind: '$appointments' },
      { $match: { 'appointments.status': 'upcoming', 'appointments.date': { $gte: today } } },
      { $sort: { 'appointments.date': 1 } },
      {
        $project: {
          fullName: 1, photo: 1,
          date: '$appointments.date', visaCategory: '$appointments.visaCategory', countries: '$appointments.countries',
          appointmentId: '$appointments._id',
        },
      },
      { $limit: 20 },
    ]),
    Client.aggregate([
      { $match: { admin } },
      { $unwind: '$appointments' },
      { $unwind: '$appointments.countries' },
      { $group: { _id: '$appointments.countries', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
  ]);
  res.json({
    totalClients: total,
    addedThisMonth: thisMonth,
    upcomingThisWeek: upcomingAgg.filter((a) => new Date(a.date) < week).length,
    upcoming: upcomingAgg,
    topCountries: countriesAgg.map((c) => ({ country: c._id, count: c.count })),
  });
});

// ---------- CREATE ----------
router.post('/', uploadFields, async (req, res) => {
  const body = req.body || {};
  if (!body.firstName || !body.surname || !body.phone)
    return res.status(400).json({ message: 'Name, surname and phone are required' });
  const data = { admin: req.adminId };
  TEXT_FIELDS.forEach((f) => body[f] !== undefined && (data[f] = body[f]));
  if (body.dateOfBirth) data.dateOfBirth = new Date(body.dateOfBirth);
  const appts = parseAppointments(body.appointments);
  if (appts) data.appointments = appts;
  for (const f of IMAGE_FIELDS) {
    const file = req.files?.[f]?.[0];
    if (file) data[f] = await uploadBuffer(file, req.adminId);
  }
  const client = await Client.create(data);
  checkRemindersForAdmin(req.adminId).catch(() => {});
  res.status(201).json(client);
});

// ---------- DETAIL ----------
router.get('/:id', async (req, res) => {
  const c = await getOwned(req, res);
  if (c) res.json(c);
});

// ---------- UPDATE ----------
router.put('/:id', uploadFields, async (req, res) => {
  const c = await getOwned(req, res);
  if (!c) return;
  const body = req.body || {};
  TEXT_FIELDS.forEach((f) => body[f] !== undefined && (c[f] = body[f]));
  if (body.dateOfBirth !== undefined) c.dateOfBirth = body.dateOfBirth ? new Date(body.dateOfBirth) : undefined;
  const appts = parseAppointments(body.appointments);
  if (appts) c.appointments = appts;
  for (const f of IMAGE_FIELDS) {
    const file = req.files?.[f]?.[0];
    if (file) {
      const old = c[f];
      c[f] = await uploadBuffer(file, req.adminId);
      await deleteFile(old);
    } else if (body[`remove_${f}`] === 'true') {
      await deleteFile(c[f]);
      c[f] = undefined;
    }
  }
  await c.save();
  checkRemindersForAdmin(req.adminId).catch(() => {});
  res.json(c);
});

// ---------- DELETE ----------
router.delete('/:id', async (req, res) => {
  const c = await getOwned(req, res);
  if (!c) return;
  await Promise.all(IMAGE_FIELDS.map((f) => deleteFile(c[f])));
  await Notification.deleteMany({ admin: req.adminId, client: c._id });
  await c.deleteOne();
  res.json({ ok: true });
});

// ---------- APPOINTMENTS ----------
router.post('/:id/appointments', async (req, res) => {
  const c = await getOwned(req, res);
  if (!c) return;
  const [a] = parseAppointments([req.body]) || [];
  if (!a) return res.status(400).json({ message: 'Date and visa category are required' });
  c.appointments.push(a);
  await c.save();
  checkRemindersForAdmin(req.adminId).catch(() => {});
  res.status(201).json(c);
});

router.put('/:id/appointments/:aid', async (req, res) => {
  const c = await getOwned(req, res);
  if (!c) return;
  const appt = c.appointments.id(req.params.aid);
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });
  const [a] = parseAppointments([{ ...appt.toObject(), ...req.body }]) || [];
  if (!a) return res.status(400).json({ message: 'Invalid data' });
  Object.assign(appt, a);
  await c.save();
  res.json(c);
});

router.delete('/:id/appointments/:aid', async (req, res) => {
  const c = await getOwned(req, res);
  if (!c) return;
  c.appointments.pull(req.params.aid);
  await c.save();
  res.json(c);
});

// ---------- PDF DOWNLOAD ----------
router.get('/:id/pdf', async (req, res) => {
  const c = await getOwned(req, res);
  if (!c) return;
  const pdf = await buildClientPdf(c);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${slug(c.fullName)}.pdf"`);
  res.send(pdf);
});

// ---------- ZIP: full client folder (PDF + JSON + TXT + all photos) ----------
router.get('/:id/zip', async (req, res) => {
  const c = await getOwned(req, res);
  if (!c) return;
  const folder = slug(c.fullName);
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${folder}.zip"`);

  const zip = new ZipArchive({ zlib: { level: 9 } });
  zip.on('error', (e) => res.destroy(e));
  zip.pipe(res);

  const txt = [
    `CLIENT DETAILS - ${c.fullName}`,
    '='.repeat(40),
    `First Name: ${c.firstName}`,
    `Middle Name: ${c.middleName || '-'}`,
    `Surname: ${c.surname}`,
    `Phone: ${c.phone}`,
    `Email: ${c.email || '-'}`,
    `Address: ${c.address || '-'}`,
    `Date of Birth: ${fmtDate(c.dateOfBirth)}`,
    `Passport Number: ${c.passportNumber || '-'}`,
    `ID Card Number: ${c.idCardNumber || '-'}`,
    '',
    'APPOINTMENTS',
    ...(c.appointments.length
      ? c.appointments.map((a) => `- ${fmtDate(a.date)} | ${a.visaCategory} | ${a.countries.join(', ')} | ${a.status}`)
      : ['- none']),
  ].join('\n');

  zip.append(txt, { name: `${folder}/details.txt` });
  zip.append(JSON.stringify(c.toObject(), null, 2), { name: `${folder}/details.json` });
  zip.append(await buildClientPdf(c), { name: `${folder}/${folder}.pdf` });

  const names = { photo: 'photo', passportPhoto: 'passport', idCardPhoto: 'id_card_front', idCardBackPhoto: 'id_card_back' };
  for (const f of IMAGE_FIELDS) {
    if (!c[f]) continue;
    const meta = await findFile(c[f]);
    if (!meta) continue;
    const ext = (meta.metadata?.contentType || 'image/jpeg').split('/')[1].replace('jpeg', 'jpg');
    zip.append(await readBuffer(c[f]), { name: `${folder}/documents/${names[f]}.${ext}` });
  }
  await zip.finalize();
});

// ---------- Public link for WhatsApp sharing (valid 7 days) ----------
router.post('/:id/share-link', async (req, res) => {
  const c = await getOwned(req, res);
  if (!c) return;
  const token = jwt.sign({ kind: 'share', cid: String(c._id), aid: String(req.adminId) }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
  const base = process.env.PUBLIC_API_URL || `${req.protocol}://${req.get('host')}`;
  res.json({ url: `${base}/api/share/${token}` });
});

module.exports = router;
