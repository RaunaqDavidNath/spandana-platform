from datetime import datetime, timezone, date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.user import User, UserRole
from ..models.patient import Patient
from ..models.doctor import Doctor
from ..models.appointment import Appointment, AppointmentStatus
from ..models.emergency_alert import EmergencyAlert, AlertStatus
from ..schemas.emergency_alert import EmergencyAlertOut, EmergencyAlertUpdate
from ..schemas.manager import (
    AssignDoctorRequest,
    DoctorCreate,
    PatientCreate,
    DoctorStatusUpdate,
    ManagerAppointmentCreate,
    ManagerAppointmentUpdate,
)
from ..auth.dependencies import require_role
from ..auth.jwt_handler import hash_password
from ..utils import as_utc as _as_utc, age as _age, appointment_out as _appointment_out, find_clash, OPEN_STATUSES

router = APIRouter(prefix="/api/v1/manager", tags=["System Manager"])

ManagerRequired = require_role([UserRole.SYSTEM_MANAGER])

# Statuses that still occupy a slot on the schedule.
OPEN_STATUSES = (AppointmentStatus.PENDING, AppointmentStatus.ACCEPTED)


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _next_appointment(patient: Patient) -> Optional[dict]:
    """Soonest upcoming visit that hasn't been declined or cancelled."""
    now = datetime.now(timezone.utc)
    upcoming = [
        a for a in patient.appointments
        if a.status in OPEN_STATUSES and _as_utc(a.appointment_date) >= now
    ]
    if not upcoming:
        return None
    return _appointment_out(min(upcoming, key=lambda a: _as_utc(a.appointment_date)))


# ─── Overview ────────────────────────────────────────────────────────────────

@router.get("/analytics")
def get_analytics(
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """System-wide KPI metrics for the manager dashboard."""
    now = datetime.now(timezone.utc)
    patients = db.query(Patient).all()
    doctors = db.query(Doctor).all()

    pending_appointments = db.query(Appointment).filter(
        Appointment.status == AppointmentStatus.PENDING
    ).count()
    active_alerts = db.query(EmergencyAlert).filter(
        EmergencyAlert.status == AlertStatus.ACTIVE
    ).count()

    unassigned_patients = [p for p in patients if p.assigned_doctor_id is None]
    unscheduled_patients = [p for p in patients if _next_appointment(p) is None]

    return {
        "total_patients": len(patients),
        "total_doctors": len(doctors),
        "active_doctors": sum(1 for d in doctors if d.user and d.user.is_active),
        "pending_appointments": pending_appointments,
        "active_emergency_alerts": active_alerts,
        "high_risk_patients": sum(1 for p in patients if p.tmd_risk_level and p.tmd_risk_level.value == "HIGH"),
        "moderate_risk_patients": sum(1 for p in patients if p.tmd_risk_level and p.tmd_risk_level.value == "MODERATE"),
        # Front-office worklist: what still needs the manager's attention.
        "unassigned_patients": len(unassigned_patients),
        "unscheduled_patients": len(unscheduled_patients),
        "doctor_workload": [
            {
                "doctor_id": d.id,
                "full_name": d.full_name,
                "specialization": d.specialization,
                "patient_count": len(d.assigned_patients),
                "is_active": d.user.is_active if d.user else True,
                "upcoming_appointments": sum(
                    1 for a in d.appointments
                    if a.status in OPEN_STATUSES and _as_utc(a.appointment_date) >= now
                ),
            }
            for d in doctors
        ],
    }


# ─── Directory ───────────────────────────────────────────────────────────────

@router.get("/users")
def list_all_users(
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """Everything the assignment desk needs: every patient with their current
    doctor and next visit, and every doctor with a live caseload count."""
    now = datetime.now(timezone.utc)
    patients = db.query(Patient).all()
    doctors = db.query(Doctor).all()

    return {
        "patients": [
            {
                "id": p.id,
                "user_id": p.user_id,
                "full_name": p.full_name,
                "email": p.user.email if p.user else None,
                "age": _age(p.date_of_birth),
                "blood_group": p.blood_group,
                "location": p.location,
                "tmd_risk_level": p.tmd_risk_level.value if p.tmd_risk_level else None,
                "tmd_risk_score": p.tmd_risk_score,
                "vas_pain_score": p.vas_pain_score,
                "primary_complaints": p.primary_complaints or [],
                "assigned_doctor_id": p.assigned_doctor_id,
                "assigned_doctor_name": p.assigned_doctor.full_name if p.assigned_doctor else None,
                "next_appointment": _next_appointment(p),
                "latest_screening": p.latest_screening,
            }
            for p in sorted(patients, key=lambda p: p.full_name.lower())
        ],
        "doctors": [
            {
                "id": d.id,
                "user_id": d.user_id,
                "full_name": d.full_name,
                "specialization": d.specialization,
                "email": d.user.email if d.user else None,
                "is_active": d.user.is_active if d.user else True,
                "patient_count": len(d.assigned_patients),
                "available_hours": d.available_hours,
                "upcoming_appointments": sum(
                    1 for a in d.appointments
                    if a.status in OPEN_STATUSES and _as_utc(a.appointment_date) >= now
                ),
            }
            for d in doctors
        ],
    }


# ─── Assignment ──────────────────────────────────────────────────────────────

@router.post("/assign-doctor")
def assign_doctor(
    payload: AssignDoctorRequest,
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """Assign, reassign, or unassign a patient. Pass doctor_id=null to clear."""
    patient = db.query(Patient).filter(Patient.id == payload.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")

    previous = patient.assigned_doctor
    previous_name = previous.full_name if previous else None

    if payload.doctor_id is None:
        patient.assigned_doctor_id = None
        new_name = None
    else:
        doctor = db.query(Doctor).filter(Doctor.id == payload.doctor_id).first()
        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor not found.")
        if doctor.user and not doctor.user.is_active:
            raise HTTPException(
                status_code=400,
                detail=f"{doctor.full_name} is deactivated and cannot take patients.",
            )
        patient.assigned_doctor_id = doctor.id
        new_name = doctor.full_name

    db.commit()

    return {
        "success": True,
        "patient_id": patient.id,
        "patient_name": patient.full_name,
        "new_doctor_id": patient.assigned_doctor_id,
        "new_doctor_name": new_name,
        "previous_doctor_name": previous_name,
    }


# ─── Patient accounts ────────────────────────────────────────────────────────

@router.post("/patients", status_code=status.HTTP_201_CREATED)
def create_patient(
    payload: PatientCreate,
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """Create a patient's login and profile."""
    email = payload.email.lower()
    if db.query(User).filter(func.lower(User.email) == email).first():
        raise HTTPException(status_code=400, detail="That email is already registered.")
    if payload.doctor_id and not db.query(Doctor).filter(Doctor.id == payload.doctor_id).first():
        raise HTTPException(status_code=404, detail="Doctor not found.")

    user = User(email=email, hashed_password=hash_password(payload.password), role=UserRole.PATIENT)
    db.add(user)
    db.flush()
    patient = Patient(
        user_id=user.id,
        full_name=payload.full_name,
        date_of_birth=payload.date_of_birth,
        assigned_doctor_id=payload.doctor_id,
    )
    db.add(patient)
    db.commit()
    return {"id": patient.id, "full_name": patient.full_name, "email": email}


# ─── Doctor management ───────────────────────────────────────────────────────

@router.post("/doctors", status_code=status.HTTP_201_CREATED)
def create_doctor(
    payload: DoctorCreate,
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """Provision a new doctor: login account + doctor profile in one step."""
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="That email is already registered.")

    user = User(
        email=payload.email,
        hashed_password=hash_password(payload.password),
        role=UserRole.DOCTOR,
    )
    db.add(user)
    db.flush()

    doctor = Doctor(
        user_id=user.id,
        full_name=payload.full_name,
        specialization=payload.specialization,
    )
    db.add(doctor)
    db.commit()
    db.refresh(doctor)

    return {
        "id": doctor.id,
        "user_id": user.id,
        "full_name": doctor.full_name,
        "specialization": doctor.specialization,
        "email": user.email,
        "is_active": user.is_active,
        "patient_count": 0,
        "upcoming_appointments": 0,
    }


@router.patch("/doctors/{doctor_id}/status")
def set_doctor_status(
    doctor_id: str,
    payload: DoctorStatusUpdate,
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """Activate or deactivate a doctor's login. Deactivating is blocked while
    patients are still on their list — reassign them first."""
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found.")
    if not doctor.user:
        raise HTTPException(status_code=400, detail="Doctor has no linked login account.")

    if not payload.is_active and len(doctor.assigned_patients) > 0:
        raise HTTPException(
            status_code=400,
            detail=(
                f"{doctor.full_name} still has {len(doctor.assigned_patients)} assigned "
                "patient(s). Reassign them before deactivating."
            ),
        )

    doctor.user.is_active = payload.is_active
    db.commit()

    return {
        "success": True,
        "doctor_id": doctor.id,
        "full_name": doctor.full_name,
        "is_active": doctor.user.is_active,
    }


# ─── Appointments ────────────────────────────────────────────────────────────

@router.get("/appointments")
def list_appointments(
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """Every appointment in the system, soonest first."""
    appointments = db.query(Appointment).all()
    ordered = sorted(appointments, key=lambda a: _as_utc(a.appointment_date))
    return [_appointment_out(a) for a in ordered]


@router.post("/appointments", status_code=status.HTTP_201_CREATED)
def create_appointment(
    payload: ManagerAppointmentCreate,
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """Book a patient's next visit from the front desk."""
    patient = db.query(Patient).filter(Patient.id == payload.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")
    doctor = db.query(Doctor).filter(Doctor.id == payload.doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found.")
    if doctor.user and not doctor.user.is_active:
        raise HTTPException(
            status_code=400,
            detail=f"{doctor.full_name} is deactivated and cannot be booked.",
        )

    when = _as_utc(payload.appointment_date)
    if when < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Appointment time is in the past.")

    # Warn-free double-booking guard: same doctor, same minute.
    clash = next(
        (
            a for a in doctor.appointments
            if a.status in OPEN_STATUSES
            and _as_utc(a.appointment_date).replace(second=0, microsecond=0)
            == when.replace(second=0, microsecond=0)
        ),
        None,
    )
    if clash:
        raise HTTPException(
            status_code=409,
            detail=(
                f"{doctor.full_name} already has an appointment at that time "
                f"({clash.patient.full_name if clash.patient else 'another patient'})."
            ),
        )

    appointment = Appointment(
        patient_id=patient.id,
        doctor_id=doctor.id,
        appointment_date=when,
        appointment_type=payload.appointment_type,
        symptom_description=payload.symptom_description,
        # Booked by the front office, so it is already confirmed.
        status=AppointmentStatus.ACCEPTED,
    )
    db.add(appointment)
    db.commit()
    db.refresh(appointment)

    return _appointment_out(appointment)


@router.patch("/appointments/{appointment_id}")
def update_appointment(
    appointment_id: str,
    payload: ManagerAppointmentUpdate,
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """Reschedule or cancel an existing appointment."""
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found.")

    if payload.appointment_date is not None:
        when = _as_utc(payload.appointment_date)
        if when < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Appointment time is in the past.")
        appointment.appointment_date = when
    if payload.status is not None:
        appointment.status = payload.status
    if payload.notes is not None:
        appointment.notes = payload.notes

    db.commit()
    db.refresh(appointment)
    return _appointment_out(appointment)


# ─── Emergencies ─────────────────────────────────────────────────────────────

@router.get("/emergencies")
def list_emergencies(
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """View all active and recent emergency alert logs."""
    alerts = (
        db.query(EmergencyAlert)
        .order_by(EmergencyAlert.triggered_at.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": a.id,
            "patient_id": a.patient_id,
            "patient_name": a.patient.full_name if a.patient else "Unknown",
            "assigned_doctor_name": (
                a.patient.assigned_doctor.full_name
                if a.patient and a.patient.assigned_doctor else None
            ),
            "location": a.patient.location if a.patient else None,
            "status": a.status.value,
            "reason": a.reason,
            "triggered_at": _as_utc(a.triggered_at).isoformat(),
            "resolved_at": _as_utc(a.resolved_at).isoformat() if a.resolved_at else None,
        }
        for a in alerts
    ]


@router.patch("/emergencies/{alert_id}", response_model=EmergencyAlertOut)
def update_emergency(
    alert_id: str,
    payload: EmergencyAlertUpdate,
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """Update the resolution status of an emergency alert."""
    alert = db.query(EmergencyAlert).filter(EmergencyAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Emergency alert not found.")

    alert.status = payload.status
    if payload.status == AlertStatus.RESOLVED:
        alert.resolved_at = datetime.now(timezone.utc)
        alert.resolved_by = current_user.id

    db.commit()
    db.refresh(alert)

    out = EmergencyAlertOut.model_validate(alert)
    if alert.patient:
        out.patient_name = alert.patient.full_name
    return out
