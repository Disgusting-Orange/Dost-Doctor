# 🏥 DOST-DOCTOR: Intelligent Healthcare Ecosystem

A full-stack AI-powered healthcare platform connecting patients and doctors through intelligent monitoring, blockchain-secured records, and smart diagnostics.

## 🚀 Quick Start

### Prerequisites
- **Node.js** v18+
- **MongoDB** running locally (default: `mongodb://localhost:27017/dost-doctor`)

### 1. Start Backend
```bash
cd server
npm install
npm start
```
Server starts on **http://localhost:5000**

### 2. Start Frontend
```bash
cd client
npm install
npm run dev
```
App opens on **http://localhost:3000**

---

## 🏗️ Architecture

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router), TailwindCSS, Recharts |
| **Backend** | Node.js, Express, Mongoose |
| **Database** | MongoDB |
| **AI Agents** | Node-cron based autonomous agents |
| **Blockchain** | Solidity contracts (simulated layer) |
| **Email** | Nodemailer + Ethereal (free test email) |
| **Medicine API** | OpenFDA (free, no key) |
| **Myth Checker** | Built-in knowledge base (50+ myths) |

---

## 📋 Features

### Authentication
- JWT signup/login with bcrypt password hashing
- Role-based access (Patient / Doctor)
- Protected routes with middleware

### Patient Portal
- **Dashboard** — Stats cards, health trend charts, upcoming appointments
- **Symptom Tracker** — Daily logging (pain, sleep, appetite, mood) with visual analytics
- **Appointments** — Doctor selection, slot booking, inline payment
- **Medical Records** — Upload with blockchain hash + IPFS simulation, verification, doctor access control
- **Prescriptions** — View prescriptions from doctors
- **Medicine Safety Chat** — AI chat checking drug-food interactions (OpenFDA)
- **Myth Firewall** — Verify health claims against 50+ myth database
- **Payments** — Transaction history with GPay/blockchain indicators

### Doctor Portal
- **Dashboard** — Patient stats, pie chart analytics, today's schedule, AI alerts
- **My Patients** — Patient list, symptom timeline charts, prescription management
- **Appointments** — Confirm/cancel, add consultation notes
- **AI Alerts** — Filtered view of health/mental health/appointment alerts

### AI Agents (Background Services)
1. **Appointment Reminder** — Sends email 24h/1h before (Ethereal SMTP)
2. **Health Monitor** — Detects symptom anomalies, relapse patterns
3. **Mental Health Agent** — Behavioral risk assessment (late-night usage, missed appointments)

### Blockchain
- Solidity contracts for medical records and payments
- Simulated IPFS hash generation
- Tamper-proof record verification
- Doctor access grant/revoke

### Payments
- **GPay Simulation** — Instant payment with transaction ID
- **Blockchain Payment** — Simulated on-chain transaction with hash

---

## 📁 Folder Structure

```
/client                     # Next.js Frontend
  /src/app
    /patient/dashboard      # Patient pages
    /patient/symptoms
    /patient/appointments
    /patient/records
    /patient/prescriptions
    /patient/medicine-chat
    /patient/myth-check
    /patient/payments
    /doctor/dashboard       # Doctor pages
    /doctor/patients
    /doctor/appointments
    /doctor/alerts
    /signup, /login         # Auth pages
  /src/components           # Sidebar
  /src/services             # API layer

/server                     # Express Backend
  /models                  # MongoDB schemas
  /routes                  # API routes
  /middleware               # JWT auth
  /ai-agents               # Autonomous AI agents
  /data                    # Myth database

/blockchain/contracts       # Solidity smart contracts
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/doctors` | List all doctors |
| POST | `/api/symptoms` | Log daily symptoms |
| GET | `/api/symptoms/history` | Get symptom history |
| POST | `/api/appointments` | Book appointment |
| GET | `/api/appointments/my` | Patient appointments |
| POST | `/api/records/upload` | Upload medical record |
| GET | `/api/records/verify/:id` | Verify blockchain record |
| POST | `/api/payments/gpay-simulate` | GPay payment |
| POST | `/api/payments/blockchain` | Blockchain payment |
| POST | `/api/medicine-chat` | Medicine-food interaction check |
| POST | `/api/myth-check` | Health myth verification |
| GET | `/api/alerts` | Doctor AI alerts |

---

## 🔐 Security Features
- Bcrypt password hashing
- JWT token authentication
- Role-based route protection
- Blockchain record verification
- Simulated encryption for medical records

---

## 💰 Cost

**$0** — All external APIs are completely free:
- OpenFDA: US government API, no key needed
- Myth database: Built-in, works offline
- Ethereal email: Auto-generated test accounts
- MongoDB: Local installation

---

## 📝 License
MIT
