const cron = require('node-cron');
const nodemailer = require('nodemailer');
const Appointment = require('../models/Appointment');

let transporter = null;

// Create Ethereal test email account (free, auto-generated, no signup)
async function createTransporter() {
    try {
        const testAccount = await nodemailer.createTestAccount();
        transporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false,
            auth: {
                user: testAccount.user,
                pass: testAccount.pass
            }
        });
        console.log('📧 Email transporter ready (Ethereal test account)');
        console.log(`📧 View sent emails at: https://ethereal.email/login`);
        console.log(`📧 Login: ${testAccount.user} / ${testAccount.pass}`);
        return true;
    } catch (err) {
        console.log('📧 Email service unavailable (will log reminders to console)');
        return false;
    }
}

async function sendReminderEmail(to, subject, html) {
    if (transporter) {
        try {
            const info = await transporter.sendMail({
                from: '"DOST-DOCTOR" <reminders@dost-doctor.com>',
                to,
                subject,
                html
            });
            const previewUrl = nodemailer.getTestMessageUrl(info);
            console.log(`📧 Reminder sent to ${to} | Preview: ${previewUrl}`);
            return true;
        } catch (err) {
            console.log(`📧 Email failed to ${to}: ${err.message}`);
        }
    }
    console.log(`📧 [LOG] Reminder for ${to}: ${subject}`);
    return false;
}

function generateReminderHTML(patientName, doctorName, date, slot, hoursUntil) {
    return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0;">🏥 DOST-DOCTOR</h1>
        <p style="color: #e0e0ff; margin: 5px 0 0;">Appointment Reminder</p>
      </div>
      <div style="background: #f8f9fa; padding: 20px; border: 1px solid #dee2e6; border-radius: 0 0 10px 10px;">
        <h2 style="color: #333;">Your appointment is in ${hoursUntil}!</h2>
        <div style="background: white; padding: 15px; border-radius: 8px; margin: 15px 0;">
          <p><strong>👤 Patient:</strong> ${patientName}</p>
          <p><strong>👨‍⚕️ Doctor:</strong> Dr. ${doctorName}</p>
          <p><strong>📅 Date:</strong> ${new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          <p><strong>🕐 Time:</strong> ${slot}</p>
        </div>
        <p style="color: #666; font-size: 14px;">Please arrive 10 minutes before your scheduled appointment.</p>
        <p style="color: #999; font-size: 12px;">This is an automated reminder from DOST-DOCTOR Healthcare Platform.</p>
      </div>
    </div>
  `;
}

async function checkAndSendReminders() {
    try {
        const now = new Date();
        const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const in1h = new Date(now.getTime() + 60 * 60 * 1000);

        // 24-hour reminders
        const appointments24h = await Appointment.find({
            date: { $lte: in24h, $gt: new Date(now.getTime() + 23 * 60 * 60 * 1000) },
            status: { $in: ['pending', 'confirmed'] },
            reminderSent24h: false
        }).populate('patientId', 'name email').populate('doctorId', 'name email');

        for (const apt of appointments24h) {
            if (apt.patientId && apt.doctorId) {
                const html = generateReminderHTML(apt.patientId.name, apt.doctorId.name, apt.date, apt.slot, '24 hours');
                await sendReminderEmail(apt.patientId.email, `Appointment Reminder - Tomorrow with Dr. ${apt.doctorId.name}`, html);
                await sendReminderEmail(apt.doctorId.email, `Appointment Reminder - Tomorrow with ${apt.patientId.name}`, html);
                apt.reminderSent24h = true;
                await apt.save();
            }
        }

        // 1-hour reminders
        const appointments1h = await Appointment.find({
            date: { $lte: in1h, $gt: now },
            status: { $in: ['pending', 'confirmed'] },
            reminderSent1h: false
        }).populate('patientId', 'name email').populate('doctorId', 'name email');

        for (const apt of appointments1h) {
            if (apt.patientId && apt.doctorId) {
                const html = generateReminderHTML(apt.patientId.name, apt.doctorId.name, apt.date, apt.slot, '1 hour');
                await sendReminderEmail(apt.patientId.email, `URGENT: Appointment in 1 hour with Dr. ${apt.doctorId.name}`, html);
                await sendReminderEmail(apt.doctorId.email, `URGENT: Appointment in 1 hour with ${apt.patientId.name}`, html);
                apt.reminderSent1h = true;
                await apt.save();
            }
        }

        if (appointments24h.length > 0 || appointments1h.length > 0) {
            console.log(`🤖 Appointment Agent: Sent ${appointments24h.length} (24h) + ${appointments1h.length} (1h) reminders`);
        }
    } catch (err) {
        // Silently handle DB not connected
    }
}

function startAppointmentReminder() {
    createTransporter();
    // Run every 15 minutes
    cron.schedule('*/15 * * * *', checkAndSendReminders);
    console.log('🤖 Appointment Reminder Agent: Active (checks every 15 min)');
}

module.exports = { startAppointmentReminder };
