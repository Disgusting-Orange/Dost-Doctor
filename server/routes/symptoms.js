const express = require('express');
const Symptom = require('../models/Symptom');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();

// Log daily symptoms
router.post('/', auth, requireRole('patient'), async (req, res) => {
    try {
        const { painLevel, sleepQuality, appetite, mood, notes, additionalSymptoms } = req.body;

        const symptom = new Symptom({
            userId: req.user._id,
            painLevel, sleepQuality, appetite, mood, notes,
            additionalSymptoms: additionalSymptoms || []
        });

        await symptom.save();
        res.status(201).json({ message: 'Symptoms logged successfully!', symptom });
    } catch (err) {
        res.status(500).json({ error: 'Server error: ' + err.message });
    }
});

// Get symptom history for current patient
router.get('/history', auth, requireRole('patient'), async (req, res) => {
    try {
        const { days = 30 } = req.query;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - parseInt(days));

        const symptoms = await Symptom.find({
            userId: req.user._id,
            date: { $gte: startDate }
        }).sort({ date: -1 });

        res.json({ symptoms });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Get patient symptoms (for doctor)
router.get('/patient/:patientId', auth, requireRole('doctor'), async (req, res) => {
    try {
        const { days = 30 } = req.query;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - parseInt(days));

        const symptoms = await Symptom.find({
            userId: req.params.patientId,
            date: { $gte: startDate }
        }).sort({ date: -1 });

        res.json({ symptoms });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
