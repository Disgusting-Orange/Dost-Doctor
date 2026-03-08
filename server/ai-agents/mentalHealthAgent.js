const cron = require('node-cron');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const Alert = require('../models/Alert');

// Mental health risk assessment based on behavioral patterns
const RISK_FACTORS = {
    lateNightUsage: { weight: 2, description: 'Late-night portal usage (11 PM - 5 AM)' },
    irregularLogins: { weight: 1.5, description: 'Irregular login patterns' },
    frequentVisits: { weight: 1, description: 'Excessive portal visits (anxiety behavior)' },
    missedAppointments: { weight: 2.5, description: 'Missed/cancelled appointments' },
    rapidPageVisits: { weight: 1.5, description: 'Rapid page switching (restless behavior)' }
};

function assessMentalHealthRisk(loginHistory, pageVisits, missedAppointmentCount) {
    let riskScore = 0;
    const factors = [];

    // Check late-night usage (11 PM - 5 AM)
    const recentLogins = loginHistory.filter(l =>
        new Date(l.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    );

    const lateNightLogins = recentLogins.filter(l => {
        const hour = new Date(l.timestamp).getHours();
        return hour >= 23 || hour <= 5;
    });

    if (lateNightLogins.length >= 3) {
        riskScore += RISK_FACTORS.lateNightUsage.weight * Math.min(lateNightLogins.length, 7);
        factors.push(`${lateNightLogins.length} late-night sessions in past week`);
    }

    // Check irregular login patterns (too many or too few)
    if (recentLogins.length > 20) {
        riskScore += RISK_FACTORS.frequentVisits.weight * 2;
        factors.push(`Excessive portal activity (${recentLogins.length} sessions/week)`);
    }

    // Check rapid page visits within short timeframes
    const recentPageVisits = (pageVisits || []).filter(p =>
        new Date(p.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    );

    if (recentPageVisits.length > 0) {
        let rapidSwitches = 0;
        for (let i = 1; i < recentPageVisits.length; i++) {
            const timeDiff = Math.abs(new Date(recentPageVisits[i].timestamp) - new Date(recentPageVisits[i - 1].timestamp));
            if (timeDiff < 10000) rapidSwitches++; // Less than 10 seconds
        }
        if (rapidSwitches >= 5) {
            riskScore += RISK_FACTORS.rapidPageVisits.weight * 2;
            factors.push(`Rapid page switching detected (${rapidSwitches} instances)`);
        }
    }

    // Check missed appointments
    if (missedAppointmentCount >= 2) {
        riskScore += RISK_FACTORS.missedAppointments.weight * missedAppointmentCount;
        factors.push(`${missedAppointmentCount} missed/cancelled appointments`);
    }

    // Determine risk level
    let riskLevel;
    if (riskScore >= 10) riskLevel = 'High';
    else if (riskScore >= 5) riskLevel = 'Medium';
    else riskLevel = 'Low';

    return {
        riskLevel,
        riskScore: Math.round(riskScore * 10) / 10,
        factors,
        recommendation: riskLevel === 'High'
            ? 'Immediate mental health assessment recommended. Patient shows multiple concerning behavioral patterns.'
            : riskLevel === 'Medium'
                ? 'Monitor patient closely. Consider scheduling a mental health check-in.'
                : 'No concerning behavioral patterns detected at this time.'
    };
}

async function runMentalHealthAssessment() {
    try {
        // Get all patients
        const patients = await User.find({ role: 'patient' }).select('_id name loginHistory pageVisits');

        for (const patient of patients) {
            // Count missed appointments in last 30 days
            const missedCount = await Appointment.countDocuments({
                patientId: patient._id,
                status: 'cancelled',
                date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
            });

            const assessment = assessMentalHealthRisk(
                patient.loginHistory || [],
                patient.pageVisits || [],
                missedCount
            );

            // Only alert if Medium or High risk
            if (assessment.riskLevel === 'Medium' || assessment.riskLevel === 'High') {
                const doctorIds = await Appointment.distinct('doctorId', { patientId: patient._id });

                for (const doctorId of doctorIds) {
                    // Don't duplicate alerts within 24 hours
                    const existing = await Alert.findOne({
                        doctorId,
                        patientId: patient._id,
                        type: 'mental_health',
                        createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
                    });

                    if (!existing) {
                        await new Alert({
                            doctorId,
                            patientId: patient._id,
                            type: 'mental_health',
                            severity: assessment.riskLevel === 'High' ? 'critical' : 'medium',
                            message: `Mental Health Risk: ${assessment.riskLevel} | Score: ${assessment.riskScore} | ${assessment.factors.join(', ')}`,
                            data: assessment
                        }).save();

                        console.log(`🧠 Mental Health Alert: ${patient.name} - Risk: ${assessment.riskLevel}`);
                    }
                }
            }
        }
    } catch (err) {
        // Silently handle DB not connected
    }
}

function startMentalHealthAgent() {
    // Run every hour
    cron.schedule('0 * * * *', runMentalHealthAssessment);
    console.log('🤖 Mental Health Agent: Active (checks every hour)');
}

module.exports = { startMentalHealthAgent, assessMentalHealthRisk };
