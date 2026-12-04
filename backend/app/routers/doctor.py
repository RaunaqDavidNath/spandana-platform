import os
import uuid
import shutil
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.user import User, UserRole
from ..models.doctor import Doctor
from ..models.patient import Patient
from ..models.appointment import Appointment, AppointmentStatus
from ..models.medical_record import MedicalRecord
from ..models.emergency_alert import EmergencyAlert
from ..schemas.doctor import DoctorOut
from ..schemas.patient import PatientOut
from ..schemas.appointment import AppointmentOut, AppointmentUpdate, DoctorAppointmentCreate
from ..schemas.medical_record import MedicalRecordOut
from ..auth.dependencies import require_role
from ..config import settings
from ..utils import as_utc, appointment_out, find_clash, OPEN_STATUSES

from datetime import datetime, timezone

import json

router = APIRouter(prefix="/api/v1/doctor", tags=["Doctor"])

DoctorRequired = require_role([UserRole.DOCTOR])


def _get_doctor_or_404(user: User, db: Session) -> Doctor:
    doctor = db.query(Doctor).filter(Doctor.user_id == user.id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found.")
    return doctor


@router.get("/patients", response_model=List[PatientOut])
def list_patients(
    current_user: User = Depends(DoctorRequired),
    db: Session = Depends(get_db),
):
    """List all patients assigned to this doctor with TMD metrics."""
    doctor = _get_doctor_or_404(current_user, db)
    patients = db.query(Patient).filter(Patient.assigned_doctor_id == doctor.id).all()
    return [PatientOut.model_validate(p) for p in patients]


@router.get("/patients/{patient_id}/records")
def get_patient_records(
    patient_id: str,
    current_user: User = Depends(DoctorRequired),
    db: Session = Depends(get_db),
):
    """
    Fetch the complete multimodal session timeline for an assigned patient.
    RBAC: doctors cannot access records of patients not assigned to them.
    """
    doctor = _get_doctor_or_404(current_user, db)
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")
    if patient.assigned_doctor_id != doctor.id:
        raise HTTPException(
            status_code=403,
            detail="Access denied. This patient is not assigned to you.",
        )

    records = (
        db.query(MedicalRecord)
        .filter(MedicalRecord.patient_id == patient_id)
        .order_by(MedicalRecord.created_at.desc())
        .all()
    )

    return {
        "patient": PatientOut.model_validate(patient),
        "records": [
            {
                "id": r.id,
                "title": r.title,
                "session_id": r.session_id,
                "file_url": r.file_url,
                "file_type": r.file_type,
                "doctor_notes": r.doctor_notes,
                "doctor_name": r.doctor.full_name if r.doctor else None,
                "semg_data": r.semg_data,
                "kinematics_data": r.kinematics_data,
                "acoustic_events": r.acoustic_events,
                "created_at": as_utc(r.created_at).isoformat(),
            }
            for r in records
        ],
    }


@router.post("/records/upload", status_code=201)
async def upload_record(
    patient_id: str = Form(...),
    title: str = Form(...),
    doctor_notes: Optional[str] = Form(None),
    session_payload: Optional[str] = Form(None),  # JSON string of SessionPayload
    file: Optional[UploadFile] = File(None),
    current_user: User = Depends(DoctorRequired),
    db: Session = Depends(get_db),
):
    """
    Upload a new session scan/report PDF and attach multimodal sEMG/kinematics/acoustic data.
    """
    doctor = _get_doctor_or_404(current_user, db)
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient or patient.assigned_doctor_id != doctor.id:
        raise HTTPException(
            status_code=403,
            detail="Access denied. Patient not assigned to you.",
        )

    # Save uploaded file locally
    file_url = None
    file_type = None
    if file and file.filename:
        os.makedirs(settings.upload_dir, exist_ok=True)
        ext = file.filename.rsplit(".", 1)[-1].upper() if "." in file.filename else "BIN"
        dest_filename = f"{uuid.uuid4()}.{ext.lower()}"
        dest_path = os.path.join(settings.upload_dir, dest_filename)
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        file_url = f"/uploads/{dest_filename}"
        file_type = ext

    # Parse multimodal session payload
    semg_data = None
    kinematics_data = None
    acoustic_events = None
    session_id = None

    if session_payload:
        sp = json.loads(session_payload)
        session_id = sp.get("session_id")
        semg_data = sp.get("semg_data")
        kinematics_data = sp.get("kinematics_data")
        acoustic_events = sp.get("acoustic_events")

    record = MedicalRecord(
        patient_id=patient_id,
        doctor_id=doctor.id,
        title=title,
        file_url=file_url,
        file_type=file_type,
        doctor_notes=doctor_notes,
        session_id=session_id or f"SESS-{uuid.uuid4().hex[:4].upper()}",
        semg_data=semg_data,
        kinematics_data=kinematics_data,
        acoustic_events=acoustic_events,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "id": record.id,
        "title": record.title,
        "session_id": record.session_id,
        "file_url": record.file_url,
        "message": "Record uploaded successfully.",
    }


@router.patch("/appointments/{appointment_id}", response_model=AppointmentOut)
def update_appointment(
    appointment_id: str,
    payload: AppointmentUpdate,
    current_user: User = Depends(DoctorRequired),
    db: Session = Depends(get_db),
):
    """Accept, decline, complete, or reschedule an appointment."""
    doctor = _get_doctor_or_404(current_user, db)
    appt = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.doctor_id == doctor.id,
    ).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")

    if payload.status:
        appt.status = payload.status
    if payload.notes:
        appt.notes = payload.notes
    if payload.appointment_date:
        appt.appointment_date = payload.appointment_date

    db.commit()
    db.refresh(appt)

    out = AppointmentOut.model_validate(appt)
    if appt.patient:
        out.patient_name = appt.patient.full_name
    return out


@router.get("/appointments")
def get_appointments(
    current_user: User = Depends(DoctorRequired),
    db: Session = Depends(get_db),
):
    """Every appointment for this doctor, soonest first.

    Uses the same shape as the manager's list, so both dashboards read
    identical data for the same visit.
    """
    doctor = _get_doctor_or_404(current_user, db)
    appointments = db.query(Appointment).filter(Appointment.doctor_id == doctor.id).all()
    ordered = sorted(appointments, key=lambda a: as_utc(a.appointment_date))
    return [appointment_out(a) for a in ordered]


@router.post("/appointments", status_code=201)
def create_appointment(
    payload: DoctorAppointmentCreate,
    current_user: User = Depends(DoctorRequired),
    db: Session = Depends(get_db),
):
    """Doctor books a visit for one of their own patients.

    Written straight to the shared appointments table, so it shows up on the
    manager's desk the moment it is saved.
    """
    doctor = _get_doctor_or_404(current_user, db)
    patient = db.query(Patient).filter(Patient.id == payload.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")
    if patient.assigned_doctor_id != doctor.id:
        raise HTTPException(
            status_code=403,
            detail="Access denied. This patient is not assigned to you.",
        )

    when = as_utc(payload.appointment_date)
    if when < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Appointment time is in the past.")

    clash = find_clash(doctor, when)
    if clash:
        raise HTTPException(
            status_code=409,
            detail=(
                "You already have an appointment at that time "
                f"({clash.patient.full_name if clash.patient else 'another patient'})."
            ),
        )

    appointment = Appointment(
        patient_id=patient.id,
        doctor_id=doctor.id,
        appointment_date=when,
        appointment_type=payload.appointment_type or "Doctor Follow-up",
        symptom_description=payload.symptom_description,
        # The doctor scheduling it is the confirmation.
        status=AppointmentStatus.ACCEPTED,
    )
    db.add(appointment)
    db.commit()
    db.refresh(appointment)
    return appointment_out(appointment)


@router.get("/emergencies")
def list_emergencies(
    current_user: User = Depends(DoctorRequired),
    db: Session = Depends(get_db),
):
    """Emergency alerts raised by this doctor's own patients."""
    doctor = _get_doctor_or_404(current_user, db)
    patient_ids = [p.id for p in doctor.assigned_patients]
    if not patient_ids:
        return []

    alerts = (
        db.query(EmergencyAlert)
        .filter(EmergencyAlert.patient_id.in_(patient_ids))
        .order_by(EmergencyAlert.triggered_at.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": a.id,
            "patient_id": a.patient_id,
            "patient_name": a.patient.full_name if a.patient else "Unknown",
            "assigned_doctor_name": doctor.full_name,
            "location": a.patient.location if a.patient else None,
            "status": a.status.value,
            "reason": a.reason,
            "triggered_at": as_utc(a.triggered_at).isoformat(),
            "resolved_at": as_utc(a.resolved_at).isoformat() if a.resolved_at else None,
        }
        for a in alerts
    ]
