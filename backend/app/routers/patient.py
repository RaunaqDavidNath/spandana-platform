from typing import List
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.user import User, UserRole
from ..models.patient import Patient
from ..models.appointment import Appointment, AppointmentStatus
from ..models.emergency_alert import EmergencyAlert, AlertStatus
from ..schemas.patient import PatientOut, PatientDashboard
from ..schemas.appointment import AppointmentCreate, AppointmentOut
from ..schemas.emergency_alert import EmergencyAlertCreate, EmergencyAlertOut
from ..auth.dependencies import require_role

router = APIRouter(prefix="/api/v1/patient", tags=["Patient"])

PatientRequired = require_role([UserRole.PATIENT])


def _get_patient_or_404(user: User, db: Session) -> Patient:
    patient = db.query(Patient).filter(Patient.user_id == user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found.")
    return patient


@router.get("/dashboard", response_model=PatientDashboard)
def get_dashboard(
    current_user: User = Depends(PatientRequired),
    db: Session = Depends(get_db),
):
    """Fetch patient overview: next appointment, recent records, TMD risk summary."""
    patient = _get_patient_or_404(current_user, db)

    upcoming = (
        db.query(Appointment)
        .filter(
            Appointment.patient_id == patient.id,
            Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.ACCEPTED]),
            Appointment.appointment_date >= datetime.now(timezone.utc),
        )
        .order_by(Appointment.appointment_date)
        .limit(5)
        .all()
    )

    recent_records = patient.medical_records[-5:] if patient.medical_records else []

    active_alerts = (
        db.query(EmergencyAlert)
        .filter(
            EmergencyAlert.patient_id == patient.id,
            EmergencyAlert.status == AlertStatus.ACTIVE,
        )
        .all()
    )

    return PatientDashboard(
        patient=PatientOut.model_validate(patient),
        upcoming_appointments=[
            {
                "id": a.id,
                "appointment_date": a.appointment_date.isoformat(),
                "status": a.status.value,
                "appointment_type": a.appointment_type,
                "doctor_id": a.doctor_id,
            }
            for a in upcoming
        ],
        recent_records=[
            {
                "id": r.id,
                "title": r.title,
                "file_type": r.file_type,
                "created_at": r.created_at.isoformat(),
                "tmd_risk_score": patient.tmd_risk_score,
            }
            for r in recent_records
        ],
        active_alerts=[
            {"id": a.id, "reason": a.reason, "triggered_at": a.triggered_at.isoformat()}
            for a in active_alerts
        ],
    )


@router.post("/appointments", response_model=AppointmentOut, status_code=201)
def book_appointment(
    payload: AppointmentCreate,
    current_user: User = Depends(PatientRequired),
    db: Session = Depends(get_db),
):
    """Request an appointment with a specified doctor."""
    patient = _get_patient_or_404(current_user, db)
    appointment = Appointment(
        patient_id=patient.id,
        doctor_id=payload.doctor_id,
        appointment_date=payload.appointment_date,
        appointment_type=payload.appointment_type,
        symptom_description=payload.symptom_description,
        status=AppointmentStatus.PENDING,
    )
    db.add(appointment)
    db.commit()
    db.refresh(appointment)

    out = AppointmentOut.model_validate(appointment)
    out.patient_name = patient.full_name
    return out


@router.get("/records")
def get_records(
    current_user: User = Depends(PatientRequired),
    db: Session = Depends(get_db),
):
    """View all uploaded medical records and sEMG session data."""
    patient = _get_patient_or_404(current_user, db)
    records = patient.medical_records
    return [
        {
            "id": r.id,
            "title": r.title,
            "file_type": r.file_type,
            "file_url": r.file_url,
            "session_id": r.session_id,
            "doctor_notes": r.doctor_notes,
            "semg_data": r.semg_data,
            "kinematics_data": r.kinematics_data,
            "acoustic_events": r.acoustic_events,
            "created_at": r.created_at.isoformat(),
        }
        for r in records
    ]


@router.post("/emergency", response_model=EmergencyAlertOut, status_code=201)
def trigger_emergency(
    payload: EmergencyAlertCreate,
    current_user: User = Depends(PatientRequired),
    db: Session = Depends(get_db),
):
    """Trigger an immediate emergency alert flag for the patient."""
    patient = _get_patient_or_404(current_user, db)
    alert = EmergencyAlert(
        patient_id=patient.id,
        reason=payload.reason or "Emergency alert triggered by patient",
        status=AlertStatus.ACTIVE,
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)

    out = EmergencyAlertOut.model_validate(alert)
    out.patient_name = patient.full_name
    return out
