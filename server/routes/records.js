const express = require('express');
const MedicalRecord = require('../models/MedicalRecord');
const { auth, requireRole } = require('../middleware/auth');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

// Simulated blockchain functions
function simulateBlockchainHash(data) {
    return '0x' + crypto.createHash('sha256').update(JSON.stringify(data) + Date.now()).digest('hex');
}

function simulateIPFSHash(data) {
    return 'Qm' + crypto.createHash('sha256').update(data + Date.now()).digest('hex').substring(0, 44);
}

// Upload medical record
router.post('/upload', auth, requireRole('patient'), async (req, res) => {
    try {
        const { fileName, fileType, fileData, description } = req.body;

        if (!fileName || !fileData) {
            return res.status(400).json({ error: 'File data is required.' });
        }

        // Simulate IPFS upload
        const ipfsHash = simulateIPFSHash(fileData);

        // Simulate blockchain transaction
        const blockchainTxHash = simulateBlockchainHash({ ipfsHash, userId: req.user._id, fileName });

        // Simple encryption simulation
        const encryptionKey = uuidv4();

        const record = new MedicalRecord({
            userId: req.user._id,
            fileName,
            fileType: fileType || 'application/pdf',
            fileData: fileData.substring(0, 200) + '...', // Store truncated preview
            ipfsHash,
            blockchainTxHash,
            blockchainVerified: true,
            encryptionKey,
            description: description || ''
        });

        await record.save();
        res.status(201).json({
            message: 'Medical record uploaded & secured on blockchain!',
            record: {
                id: record._id,
                fileName: record.fileName,
                ipfsHash: record.ipfsHash,
                blockchainTxHash: record.blockchainTxHash,
                blockchainVerified: record.blockchainVerified,
                createdAt: record.createdAt
            }
        });
    } catch (err) {
        res.status(500).json({ error: 'Server error: ' + err.message });
    }
});

// Get patient records
router.get('/my', auth, requireRole('patient'), async (req, res) => {
    try {
        const records = await MedicalRecord.find({ userId: req.user._id })
            .select('-fileData -encryptionKey')
            .sort({ createdAt: -1 });
        res.json({ records });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Get patient records (for doctor with access)
router.get('/patient/:patientId', auth, requireRole('doctor'), async (req, res) => {
    try {
        const records = await MedicalRecord.find({
            userId: req.params.patientId,
            accessGranted: req.user._id
        }).select('-fileData -encryptionKey').sort({ createdAt: -1 });
        res.json({ records });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Grant doctor access
router.post('/grant-access', auth, requireRole('patient'), async (req, res) => {
    try {
        const { recordId, doctorId } = req.body;
        const record = await MedicalRecord.findOne({ _id: recordId, userId: req.user._id });
        if (!record) return res.status(404).json({ error: 'Record not found.' });

        if (!record.accessGranted.includes(doctorId)) {
            record.accessGranted.push(doctorId);
            await record.save();
        }

        res.json({ message: 'Doctor access granted.', blockchainTxHash: simulateBlockchainHash({ action: 'grantAccess', recordId, doctorId }) });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Revoke doctor access
router.post('/revoke-access', auth, requireRole('patient'), async (req, res) => {
    try {
        const { recordId, doctorId } = req.body;
        const record = await MedicalRecord.findOne({ _id: recordId, userId: req.user._id });
        if (!record) return res.status(404).json({ error: 'Record not found.' });

        record.accessGranted = record.accessGranted.filter(id => id.toString() !== doctorId);
        await record.save();

        res.json({ message: 'Doctor access revoked.', blockchainTxHash: simulateBlockchainHash({ action: 'revokeAccess', recordId, doctorId }) });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Verify record on blockchain
router.get('/verify/:recordId', auth, async (req, res) => {
    try {
        const record = await MedicalRecord.findById(req.params.recordId).select('blockchainTxHash ipfsHash blockchainVerified fileName createdAt');
        if (!record) return res.status(404).json({ error: 'Record not found.' });

        res.json({
            verified: record.blockchainVerified,
            blockchainTxHash: record.blockchainTxHash,
            ipfsHash: record.ipfsHash,
            fileName: record.fileName,
            timestamp: record.createdAt
        });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
