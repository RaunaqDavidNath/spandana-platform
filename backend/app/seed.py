"""
Spandana Account Seeder
Creates the starting staff logins only. Patients are added by a manager.

Users:
  System Managers: Raunaq (raunaq@spandana.com / samplemanager), Ankush (ankush@sample.com / samplemanager), Ankita (ankita@sample.com / samplemanager)
  Doctors        : Dr. Aditi (aditi@sample.com / sampledoctor), Dr. Krrish (krish@sample.com / sampledoctor)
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

        print("[SEED] Seeding Spandana staff accounts...")

        # ─────────────────────────────────────────────────────────
        # SYSTEM MANAGERS: ANKUSH, ANKITA (Password: samplemanager)
        # ─────────────────────────────────────────────────────────
        mgr_pass = hash_password("samplemanager")
        managers_data = [
            {"email": "raunaq@spandana.com", "name": "Raunaq"},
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
