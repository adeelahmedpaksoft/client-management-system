const nodemailer = require('nodemailer');

// ---------- EMAIL (Gmail / any SMTP) ----------
let transporter;
function mailer() {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

async function sendEmail(to, subject, html) {
  const t = mailer();
  if (!t) return false;
  await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, html });
  return true;
}

// ---------- SMS (Twilio REST API, no SDK needed) ----------
async function sendSms(to, body) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const tok = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;
  if (!sid || !tok || !from) return false;
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${sid}:${tok}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ To: to, From: from, Body: body }),
  });
  if (!res.ok) throw new Error('SMS failed: ' + (await res.text()));
  return true;
}

// ---------- EXPO PUSH (notifications on Android / iOS phones) ----------
async function sendPush(tokens, title, body, data = {}) {
  const valid = (tokens || []).filter((t) => /^Expo(nent)?PushToken\[/.test(t));
  if (!valid.length) return;
  try {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(valid.map((to) => ({ to, title, body, data, sound: 'default' }))),
    });
  } catch (e) {
    console.warn('Push error:', e.message);
  }
}

module.exports = { sendEmail, sendSms, sendPush };
