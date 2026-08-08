"""
Spandana Demo Data Seeder
Populates the database with realistic demo profiles matching demo_users.md.

Users:
  System Managers: Ankush (ankush@sample.com / samplemanager), Ankita (ankita@sample.com / samplemanager)
  Doctors        : Dr. Aditi (aditi@sample.com / sampledoctor), Dr. Krrish (krish@sample.com / sampledoctor)
  Patients       : Raunaq (raunaq@sample.com / samplepatient), Simran (simran@sample.com / samplepatient), Rahul (rahul@sample.com / samplepatient)
"""
import sys
import os

# Allow running as a script from backend/ directory
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from datetime import date, datetime, timezone, timedelta
from app.database import SessionLocal, engine, Base
from app.models.user import User, UserRole
from app.models.patient import Patient, TMDRiskLevel
from app.models.doctor import Doctor
from app.models.appointment import Appointment, AppointmentStatus
from app.models.medical_record import MedicalRecord
from app.models.emergency_alert import EmergencyAlert, AlertStatus
from app.auth.jwt_handler import hash_password

# Create all tables
Base.metadata.create_all(bind=engine)


def seed():
    db = SessionLocal()
    try:
        # Skip if already seeded
        if db.query(User).count() > 0:
            print("[OK] Database already seeded. Skipping.")
            return

        print("[SEED] Seeding Spandana demo database matching demo_users.md...")

        # ─────────────────────────────────────────────────────────
        # SYSTEM MANAGERS: ANKUSH, ANKITA (Password: samplemanager)
        # ─────────────────────────────────────────────────────────
        mgr_pass = hash_password("samplemanager")
        managers_data = [
            {"email": "ankush@sample.com", "name": "Ankush"},
            {"email": "ankita@sample.com", "name": "Ankita"},
        ]
        for m in managers_data:
            manager = User(
                email=m["email"],
                hashed_password=mgr_pass,
                role=UserRole.SYSTEM_MANAGER,
            )
            db.add(manager)
            db.flush()
            print(f"  [MANAGER] {m['name']}: {manager.email}")

        # ─────────────────────────────────────────────────────────
        # DOCTORS: DR. ADITI, DR. KRRISH (Password: sampledoctor)
        # ─────────────────────────────────────────────────────────
        doc_pass = hash_password("sampledoctor")
        doc_data = [
            {
                "email": "aditi@sample.com",
                "full_name": "Dr. Aditi",
                "specialization": "Radiology & sEMG Diagnostics",
                "available_hours": {
                    "mon": ["09:00-12:00", "14:00-17:00"],
                    "wed": ["09:00-12:00"],
                    "fri": ["14:00-17:00"],
                },
            },
            {
                "email": "krish@sample.com",
                "full_name": "Dr. Krrish",
                "specialization": "Craniofacial Orthopedics & TMD Specialist",
                "available_hours": {
                    "tue": ["10:00-13:00", "15:00-18:00"],
                    "thu": ["10:00-13:00"],
                },
            },
        ]

        doctors = []
        for d in doc_data:
            user = User(email=d["email"], hashed_password=doc_pass, role=UserRole.DOCTOR)
            db.add(user)
            db.flush()
            doctor = Doctor(
                user_id=user.id,
                full_name=d["full_name"],
                specialization=d["specialization"],
                available_hours=d["available_hours"],
            )
            db.add(doctor)
            db.flush()
            doctors.append(doctor)
            print(f"  [DOCTOR] {doctor.full_name} [{doctor.specialization}]")

        dr_aditi, dr_krrish = doctors

        # ─────────────────────────────────────────────────────────
        # PATIENTS: RAUNAQ, SIMRAN, RAHUL (Password: samplepatient)
        # ─────────────────────────────────────────────────────────
        patient_pass = hash_password("samplepatient")
        patient_data = [
            {
                "email": "raunaq@sample.com",
                "full_name": "Raunaq",
                "dob": date(1938, 5, 30), # Age 88
                "blood_group": "B+",
                "doctor": dr_aditi,
                "tmd_risk_score": 68.0,
                "tmd_risk_level": TMDRiskLevel.MODERATE,
                "max_opening_mm": 34.5,
                "lateral_deviation_right_mm": 2.1,
                "lateral_deviation_left_mm": 4.8,
                "right_masseter_rms_uv": 142.5,
                "left_masseter_rms_uv": 88.2,
                "asymmetry_index_percent": 38.1,
                "fatigue_index_hz": 52.4,
                "primary_complaints": ["Bilateral Masseter Stiffness", "Right TMJ Clicking", "Morning Bruxism"],
                "vas_pain_score": 6.5,
                "history": "88yo patient presents with moderate TMD symptoms. Bilateral jaw stiffness on waking, right TMJ clicking.",
            },
            {
                "email": "simran@sample.com",
                "full_name": "Simran",
                "dob": date(1961, 8, 14), # Age 65
                "blood_group": "A+",
                "doctor": dr_krrish,
                "tmd_risk_score": 84.0,
                "tmd_risk_level": TMDRiskLevel.HIGH,
                "max_opening_mm": 28.0,
                "lateral_deviation_right_mm": 4.2,
                "lateral_deviation_left_mm": 6.1,
                "right_masseter_rms_uv": 178.3,
                "left_masseter_rms_uv": 102.1,
                "asymmetry_index_percent": 54.7,
                "fatigue_index_hz": 41.2,
                "primary_complaints": ["Severe Right TMJ Pain", "Acute Jaw Lock Episodes", "Crepitus on Opening"],
                "vas_pain_score": 8.2,
                "history": "65yo high-risk TMD patient. Acute jaw locking 3x/week. Crepitus detected. Night guard prescribed.",
            },
            {
                "email": "rahul@sample.com",
                "full_name": "Rahul",
                "dob": date(1981, 3, 22), # Age 45
                "blood_group": "O+",
                "doctor": dr_aditi,
                "tmd_risk_score": 32.0,
                "tmd_risk_level": TMDRiskLevel.LOW,
                "max_opening_mm": 44.2,
                "lateral_deviation_right_mm": 1.2,
                "lateral_deviation_left_mm": 1.8,
                "right_masseter_rms_uv": 96.4,
                "left_masseter_rms_uv": 91.2,
                "asymmetry_index_percent": 14.3,
                "fatigue_index_hz": 68.9,
                "primary_complaints": ["Occasional Left TMJ Click", "Mild Morning Stiffness"],
                "vas_pain_score": 3.1,
                "history": "45yo low-risk TMD. Occasional clicking. Monitoring recommended. No acute intervention needed.",
            },
        ]

        patient_objs = []
        for pd in patient_data:
            user = User(email=pd["email"], hashed_password=patient_pass, role=UserRole.PATIENT)
            db.add(user)
            db.flush()
            patient = Patient(
                user_id=user.id,
                full_name=pd["full_name"],
                date_of_birth=pd["dob"],
                blood_group=pd["blood_group"],
                assigned_doctor_id=pd["doctor"].id,
                medical_history_summary=pd["history"],
                tmd_risk_score=pd["tmd_risk_score"],
                tmd_risk_level=pd["tmd_risk_level"],
                max_opening_mm=pd["max_opening_mm"],
                lateral_deviation_right_mm=pd["lateral_deviation_right_mm"],
                lateral_deviation_left_mm=pd["lateral_deviation_left_mm"],
                right_masseter_rms_uv=pd["right_masseter_rms_uv"],
                left_masseter_rms_uv=pd["left_masseter_rms_uv"],
                asymmetry_index_percent=pd["asymmetry_index_percent"],
                fatigue_index_hz=pd["fatigue_index_hz"],
                primary_complaints=pd["primary_complaints"],
                vas_pain_score=pd["vas_pain_score"],
            )
            db.add(patient)
            db.flush()
            patient_objs.append(patient)
            print(f"  [PATIENT] {patient.full_name} [TMD: {patient.tmd_risk_level.value} | Score: {patient.tmd_risk_score}]")

        raunaq, simran, rahul = patient_objs

        # ─────────────────────────────────────────────────────────
        # APPOINTMENTS
        # ─────────────────────────────────────────────────────────
        now = datetime.now(timezone.utc)
        appointments = [
            Appointment(
                patient_id=raunaq.id,
                doctor_id=dr_aditi.id,
                appointment_date=now + timedelta(days=3),
                appointment_type="TMD Risk Assessment — Follow-up",
                symptom_description="Increased clicking and morning jaw stiffness over past week.",
                status=AppointmentStatus.ACCEPTED,
            ),
            Appointment(
                patient_id=simran.id,
                doctor_id=dr_krrish.id,
                appointment_date=now + timedelta(days=1),
                appointment_type="Acute TMD Assessment",
                symptom_description="Jaw locked for 20 minutes yesterday. Severe pain VAS 8.2/10.",
                status=AppointmentStatus.ACCEPTED,
            ),
            Appointment(
                patient_id=rahul.id,
                doctor_id=dr_aditi.id,
                appointment_date=now + timedelta(days=7),
                appointment_type="Routine Neuromuscular Check",
                symptom_description="Mild clicking on left side. No acute symptoms.",
                status=AppointmentStatus.PENDING,
            ),
        ]
        for a in appointments:
            db.add(a)
        db.flush()
        print(f"  [APPOINTMENTS] Added {len(appointments)} appointments.")

        # ─────────────────────────────────────────────────────────
        # MEDICAL RECORDS
        # ─────────────────────────────────────────────────────────
        records = [
            MedicalRecord(
                patient_id=raunaq.id,
                doctor_id=dr_aditi.id,
                title="TMD Multimodal Session — Baseline Assessment",
                file_type="PDF",
                doctor_notes=(
                    "Baseline sEMG shows significant masseter asymmetry (38.1%). "
                    "Max jaw opening reduced to 34.5mm (ref: 40-55mm). "
                    "Single click detected at 1.4s on right TMJ."
                ),
                session_id="SESS-1042",
                semg_data={
                    "right_masseter_rms_uv": 142.5,
                    "left_masseter_rms_uv": 88.2,
                    "asymmetry_index_percent": 38.1,
                    "fatigue_index_hz": 52.4,
                },
                kinematics_data={
                    "max_opening_mm": 34.5,
                    "reference_range_mm": "40.0 - 55.0",
                    "lateral_deviation_right_mm": 2.1,
                    "lateral_deviation_left_mm": 4.8,
                },
                acoustic_events=[
                    {"time_sec": 1.4, "type": "SINGLE_CLICK", "amplitude_db": 64.2},
                    {"time_sec": 3.8, "type": "CREPITUS", "amplitude_db": 48.0},
                ],
            ),
            MedicalRecord(
                patient_id=simran.id,
                doctor_id=dr_krrish.id,
                title="Acute TMD Assessment — Jaw Lock Episode",
                file_type="PDF",
                doctor_notes=(
                    "Severe masseter hyperactivation (178.3 µV R, 102.1 µV L). "
                    "Asymmetry at 54.7% indicates significant neuromuscular imbalance. "
                    "Multiple crepitus events."
                ),
                session_id="SESS-1043",
                semg_data={
                    "right_masseter_rms_uv": 178.3,
                    "left_masseter_rms_uv": 102.1,
                    "asymmetry_index_percent": 54.7,
                    "fatigue_index_hz": 41.2,
                },
                kinematics_data={
                    "max_opening_mm": 28.0,
                    "reference_range_mm": "40.0 - 55.0",
                    "lateral_deviation_right_mm": 4.2,
                    "lateral_deviation_left_mm": 6.1,
                },
                acoustic_events=[
                    {"time_sec": 0.8, "type": "POP", "amplitude_db": 72.1},
                    {"time_sec": 2.1, "type": "CREPITUS", "amplitude_db": 61.3},
                ],
            ),
            MedicalRecord(
                patient_id=rahul.id,
                doctor_id=dr_aditi.id,
                title="Routine Screening — Normal Range",
                file_type="PDF",
                doctor_notes="All metrics within acceptable ranges. Annual follow-up.",
                session_id="SESS-1044",
                semg_data={
                    "right_masseter_rms_uv": 96.4,
                    "left_masseter_rms_uv": 91.2,
                    "asymmetry_index_percent": 14.3,
                    "fatigue_index_hz": 68.9,
                },
                kinematics_data={
                    "max_opening_mm": 44.2,
                    "reference_range_mm": "40.0 - 55.0",
                    "lateral_deviation_right_mm": 1.2,
                    "lateral_deviation_left_mm": 1.8,
                },
                acoustic_events=[
                    {"time_sec": 3.1, "type": "SINGLE_CLICK", "amplitude_db": 38.5},
                ],
            ),
        ]
        for r in records:
            db.add(r)
        db.flush()
        print(f"  [RECORDS] Added {len(records)} medical records with TMD session data.")

        # ─────────────────────────────────────────────────────────
        # EMERGENCY ALERT (for Simran)
        # ─────────────────────────────────────────────────────────
        alert = EmergencyAlert(
            patient_id=simran.id,
            reason="Acute jaw lock episode — unable to open mouth. Severe pain VAS 8.2/10.",
            status=AlertStatus.ACTIVE,
        )
        db.add(alert)
        print("  [ALERT] Added 1 active emergency alert (Simran).")

        db.commit()
        print("\n[DONE] Database seeding complete!")

    except Exception as e:
        db.rollback()
        print(f"[ERROR] Seeding failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
