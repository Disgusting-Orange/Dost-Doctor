const express = require('express');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const Symptom = require('../models/Symptom');
const Prescription = require('../models/Prescription');
const Alert = require('../models/Alert');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();

// Get assigned patients (patients who have appointments)
router.get('/patients', auth, requireRole('doctor'), async (req, res) => {
    try {
        const appointments = await Appointment.find({ doctorId: req.user._id })
            .populate('patientId', 'name email phone');

        const patientMap = {};
        appointments.forEach(a => {
            if (a.patientId) {
                const pid = a.patientId._id.toString();
                if (!patientMap[pid]) {
                    patientMap[pid] = {
                        ...a.patientId.toObject(),
                        appointmentCount: 0,
                        lastAppointment: null
                    };
                }
                patientMap[pid].appointmentCount++;
                if (!patientMap[pid].lastAppointment || a.date > patientMap[pid].lastAppointment) {
                    patientMap[pid].lastAppointment = a.date;
                }
            }
        });

        res.json({ patients: Object.values(patientMap) });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Get patient detail
router.get('/patient/:patientId', auth, requireRole('doctor'), async (req, res) => {
    try {
        const patient = await User.findById(req.params.patientId).select('-password');
        const symptoms = await Symptom.find({ userId: req.params.patientId }).sort({ date: -1 }).limit(30);
        const appointments = await Appointment.find({
            doctorId: req.user._id,
            patientId: req.params.patientId
        }).sort({ date: -1 });
        const prescriptions = await Prescription.find({
            doctorId: req.user._id,
            patientId: req.params.patientId
        }).sort({ createdAt: -1 });

        res.json({ patient, symptoms, appointments, prescriptions });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Add prescription
router.post('/prescription', auth, requireRole('doctor'), async (req, res) => {
    try {
        const { patientId, appointmentId, medications, diagnosis, notes } = req.body;

        const prescription = new Prescription({
            patientId,
            doctorId: req.user._id,
            appointmentId,
            medications: medications || [],
            diagnosis: diagnosis || '',
            notes: notes || ''
        });

        await prescription.save();
        res.status(201).json({ message: 'Prescription added.', prescription });
    } catch (err) {
        res.status(500).json({ error: 'Server error: ' + err.message });
    }
});

// Get prescriptions for patient
router.get('/prescriptions/:patientId', auth, async (req, res) => {
    try {
        const prescriptions = await Prescription.find({ patientId: req.params.patientId })
            .populate('doctorId', 'name specialization')
            .sort({ createdAt: -1 });
        res.json({ prescriptions });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Get doctor stats
router.get('/stats', auth, requireRole('doctor'), async (req, res) => {
    try {
        const totalAppointments = await Appointment.countDocuments({ doctorId: req.user._id });
        const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);
        const todayAppointments = await Appointment.countDocuments({
            doctorId: req.user._id,
            date: { $gte: todayStart, $lte: todayEnd }
        });
        const totalPatients = await Appointment.distinct('patientId', { doctorId: req.user._id });
        const unreadAlerts = await Alert.countDocuments({ doctorId: req.user._id, isRead: false });

        res.json({
            totalAppointments,
            todayAppointments,
            totalPatients: totalPatients.length,
            unreadAlerts
        });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
