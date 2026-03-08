const mongoose = require('mongoose');

const medicalRecordSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fileName: { type: String, required: true },
    fileType: { type: String, default: '' },
    fileData: { type: String, default: '' },
    ipfsHash: { type: String, default: '' },
    blockchainTxHash: { type: String, default: '' },
    blockchainVerified: { type: Boolean, default: false },
    encryptionKey: { type: String, default: '' },
    accessGranted: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    description: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('MedicalRecord', medicalRecordSchema);
