# Spandana – Craniofacial & Neuromuscular Health Platform (CPG No. 297)

[![FastAPI](https://img.shields.io/badge/FastAPI-0.141.1-009688?style=flat&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?style=flat&logo=react)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.0-646CFF?style=flat&logo=vite)](https://vitejs.dev/)
[![Ant Design](https://img.shields.io/badge/Ant%20Design-5.29.3-0170FE?style=flat&logo=antdesign)](https://ant.design/)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat&logo=python)](https://www.python.org/)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00?style=flat&logo=python)](https://www.sqlalchemy.org/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Spandana** is a digital health diagnostic platform designed to quantify jaw neuromuscular dysfunction and assess **Temporomandibular Disorder (TMD)** risk. By integrating surface electromyography (sEMG), acoustic joint vibration analysis, and jaw kinematics into an objective digital workflow, Spandana replaces subjective clinical surveys with standardized, data-driven diagnostic pipelines.

---

## 📋 Table of Contents

- [Executive Overview & Vision](#-executive-overview--vision)
- [Key Features by User Role](#-key-features-by-user-role)
  - [Patient Portal](#1-patient-portal-patient)
  - [Doctor & Specialist Portal](#2-doctor--specialist-portal-doctor)
  - [System Manager Portal](#3-system-manager-portal-manager)
- [Technology Architecture](#-technology-architecture)
- [Repository Structure](#-repository-structure)
- [Domain Data Model & Metrics](#-domain-data-model--metrics)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Backend Setup](#1-backend-setup)
  - [Frontend Setup](#2-frontend-setup)
- [Running the Application](#-running-the-application)
- [Pre-configured Demo User Accounts](#-pre-configured-demo-user-accounts)
- [API Reference & Documentation](#-api-reference--documentation)
- [Git & Pushing to GitHub](#-git--pushing-to-github)
- [License](#-license)

---

## 🎯 Executive Overview & Vision

Traditional assessment of Temporomandibular Disorders (TMD) heavily relies on patient self-reports and visual clinical examinations. **Spandana (CPG No. 297)** bridges the gap between patient symptoms and clinical diagnostics by capturing objective biomechanical and electrophysiological sensor data:

1. **Surface Electromyography (sEMG):** Quantifies Masseter & Temporalis muscle activity, asymmetry, and muscle fatigue index.
2. **Jaw Movement Kinematics:** Measures maximum unassisted jaw opening (mm), range of motion (ROM), and lateral deviations.
3. **Acoustic Joint Analysis:** Detects TMJ joint clicks, popping timestamps, and crepitus grinding noise.
4. **Standardized TMD Risk Score (0–100):** Calculates an automated risk category (`LOW`, `MODERATE`, `HIGH`) to assist clinicians in targeted therapeutic planning.

---

## ✨ Key Features by User Role

### 1. Patient Portal (`/patient/*`)
- **Diagnostic Dashboard:** View individualized TMD Risk Score, risk trend history over time, and primary complaints summary.
- **Symptom Logging:** Track daily jaw pain severity (VAS scale 1–10), morning stiffness, and jaw locking episodes.
- **Therapy & Exercise Tracker:** Access prescribed neuromuscular exercises (e.g., isometric resistance, jaw relaxation) with completion logging.
- **Appointment Scheduling:** Book follow-up appointments with assigned specialists based on real-time availability.
- **Medical Records Vault:** Access uploaded session reports, lab results, and clinical prescriptions.
- **Emergency Escalation Button:** Instant one-click alert button with pulsing UI feedback that escalates acute pain or jaw lock incidents directly to the system manager and assigned physician.

### 2. Doctor & Specialist Portal (`/doctor/*`)
- **Assigned Patient Roster:** Searchable and filterable directory of patients with quick risk status indicators.
- **Multimodal Session Analytics:** Aligned time-series visualizers displaying sEMG waveforms, acoustic click event markers, and kinematic jaw tracking during biting/opening tasks.
- **Session Data Upload:** Drag-and-drop document uploader (`AntD Upload.Dragger`) supporting PDF lab reports, DICOM/JPEG scans, and detailed clinical notes.
- **Therapeutic & Exercise Prescription:** Assign custom rehabilitation routines and set progress checkpoints.
- **Appointment Request Queue:** Review, accept, decline, or reschedule incoming patient appointment requests.

### 3. System Manager Portal (`/manager/*`)
- **Global Control Center:** Real-time KPI dashboards tracking total active patients, doctors, pending appointment requests, and open emergency flags.
- **User Provisioning (CRUD):** Create, update, activate, or deactivate Doctor, Patient, and Manager accounts.
- **Doctor-Patient Assignment Matrix:** Dynamic transfer list to assign or reassign patients to primary attending doctors.
- **Real-Time Emergency Monitor:** Live log stream of active emergency alerts displaying timestamp, patient details, assigned doctor, location, and resolution status toggles.

---

## 🛠️ Technology Architecture

### Frontend
- **Framework:** [React 18](https://react.dev/) initialized with [Vite](https://vitejs.dev/)
- **UI Design System:** [Ant Design (AntD v5)](https://ant.design/) featuring custom theme tokens (`#005A9C` Deep Medical Blue, `#00A896` Health Teal, `#D90429` Emergency Red)
- **Data Visualization:** [Recharts](https://recharts.org/) for sEMG waveforms, joint acoustics, and kinematic charts
- **Icons & Routing:** [Lucide React](https://lucide.dev/), `@ant-design/icons`, [React Router DOM v6](https://reactrouter.com/)
- **State & HTTP Management:** React Context API (`AuthContext`, `DataProvider`), Axios with request/response interceptors

### Backend
- **Framework:** [FastAPI](https://fastapi.tiangolo.com/) (Python 3.11+) with async request handling
- **ORM & Database:** [SQLAlchemy 2.0](https://www.sqlalchemy.org/) with [Pydantic v2](https://docs.pydantic.dev/) validation
- **Database Support:** [SQLite](https://www.sqlite.org/) (zero-config local development) / [PostgreSQL](https://www.postgresql.org/) (production ready)
- **Security & Authentication:** OAuth2 with Password Bearer, JWT tokens (HS256/RS256), Passlib with Bcrypt password hashing
- **File Management & Uploads:** Static file hosting with local storage fallback (`/uploads`) and S3-compatible cloud storage support

---

## 📁 Repository Structure

```
capstone-website/
├── README.md                      # Comprehensive project documentation
├── .gitignore                     # Master git ignore configuration
├── project_context.md             # Domain specification & diagnostic data model
├── backend_and_database.md        # Backend architecture & database schema spec
├── frontend_design.md             # Frontend UI/UX architecture & design spec
├── demo_users.md                  # Pre-configured demo user accounts & credentials
├── spandana.db                    # SQLite database (auto-generated)
├── uploads/                       # Root file uploads directory
│
├── backend/                       # FastAPI Backend Application
│   ├── app/
│   │   ├── auth/                  # Password hashing & JWT token security modules
│   │   ├── models/                # SQLAlchemy database models (User, Patient, Doctor, etc.)
│   │   ├── routers/               # REST API Routers (auth, patient, doctor, manager)
│   │   ├── schemas/               # Pydantic data serialization & validation schemas
│   │   ├── config.py              # Application settings via pydantic-settings
│   │   ├── database.py            # Database session engine & connection setup
│   │   ├── main.py                # FastAPI entry point, CORS, and static file mounts
│   │   └── seed.py                # Database seeding script for initial demo data
│   ├── .env.example               # Template environment configuration file
│   ├── pyproject.toml             # Python dependency requirements (uv / poetry compatible)
│   ├── requirements.txt           # Pip dependency file
│   └── run.py                     # Uvicorn server launcher
│
└── frontend/                      # React + Vite Frontend Application
    ├── src/
    │   ├── components/            # Reusable UI components (Layout, ProtectedRoute, Modals)
    │   ├── context/               # AuthContext & DataProvider state providers
    │   ├── pages/                 # Role-based page views
    │   │   ├── Login.jsx          # User authentication view
    │   │   ├── patient/           # Patient dashboard, appointments, and records
    │   │   ├── doctor/            # Doctor dashboard, patient directory, & detailed diagnostics
    │   │   └── manager/           # System Manager dashboard & user management matrix
    │   ├── styles/                # CSS design system & custom theme variables
    │   ├── App.jsx                # Main route definitions & AntD ConfigProvider
    │   └── main.jsx               # React DOM rendering entry point
    ├── index.html                 # Main HTML template
    ├── vite.config.js             # Vite dev server configuration
    └── package.json               # Node.js dependencies & scripts
```

---

## 📊 Domain Data Model & Metrics

Spandana standardizes diagnostic data into structured payloads. Below is an example payload captured during a patient diagnostic session:

```json
{
  "patient_summary": {
    "patient_id": "PAT-2026-089",
    "name": "Ananya Sharma",
    "age": 24,
    "gender": "Female",
    "tmd_risk_level": "MODERATE",
    "tmd_risk_score": 68,
    "primary_complaints": [
      "Bilateral Masseter Stiffness",
      "Right TMJ Clicking",
      "Morning Bruxism"
    ]
  },
  "session_record": {
    "session_id": "SESS-1042",
    "timestamp": "2026-08-01T10:30:00Z",
    "kinematics": {
      "max_opening_mm": 34.5,
      "reference_range_mm": "40.0 - 55.0",
      "lateral_deviation_right_mm": 2.1,
      "lateral_deviation_left_mm": 4.8
    },
    "semg_analysis": {
      "right_masseter_rms_uv": 142.5,
      "left_masseter_rms_uv": 88.2,
      "asymmetry_index_percent": 38.1,
      "fatigue_index_hz": 52.4
    },
    "acoustic_events": [
      { "time_sec": 1.4, "type": "SINGLE_CLICK", "amplitude_db": 64.2 },
      { "time_sec": 3.8, "type": "CREPITUS", "amplitude_db": 48.0 }
    ]
  }
}
```

---

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed on your machine:
- **Python:** 3.11 or higher
- **Node.js:** 18.0 or higher (with `npm` or `yarn`)
- **Git:** Version control system

---

### 1. Backend Setup

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Create and activate a Python virtual environment:**
   - **Windows (PowerShell):**
     ```powershell
     python -m venv venv
     .\venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux:**
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment variables:**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   *(The default SQLite database URL requires zero configuration out-of-the-box).*

---

### 2. Frontend Setup

1. **Navigate to the frontend directory:**
   ```bash
   cd ../frontend
   ```

2. **Install Node modules:**
   ```bash
   npm install
   ```

---

## 💻 Running the Application

### Option A: Running Backend & Frontend Concurrently

1. **Start the FastAPI Backend Server:**
   In your terminal (with virtual environment activated in `backend/`):
   ```bash
   python run.py
   ```
   Or using Uvicorn directly:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   *The backend will automatically create tables and seed demo data on first startup.*

2. **Start the React Frontend Dev Server:**
   In a separate terminal (in `frontend/`):
   ```bash
   npm run dev
   ```

3. **Access the Application:**
   Open your browser and navigate to:
   - **Frontend App:** [http://localhost:3000](http://localhost:3000) (or `http://localhost:5173`)
   - **Backend API Docs (Swagger):** [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 🔑 Pre-configured Demo User Accounts

Use these pre-seeded accounts to test each role-specific workflow:

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **System Manager** | Ankush | `ankush@sample.com` | `samplemanager` |
| **System Manager** | Ankita | `ankita@sample.com` | `samplemanager` |
| **Doctor** | Dr. Aditi | `aditi@sample.com` | `sampledoctor` |
| **Doctor** | Dr. Krrish | `krish@sample.com` | `sampledoctor` |
| **Patient** | Raunaq | `raunaq@sample.com` | `samplepatient` |
| **Patient** | Simran | `simran@sample.com` | `samplepatient` |
| **Patient** | Rahul | `rahul@sample.com` | `samplepatient` |

---

## 📖 API Reference & Documentation

FastAPI automatically generates interactive API documentation. When the backend is running, explore:

- **Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc UI:** [http://localhost:8000/redoc](http://localhost:8000/redoc)

### Core Endpoint Categories

- `POST /api/v1/auth/login` – User authentication & JWT token issuance
- `GET /api/v1/auth/me` – Current logged-in user profile details
- `GET /api/v1/patient/dashboard` – Patient dashboard overview & TMD risk metrics
- `POST /api/v1/patient/emergency` – Trigger acute emergency alert flag
- `GET /api/v1/doctor/patients` – List assigned patients for attending doctor
- `POST /api/v1/doctor/records/upload` – Upload patient diagnostic session reports & notes
- `GET /api/v1/manager/analytics` – System-wide analytics & active emergency monitoring

---

## 📤 Git & Pushing to GitHub

To push this entire project into a new GitHub repository, run the following commands in the root directory (`capstone-website/`):

1. **Initialize Git in the root directory (if not already initialized):**
   ```bash
   git init
   ```

2. **Verify git ignore status:**
   ```bash
   git status
   ```
   *(Ensure virtual environments `venv/`, `node_modules/`, `spandana.db`, and `.env` files are ignored).*

3. **Stage and commit all project files:**
   ```bash
   git add .
   git commit -m "feat: initial commit for Spandana TMD Diagnostic Platform"
   ```

4. **Link your local repository to GitHub:**
   ```bash
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY_NAME.git
   ```

5. **Push to GitHub:**
   ```bash
   git push -u origin main
   ```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
