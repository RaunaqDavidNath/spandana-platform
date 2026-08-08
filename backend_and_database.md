# Medical Management Platform - Backend & Database Specification

## 1. Executive Overview & Tech Stack
This document outlines the complete backend architecture, database schema, role-based access control (RBAC), and REST API specifications for the Medical Management Platform.

### Technology Stack
- **Language & Framework:** Python 3.11+ with **FastAPI**
- **ORM & Database:** SQLAlchemy 2.0 with **PostgreSQL**
- **Authentication:** OAuth2 with Password Bearer & JWT Tokens (RS256/HS256)
- **Object Storage:** AWS S3 or Cloudinary for medical scans and PDF lab reports
- **Task Queue & Real-time Alerts:** Redis + Celery / WebSockets for immediate emergency escalation

---

## 2. Database Schema Design (PostgreSQL / SQLAlchemy)

### Entity Relationship Diagram (Conceptual Layout)
```
USERS (id, email, password_hash, role)
  ├── DOCTORS (id, user_id, specialization, schedule)
  └── PATIENTS (id, user_id, dob, blood_group, emergency_contact)

APPOINTMENTS (id, patient_id, doctor_id, appointment_date, status)
MEDICAL_RECORDS (id, patient_id, doctor_id, file_url, file_type, notes, created_at)
EMERGENCY_ALERTS (id, patient_id, status, triggered_at, resolved_at)
```

### Table Definitions & Attributes

#### `users`
- `id`: UUID (Primary Key)
- `email`: VARCHAR(255) (Unique, Indexed)
- `hashed_password`: VARCHAR(255)
- `role`: ENUM ('PATIENT', 'DOCTOR', 'SYSTEM_MANAGER')
- `is_active`: BOOLEAN (Default True)
- `created_at`: TIMESTAMP WITH TIMEZONE

#### `patients`
- `id`: UUID (Primary Key)
- `user_id`: UUID (Foreign Key -> `users.id` ON DELETE CASCADE)
- `full_name`: VARCHAR(255)
- `date_of_birth`: DATE
- `blood_group`: VARCHAR(10)
- `assigned_doctor_id`: UUID (Foreign Key -> `doctors.id`, Nullable)
- `medical_history_summary`: TEXT

#### `doctors`
- `id`: UUID (Primary Key)
- `user_id`: UUID (Foreign Key -> `users.id` ON DELETE CASCADE)
- `full_name`: VARCHAR(255)
- `specialization`: VARCHAR(255)
- `available_hours`: JSONB (e.g. `{"mon": ["09:00-12:00", "14:00-17:00"]}`)

#### `appointments`
- `id`: UUID (Primary Key)
- `patient_id`: UUID (Foreign Key -> `patients.id`)
- `doctor_id`: UUID (Foreign Key -> `doctors.id`)
- `appointment_date`: TIMESTAMP WITH TIMEZONE
- `status`: ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'COMPLETED', 'CANCELLED')
- `notes`: TEXT

#### `medical_records`
- `id`: UUID (Primary Key)
- `patient_id`: UUID (Foreign Key -> `patients.id`)
- `doctor_id`: UUID (Foreign Key -> `doctors.id`)
- `file_url`: TEXT (S3 / Cloud Storage Link)
- `file_type`: VARCHAR(50) (e.g. 'PDF', 'DICOM', 'JPEG')
- `doctor_notes`: TEXT
- `created_at`: TIMESTAMP WITH TIMEZONE

#### `emergency_alerts`
- `id`: UUID (Primary Key)
- `patient_id`: UUID (Foreign Key -> `patients.id`)
- `status`: ENUM ('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED')
- `triggered_at`: TIMESTAMP WITH TIMEZONE
- `resolved_by`: UUID (Foreign Key -> `users.id`, Nullable)

---

## 3. REST API Specification

### Authentication Endpoints
- `POST /api/v1/auth/register` - Create user account (System Manager only for Doctor creation)
- `POST /api/v1/auth/login` - Authenticate and receive JWT access & refresh tokens
- `GET /api/v1/auth/me` - Retrieve current logged-in user profile & role

### Patient Endpoints
- `GET /api/v1/patient/dashboard` - Fetch overview (next appointment, active prescriptions, recent files)
- `POST /api/v1/patient/appointments` - Request an appointment with a specified doctor
- `GET /api/v1/patient/records` - View uploaded medical scans and lab reports
- `POST /api/v1/patient/emergency` - Trigger immediate emergency alert flag

### Doctor Endpoints
- `GET /api/v1/doctor/patients` - List all assigned patients
- `GET /api/v1/doctor/patients/{patient_id}/records` - Fetch complete medical record timeline for a patient
- `POST /api/v1/doctor/records/upload` - Upload new session scan/report PDF and attach doctor notes
- `PATCH /api/v1/doctor/appointments/{appointment_id}` - Accept, decline, or push reschedule request

### System Manager Endpoints
- `GET /api/v1/manager/analytics` - System metrics summary
- `POST /api/v1/manager/assign-doctor` - Map/reassign patient to doctor
- `GET /api/v1/manager/emergencies` - View active emergency logs
- `PATCH /api/v1/manager/emergencies/{alert_id}` - Update resolution status

---

## 4. Security & Compliance Rules
- **Role-Based Access Control (RBAC):** Middleware validates JWT scope on every request. Doctors cannot access records of patients not assigned to them.
- **Data Encryption:** TLS 1.3 in transit, AES-256 for resting medical files in storage.
- **Audit Logging:** System logs all file access and record view attempts with timestamps and user IDs.
