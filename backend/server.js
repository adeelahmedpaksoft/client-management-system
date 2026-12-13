require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const cron = require('node-cron');
const { checkAllReminders } = require('./src/utils/reminders');

const app = express();
app.set('trust proxy', 1);

const origins = (process.env.CORS_ORIGINS || '*').split(',').map((s) => s.trim());
app.use(
  cors({
    origin: origins.includes('*') ? true : origins,
    exposedHeaders: ['Content-Disposition'],
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/', (req, res) => res.json({ app: 'Client Management System API', status: 'ok 🚀' }));
app.get('/api/health', (req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));

app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/clients', require('./src/routes/clients'));
app.use('/api', require('./src/routes/misc'));

// Express 5 async errors land here
app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'Image is larger than 8MB' });
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    console.error('❌ Please set MONGODB_URI and JWT_SECRET in .env');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ MongoDB connected');
  await mongoose.model('Client').syncIndexes();
  await mongoose.model('Notification').syncIndexes();

  // Check appointments every hour
  cron.schedule('0 * * * *', () => checkAllReminders().catch(console.error));
  checkAllReminders().catch(console.error);

  app.listen(PORT, () => console.log(`🚀 API running on port ${PORT}`));
}

if (require.main === module) start();
module.exports = { app, start };
