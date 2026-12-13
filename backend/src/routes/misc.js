const router = require('express').Router();
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');
const Client = require('../models/Client');
const Notification = require('../models/Notification');
const { findFile, getBucket } = require('../utils/gridfs');
const { buildClientPdf } = require('../utils/pdf');
const { checkRemindersForAdmin } = require('../utils/reminders');

// ---------- IMAGE SERVE (only to the admin who uploaded it) ----------
router.get('/files/:id', auth, async (req, res) => {
  const meta = await findFile(req.params.id);
  if (!meta || meta.metadata?.admin !== String(req.adminId)) return res.status(404).end();
  res.setHeader('Content-Type', meta.metadata?.contentType || 'image/jpeg');
  res.setHeader('Cache-Control', 'private, max-age=86400');
  getBucket().openDownloadStream(meta._id).pipe(res);
});

// ---------- PUBLIC SHARE PDF (WhatsApp link) ----------
router.get('/share/:token', async (req, res) => {
  let p;
  try {
    p = jwt.verify(req.params.token, process.env.JWT_SECRET);
    if (p.kind !== 'share') throw new Error();
  } catch {
    return res.status(410).send('This link has expired.');
  }
  const c = await Client.findOne({ _id: p.cid, admin: p.aid });
  if (!c) return res.status(404).send('Client not found');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${c.fullName.replace(/[^\w ]/g, '')}.pdf"`);
  res.send(await buildClientPdf(c));
});

// ---------- NOTIFICATIONS ----------
router.get('/notifications', auth, async (req, res) => {
  await checkRemindersForAdmin(req.adminId); // also check on every fetch (in case the server was asleep)
  const [items, unread] = await Promise.all([
    Notification.find({ admin: req.adminId }).sort({ createdAt: -1 }).limit(100).populate('client', 'fullName photo').lean(),
    Notification.countDocuments({ admin: req.adminId, read: false }),
  ]);
  res.json({ items, unread });
});

router.post('/notifications/read-all', auth, async (req, res) => {
  await Notification.updateMany({ admin: req.adminId, read: false }, { read: true });
  res.json({ ok: true });
});

router.post('/notifications/:id/read', auth, async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, admin: req.adminId }, { read: true });
  res.json({ ok: true });
});

router.delete('/notifications/:id', auth, async (req, res) => {
  await Notification.deleteOne({ _id: req.params.id, admin: req.adminId });
  res.json({ ok: true });
});

module.exports = router;
