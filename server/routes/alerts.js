const express = require('express');
const Alert = require('../models/Alert');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();

// Get alerts for doctor
router.get('/', auth, requireRole('doctor'), async (req, res) => {
    try {
        const alerts = await Alert.find({ doctorId: req.user._id })
            .populate('patientId', 'name email')
            .sort({ createdAt: -1 })
            .limit(50);
        res.json({ alerts });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Mark alert as read
router.patch('/:id/read', auth, requireRole('doctor'), async (req, res) => {
    try {
        await Alert.findByIdAndUpdate(req.params.id, { isRead: true });
        res.json({ message: 'Alert marked as read.' });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Mark all as read
router.patch('/read-all', auth, requireRole('doctor'), async (req, res) => {
    try {
        await Alert.updateMany({ doctorId: req.user._id, isRead: false }, { isRead: true });
        res.json({ message: 'All alerts marked as read.' });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
