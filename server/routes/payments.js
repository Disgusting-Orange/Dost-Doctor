const express = require('express');
const Payment = require('../models/Payment');
const Appointment = require('../models/Appointment');
const { auth, requireRole } = require('../middleware/auth');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

// Simulate GPay payment
router.post('/gpay-simulate', auth, requireRole('patient'), async (req, res) => {
    try {
        const { appointmentId } = req.body;

        const appointment = await Appointment.findOne({ _id: appointmentId, patientId: req.user._id });
        if (!appointment) return res.status(404).json({ error: 'Appointment not found.' });
        if (appointment.paymentStatus === 'paid') return res.status(400).json({ error: 'Already paid.' });

        const transactionId = 'GPAY-' + uuidv4().substring(0, 8).toUpperCase();

        const payment = new Payment({
            patientId: req.user._id,
            appointmentId,
            amount: appointment.amount,
            method: 'gpay',
            status: 'completed',
            transactionId,
            metadata: {
                paymentApp: 'Google Pay (Simulated)',
                timestamp: new Date().toISOString(),
                upiId: 'patient@dost-doctor'
            }
        });

        await payment.save();

        appointment.paymentStatus = 'paid';
        appointment.paymentMethod = 'gpay';
        appointment.transactionId = transactionId;
        appointment.status = 'confirmed';
        await appointment.save();

        res.json({
            message: 'GPay payment successful!',
            transactionId,
            amount: appointment.amount,
            status: 'completed'
        });
    } catch (err) {
        res.status(500).json({ error: 'Server error: ' + err.message });
    }
});

// Simulate blockchain payment
router.post('/blockchain', auth, requireRole('patient'), async (req, res) => {
    try {
        const { appointmentId } = req.body;

        const appointment = await Appointment.findOne({ _id: appointmentId, patientId: req.user._id });
        if (!appointment) return res.status(404).json({ error: 'Appointment not found.' });
        if (appointment.paymentStatus === 'paid') return res.status(400).json({ error: 'Already paid.' });

        const blockchainHash = '0x' + crypto.createHash('sha256')
            .update(JSON.stringify({ appointmentId, amount: appointment.amount, timestamp: Date.now() }))
            .digest('hex');
        const transactionId = 'BC-' + uuidv4().substring(0, 8).toUpperCase();

        const payment = new Payment({
            patientId: req.user._id,
            appointmentId,
            amount: appointment.amount,
            method: 'blockchain',
            status: 'completed',
            transactionId,
            blockchainHash,
            metadata: {
                network: 'Polygon (Simulated)',
                gasUsed: '21000',
                blockNumber: Math.floor(Math.random() * 1000000) + 50000000
            }
        });

        await payment.save();

        appointment.paymentStatus = 'paid';
        appointment.paymentMethod = 'blockchain';
        appointment.transactionId = transactionId;
        appointment.status = 'confirmed';
        await appointment.save();

        res.json({
            message: 'Blockchain payment successful!',
            transactionId,
            blockchainHash,
            amount: appointment.amount,
            status: 'completed'
        });
    } catch (err) {
        res.status(500).json({ error: 'Server error: ' + err.message });
    }
});

// Get transaction history
router.get('/history', auth, async (req, res) => {
    try {
        const query = req.user.role === 'patient'
            ? { patientId: req.user._id }
            : {};

        const payments = await Payment.find(query)
            .populate('appointmentId', 'date slot status')
            .sort({ createdAt: -1 });

        res.json({ payments });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
