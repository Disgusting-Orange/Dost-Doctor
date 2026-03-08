const mongoose = require('mongoose');

const symptomSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, default: Date.now },
    painLevel: { type: Number, min: 0, max: 10, required: true },
    sleepQuality: { type: Number, min: 0, max: 10, required: true },
    appetite: { type: Number, min: 0, max: 10, required: true },
    mood: { type: Number, min: 0, max: 10, required: true },
    notes: { type: String, default: '' },
    additionalSymptoms: [{ type: String }]
}, { timestamps: true });

symptomSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('Symptom', symptomSchema);
