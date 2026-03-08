const cron = require('node-cron');
const Symptom = require('../models/Symptom');
const Appointment = require('../models/Appointment');
const Alert = require('../models/Alert');
const User = require('../models/User');

// Thresholds for anomaly detection
const THRESHOLDS = {
    painSpike: 7,          // Pain level >= 7 is concerning
    sleepDrop: 3,          // Sleep quality <= 3 is concerning
    moodDrop: 3,           // Mood <= 3 is concerning
    appetiteDrop: 3,       // Appetite <= 3 is concerning
    trendDays: 3,          // Number of consecutive bad days to trigger alert
    significantChange: 3   // Change of 3+ in any metric between days
};

// Analyse patient symptoms and detect anomalies
async function analysePatientSymptoms(patientId) {
    try {
        const symptoms = await Symptom.find({ userId: patientId })
            .sort({ date: -1 })
            .limit(7); // Last 7 entries

        if (symptoms.length < 2) return [];

        const alerts = [];
        const latest = symptoms[0];
        const previous = symptoms[1];

        // Check for sudden spikes/drops
        if (latest.painLevel - previous.painLevel >= THRESHOLDS.significantChange) {
            alerts.push({
                type: 'health',
                severity: latest.painLevel >= 8 ? 'critical' : 'high',
                message: `Sudden pain spike detected: ${previous.painLevel} → ${latest.painLevel}/10. Patient may need immediate attention.`,
                data: { metric: 'pain', from: previous.painLevel, to: latest.painLevel }
            });
        }

        if (previous.sleepQuality - latest.sleepQuality >= THRESHOLDS.significantChange) {
            alerts.push({
                type: 'health',
                severity: 'medium',
                message: `Significant sleep quality drop: ${previous.sleepQuality} → ${latest.sleepQuality}/10. Monitor for sleep disorders.`,
                data: { metric: 'sleep', from: previous.sleepQuality, to: latest.sleepQuality }
            });
        }

        if (previous.mood - latest.mood >= THRESHOLDS.significantChange) {
            alerts.push({
                type: 'health',
                severity: 'medium',
                message: `Significant mood drop: ${previous.mood} → ${latest.mood}/10. Consider mental health follow-up.`,
                data: { metric: 'mood', from: previous.mood, to: latest.mood }
            });
        }

        // Check for sustained concerning levels
        const recentBadDays = symptoms.slice(0, THRESHOLDS.trendDays);
        if (recentBadDays.length >= THRESHOLDS.trendDays) {
            const avgPain = recentBadDays.reduce((s, r) => s + r.painLevel, 0) / recentBadDays.length;
            const avgSleep = recentBadDays.reduce((s, r) => s + r.sleepQuality, 0) / recentBadDays.length;
            const avgMood = recentBadDays.reduce((s, r) => s + r.mood, 0) / recentBadDays.length;

            if (avgPain >= THRESHOLDS.painSpike) {
                alerts.push({
                    type: 'health',
                    severity: 'high',
                    message: `Sustained high pain levels (avg: ${avgPain.toFixed(1)}/10) over ${THRESHOLDS.trendDays} days. Possible worsening condition.`,
                    data: { metric: 'pain_trend', average: avgPain }
                });
            }

            if (avgSleep <= THRESHOLDS.sleepDrop) {
                alerts.push({
                    type: 'health',
                    severity: 'medium',
                    message: `Consistently poor sleep (avg: ${avgSleep.toFixed(1)}/10) over ${THRESHOLDS.trendDays} days. May indicate underlying issue.`,
                    data: { metric: 'sleep_trend', average: avgSleep }
                });
            }

            if (avgMood <= THRESHOLDS.moodDrop) {
                alerts.push({
                    type: 'health',
                    severity: 'high',
                    message: `Persistent low mood (avg: ${avgMood.toFixed(1)}/10) over ${THRESHOLDS.trendDays} days. Mental health assessment recommended.`,
                    data: { metric: 'mood_trend', average: avgMood }
                });
            }
        }

        // Check for relapse cycles (symptom improvement then deterioration)
        if (symptoms.length >= 5) {
            const midPoint = Math.floor(symptoms.length / 2);
            const recentAvg = symptoms.slice(0, midPoint).reduce((s, r) => s + r.painLevel, 0) / midPoint;
            const olderAvg = symptoms.slice(midPoint).reduce((s, r) => s + r.painLevel, 0) / (symptoms.length - midPoint);

            if (recentAvg > olderAvg + 2) {
                alerts.push({
                    type: 'health',
                    severity: 'medium',
                    message: `Possible relapse pattern detected. Recent pain average (${recentAvg.toFixed(1)}) is significantly higher than earlier period (${olderAvg.toFixed(1)}).`,
                    data: { metric: 'relapse', recentAvg, olderAvg }
                });
            }
        }

        return alerts;
    } catch (err) {
        return [];
    }
}

async function runHealthMonitor() {
    try {
        // Get all patients who have symptoms logged
        const patientIds = await Symptom.distinct('userId');

        for (const patientId of patientIds) {
            const alerts = await analysePatientSymptoms(patientId);

            if (alerts.length > 0) {
                // Find assigned doctors (via appointments)
                const doctorIds = await Appointment.distinct('doctorId', { patientId });

                for (const alert of alerts) {
                    for (const doctorId of doctorIds) {
                        // Don't duplicate alerts within 24 hours
                        const existing = await Alert.findOne({
                            doctorId,
                            patientId,
                            message: alert.message,
                            createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
                        });

                        if (!existing) {
                            await new Alert({
                                doctorId,
                                patientId,
                                type: alert.type,
                                severity: alert.severity,
                                message: alert.message,
                                data: alert.data
                            }).save();
                        }
                    }
                }
            }
        }
    } catch (err) {
        // Silently handle DB not connected
    }
}

function startHealthMonitor() {
    // Run every 30 minutes
    cron.schedule('*/30 * * * *', runHealthMonitor);
    console.log('🤖 Health Monitor Agent: Active (checks every 30 min)');
}

module.exports = { startHealthMonitor, analysePatientSymptoms };
