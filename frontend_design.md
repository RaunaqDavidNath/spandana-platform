
# Website title: Spandana - Frontend Architecture & UI/UX Specification

## 1. Executive Overview & Design System
This document serves as the complete frontend architectural blueprint and design specification for Spandana. The frontend is built with **React / Next.js** and **Ant Design (AntD)**, ensuring an accessible, responsive, and secure UI for three primary user roles: **Patients**, **Doctors**, and **System Managers**.

### Design Principles & Theme Configuration
- **Primary Color:** `#005A9C` (Medical Deep Blue - instills trust and professionalism)
- **Secondary Accent:** `#00A896` (Health Teal - highlights active statuses and progress)
- **Emergency Alert Accent:** `#D90429` (High Contrast Red - strictly for emergency actions)
- **Background Palette:** `#F4F7F6` (Clean Neutral Grey/Off-White)
- **Typography:** Inter / system-ui, readable line-height (1.5 min), clear font hierarchy (`h1: 24px`, `h2: 20px`, `h3: 16px`, `body: 14px`).

---

## 2. Global Layout & Routing Rules

### Route Security Matrix
| Route Path | Role Allowed | Component View |
| :--- | :--- | :--- |
| `/login` | Public | Authentication Form |
| `/patient/dashboard` | Patient | Patient Dashboard & Metrics |
| `/patient/appointments` | Patient | Appointment Booking & History |
| `/patient/records` | Patient | Medical Scans & Prescriptions |
| `/doctor/dashboard` | Doctor | Doctor Overview & Request Queue |
| `/doctor/patients` | Doctor | Assigned Patient Directory |
| `/doctor/patient/:id` | Doctor | Individual Patient Medical History |
| `/manager/dashboard` | System Manager | Global Analytics & Emergency Log |
| `/manager/users` | System Manager | User Provisioning & Assignment |

---

## 3. UI Component Specifications by Dashboard

### 3.1 Patient Portal (`/patient/*`)
1. **Header & Navigation Bar:**
   - Quick Access Emergency Button (`AntD Button type="primary" danger` with pulsing pulse indicator).
   - Profile avatar with logged-in user details and logout dropdown.
2. **Dashboard Summary Cards (`/patient/dashboard`):**
   - **Next Appointment:** Countdown widget with doctor name, specialty, and reschedule option.
   - **Active Prescriptions:** List view showing daily dosage and active status tags.
   - **Doctor Messages:** Brief notification list showing latest notes or required actions.
3. **Appointment Scheduling Component (`/patient/appointments`):**
   - Interactive calendar (`AntD Calendar` or `DatePicker`) with available time slots.
   - Doctor selection dropdown filtered by specialty.
   - Request submission modal with symptom description input.
4. **Emergency Escalation Modal:**
   - One-click trigger confirmation box.
   - Immediate feedback feedback loop with dynamic status (`Alert Sent to Manager & Assigned Doctor`).

### 3.2 Doctor Portal (`/doctor/*`)
1. **Assigned Patient Table (`/doctor/patients`):**
   - `AntD Table` featuring sortable columns: Patient Name, Age, Last Visit, Status, Actions.
   - Filterable search bar by patient ID or name.
   - Action item: "View History & Uploads" (navigates to `/doctor/patient/:id`).
2. **Patient History & Session Upload Page (`/doctor/patient/:id`):**
   - **Tab 1: Medical Timeline:** Interactive vertical timeline detailing past visits, symptoms, and diagnoses.
   - **Tab 2: Lab & Scan Records:** Gallery/List of PDF reports and DICOM/JPEG scans with full-screen preview.
   - **Tab 3: Upload Session Data:** `AntD Upload.Dragger` component with drag-and-drop for medical documents, session type tagger, and doctor clinical notes box.
3. **Appointment Management Drawer:**
   - Queue of incoming appointment requests with `Approve` and `Reject` buttons.
   - "Push Appointment Request" trigger to notify a patient that a follow-up visit is required.

### 3.3 System Manager Portal (`/manager/*`)
1. **Global Control Center (`/manager/dashboard`):**
   - Key Performance Indicators (KPIs): Total Active Patients, Total Doctors, Pending Appointments Today, Active Emergency Alerts.
2. **User & Access Management Table (`/manager/users`):**
   - Full CRUD table to provision new Doctor accounts and deactivate accounts.
   - **Doctor-Patient Assignment Matrix:** Selectable transfer list (`AntD Transfer`) to map patients to designated primary care doctors.
3. **Real-Time Emergency Monitor Log:**
   - Live stream table of high-priority emergency flags showing timestamp, patient ID, assigned doctor, location, and resolution status toggle.

---

## 4. Frontend State Management & API Integration
- **Auth Token Management:** JWT stored in secure HttpOnly cookies or encrypted `localStorage`. Dynamic header injection via Axios/Fetch interceptor.
- **Role Guards:** Higher-Order Component (`<ProtectedRoute allowedRoles={['DOCTOR']} />`) wrapping restricted view trees.
- **File Upload Stream:** Asynchronous chunked loading with loading progress bars using `AntD Progress`.
