const express = require('express');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();

// Available time slots
const TIME_SLOTS = [
    '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
    '12:00 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM',
    '04:30 PM', '05:00 PM'
];

// Get available slots for a doctor on a date
router.get('/slots/:doctorId/:date', auth, async (req, res) => {
    try {
        const { doctorId, date } = req.params;
        const dayStart = new Date(date);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(date);
        dayEnd.setHours(23, 59, 59, 999);

        const booked = await Appointment.find({
            doctorId,
            date: { $gte: dayStart, $lte: dayEnd },
            status: { $ne: 'cancelled' }
        }).select('slot');

        const bookedSlots = booked.map(a => a.slot);
        const available = TIME_SLOTS.filter(s => !bookedSlots.includes(s));

        res.json({ availableSlots: available, allSlots: TIME_SLOTS });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Book appointment
router.post('/', auth, requireRole('patient'), async (req, res) => {
    try {
        const { doctorId, date, slot } = req.body;

        const doctor = await User.findById(doctorId);
        if (!doctor || doctor.role !== 'doctor') {
            return res.status(400).json({ error: 'Invalid doctor.' });
        }

        // Check slot
        const dayStart = new Date(date);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(date);
        dayEnd.setHours(23, 59, 59, 999);

        const existing = await Appointment.findOne({
            doctorId, slot,
            date: { $gte: dayStart, $lte: dayEnd },
            status: { $ne: 'cancelled' }
        });

        if (existing) return res.status(400).json({ error: 'Slot already booked.' });

        const appointment = new Appointment({
            patientId: req.user._id,
            doctorId,
            date: new Date(date),
            slot,
            amount: doctor.consultationFee || 500
        });

        await appointment.save();
        res.status(201).json({ message: 'Appointment booked!', appointment });
    } catch (err) {
        res.status(500).json({ error: 'Server error: ' + err.message });
    }
});

// Get patient appointments
router.get('/my', auth, requireRole('patient'), async (req, res) => {
    try {
        const appointments = await Appointment.find({ patientId: req.user._id })
            .populate('doctorId', 'name email specialization consultationFee')
            .sort({ date: -1 });
        res.json({ appointments });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Get doctor appointments
router.get('/doctor', auth, requireRole('doctor'), async (req, res) => {
    try {
        const appointments = await Appointment.find({ doctorId: req.user._id })
            .populate('patientId', 'name email phone')
            .sort({ date: -1 });
        res.json({ appointments });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Update appointment status
router.patch('/:id/status', auth, async (req, res) => {
    try {
        const { status } = req.body;
        const appointment = await Appointment.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );
        if (!appointment) return res.status(404).json({ error: 'Appointment not found.' });
        res.json({ message: 'Status updated.', appointment });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Add consultation notes (doctor)
router.patch('/:id/notes', auth, requireRole('doctor'), async (req, res) => {
    try {
        const { consultationNotes } = req.body;
        const appointment = await Appointment.findByIdAndUpdate(
            req.params.id,
            { consultationNotes, status: 'completed' },
            { new: true }
        );
        res.json({ message: 'Notes added.', appointment });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
