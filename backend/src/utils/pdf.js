const PDFDocument = require('pdfkit');
const { readBuffer } = require('./gridfs');

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

async function loadImg(id) {
  if (!id) return null;
  try {
    return await readBuffer(id);
  } catch {
    return null;
  }
}

function safeImage(doc, buf, x, y, opts) {
  if (!buf) return false;
  try {
    doc.image(buf, x, y, opts);
    return true;
  } catch {
    return false; // pdfkit does not support formats like webp/heic
  }
}

/** Builds a PDF Buffer with all client details */
async function buildClientPdf(client) {
  const [photo, passport, idFront, idBack] = await Promise.all([
    loadImg(client.photo),
    loadImg(client.passportPhoto),
    loadImg(client.idCardPhoto),
    loadImg(client.idCardBackPhoto),
  ]);

  const doc = new PDFDocument({ size: 'A4', margin: 40, info: { Title: `Client - ${client.fullName}` } });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((r) => doc.on('end', () => r(Buffer.concat(chunks))));

  const W = doc.page.width;
  const purple = '#7C3AED';
  const pink = '#EC4899';

  // Header band
  const grad = doc.linearGradient(0, 0, W, 0);
  grad.stop(0, purple).stop(1, pink);
  doc.rect(0, 0, W, 90).fill(grad);
  doc.fillColor('#fff').fontSize(22).font('Helvetica-Bold').text('Client Management System', 40, 28);
  doc.fontSize(10).font('Helvetica').text(`Generated: ${fmtDate(new Date())}`, 40, 58);

  // Photo + name
  let y = 115;
  if (!safeImage(doc, photo, 40, y, { fit: [110, 130], align: 'center' })) {
    doc.roundedRect(40, y, 110, 130, 10).fill('#F3E8FF');
    doc.fillColor(purple).fontSize(40).text((client.firstName || '?')[0], 40, y + 42, { width: 110, align: 'center' });
  }
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(20).text(client.fullName, 170, y + 10, { width: W - 210 });
  doc.font('Helvetica').fontSize(11).fillColor('#6B7280').text(`Passport: ${client.passportNumber || '-'}`, 170, y + 45);
  doc.text(`ID Card: ${client.idCardNumber || '-'}`, 170, y + 62);
  doc.text(`Phone: ${client.phone || '-'}`, 170, y + 79);

  // Detail table
  y = 270;
  doc.fillColor(purple).font('Helvetica-Bold').fontSize(14).text('Personal Details', 40, y);
  y += 22;
  const rows = [
    ['First Name', client.firstName],
    ['Middle Name', client.middleName],
    ['Surname', client.surname],
    ['Phone', client.phone],
    ['Email', client.email],
    ['Address', client.address],
    ['Date of Birth', fmtDate(client.dateOfBirth)],
    ['Passport Number', client.passportNumber],
    ['ID Card Number', client.idCardNumber],
    ['Added On', fmtDate(client.createdAt)],
  ];
  rows.forEach(([k, v], i) => {
    const h = Math.max(22, doc.heightOfString(String(v || '-'), { width: W - 250 }) + 10);
    if (i % 2 === 0) doc.rect(40, y, W - 80, h).fill('#FAF5FF');
    doc.fillColor('#374151').font('Helvetica-Bold').fontSize(10).text(k, 50, y + 6, { width: 150 });
    doc.font('Helvetica').fillColor('#111827').text(String(v || '-'), 210, y + 6, { width: W - 250 });
    y += h;
  });

  // Appointments
  y += 18;
  doc.fillColor(pink).font('Helvetica-Bold').fontSize(14).text('Appointments', 40, y);
  y += 22;
  if (!client.appointments?.length) {
    doc.fillColor('#6B7280').font('Helvetica').fontSize(10).text('No appointments.', 40, y);
  }
  for (const a of client.appointments || []) {
    if (y > doc.page.height - 90) {
      doc.addPage();
      y = 40;
    }
    doc.roundedRect(40, y, W - 80, 48, 8).fill('#FDF2F8');
    doc.fillColor('#111827').font('Helvetica-Bold').fontSize(11).text(`${fmtDate(a.date)}  •  ${a.visaCategory}`, 52, y + 8);
    doc.font('Helvetica').fontSize(10).fillColor('#4B5563')
      .text(`Countries: ${(a.countries || []).join(', ') || '-'}   |   Status: ${a.status}`, 52, y + 26, { width: W - 110 });
    y += 56;
  }

  // Documents page
  const docs = [
    ['Passport', passport],
    ['ID Card (Front)', idFront],
    ['ID Card (Back)', idBack],
  ].filter(([, b]) => b);
  if (docs.length) {
    doc.addPage();
    let dy = 40;
    for (const [label, buf] of docs) {
      if (dy > doc.page.height - 300) {
        doc.addPage();
        dy = 40;
      }
      doc.fillColor(purple).font('Helvetica-Bold').fontSize(13).text(label, 40, dy);
      dy += 20;
      if (safeImage(doc, buf, 40, dy, { fit: [W - 80, 300], align: 'center' })) dy += 315;
      else {
        doc.fillColor('#9CA3AF').fontSize(10).text('(This image format cannot be shown in the PDF)', 40, dy);
        dy += 25;
      }
    }
  }

  doc.end();
  return done;
}

module.exports = { buildClientPdf, fmtDate };
