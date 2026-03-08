const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const symptomRoutes = require('./routes/symptoms');
const appointmentRoutes = require('./routes/appointments');
const recordRoutes = require('./routes/records');
const doctorRoutes = require('./routes/doctor');
const paymentRoutes = require('./routes/payments');
const medicineChatRoutes = require('./routes/medicineChat');
const mythFirewallRoutes = require('./routes/mythFirewall');
const alertRoutes = require('./routes/alerts');

// AI Agents
const { startAppointmentReminder } = require('./ai-agents/appointmentReminder');
const { startHealthMonitor } = require('./ai-agents/healthMonitor');
const { startMentalHealthAgent } = require('./ai-agents/mentalHealthAgent');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/symptoms', symptomRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/doctor', doctorRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/medicine-chat', medicineChatRoutes);
app.use('/api/myth-check', mythFirewallRoutes);
app.use('/api/alerts', alertRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'DOST-DOCTOR API is running' });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/dost-doctor';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => {
      console.log(`🚀 DOST-DOCTOR server running on port ${PORT}`);
      // Start AI Agents
      startAppointmentReminder();
      startHealthMonitor();
      startMentalHealthAgent();
      console.log('🤖 AI Agents initialized');
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    console.log('⚠️  Starting server without MongoDB...');
    app.listen(PORT, () => {
      console.log(`🚀 DOST-DOCTOR server running on port ${PORT} (no DB)`);
    });
  });

module.exports = app;
