const Admin = require('../models/Admin');
const Client = require('../models/Client');
const Notification = require('../models/Notification');
const { sendPush } = require('./messaging');
const { fmtDate } = require('./pdf');

const DAY = 24 * 60 * 60 * 1000;
const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

/**
 * Creates notifications for clients whose appointments are coming up.
 * Each reminder (7, 3, 1, 0 days) is created only once (unique key).
 */
async function checkRemindersForAdmin(adminId) {
  const admin = await Admin.findById(adminId);
  if (!admin) return 0;
  const days = admin.reminderDays?.length ? admin.reminderDays : [7, 3, 1, 0];
  const maxDays = Math.max(...days);
  const today = startOfDay(new Date());
  const until = new Date(today.getTime() + (maxDays + 1) * DAY);

  const clients = await Client.find({
    admin: adminId,
    appointments: { $elemMatch: { date: { $gte: today, $lt: until }, status: 'upcoming' } },
  }).select('fullName appointments');

  let created = 0;
  for (const c of clients) {
    for (const a of c.appointments) {
      if (a.status !== 'upcoming') continue;
      const diff = Math.round((startOfDay(a.date) - today) / DAY);
      if (diff < 0 || diff > maxDays) continue;
      // smallest threshold that is >= diff
      const threshold = [...days].sort((x, y) => x - y).find((d) => diff <= d);
      if (threshold === undefined) continue;
      const key = `appt-${a._id}-${threshold}`;
      const when = diff === 0 ? 'TODAY' : diff === 1 ? 'TOMORROW' : `in ${diff} days`;
      const title = diff === 0 ? '🚨 Appointment today!' : '⏰ Upcoming appointment';
      const body = `${c.fullName}'s ${a.visaCategory} visa appointment is ${when} (${fmtDate(a.date)}) — ${(a.countries || []).join(', ')}`;
      try {
        await Notification.create({ admin: adminId, client: c._id, appointmentId: a._id, key, title, body });
        created++;
        await sendPush(admin.expoPushTokens, title, body, { clientId: String(c._id) });
      } catch (e) {
        if (e.code !== 11000) console.warn(e.message); // 11000 = already exists
      }
    }
  }
  return created;
}

async function checkAllReminders() {
  const admins = await Admin.find().select('_id');
  let total = 0;
  for (const a of admins) total += await checkRemindersForAdmin(a._id);
  if (total) console.log(`🔔 ${total} new reminders created`);
}

module.exports = { checkRemindersForAdmin, checkAllReminders };
