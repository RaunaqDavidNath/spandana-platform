from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.user import User, UserRole
from ..models.patient import Patient
from ..models.doctor import Doctor
from ..models.appointment import Appointment, AppointmentStatus
from ..models.emergency_alert import EmergencyAlert, AlertStatus
from ..schemas.emergency_alert import EmergencyAlertOut, EmergencyAlertUpdate
from ..auth.dependencies import require_role

router = APIRouter(prefix="/api/v1/manager", tags=["System Manager"])

ManagerRequired = require_role([UserRole.SYSTEM_MANAGER])


@router.get("/analytics")
def get_analytics(
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """System-wide KPI metrics for the manager dashboard."""
    total_patients = db.query(Patient).count()
    total_doctors = db.query(Doctor).count()
    pending_appointments = db.query(Appointment).filter(
        Appointment.status == AppointmentStatus.PENDING
    ).count()
    active_alerts = db.query(EmergencyAlert).filter(
        EmergencyAlert.status == AlertStatus.ACTIVE
    ).count()
    high_risk_patients = db.query(Patient).filter(
        Patient.tmd_risk_level == "HIGH"
    ).count()
    moderate_risk_patients = db.query(Patient).filter(
        Patient.tmd_risk_level == "MODERATE"
    ).count()

    # Doctor workload
    doctors = db.query(Doctor).all()
    doctor_stats = [
        {
            "doctor_id": d.id,
            "full_name": d.full_name,
            "specialization": d.specialization,
            "patient_count": len(d.assigned_patients),
        }
        for d in doctors
    ]

    return {
        "total_patients": total_patients,
        "total_doctors": total_doctors,
        "pending_appointments": pending_appointments,
        "active_emergency_alerts": active_alerts,
        "high_risk_patients": high_risk_patients,
        "moderate_risk_patients": moderate_risk_patients,
        "doctor_workload": doctor_stats,
    }


@router.post("/assign-doctor")
def assign_doctor(
    patient_id: str = Body(..., embed=True),
    doctor_id: str = Body(..., embed=True),
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """Map or reassign a patient to a doctor."""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found.")

    previous_doctor_id = patient.assigned_doctor_id
    patient.assigned_doctor_id = doctor_id
    db.commit()

    return {
        "success": True,
        "patient_id": patient_id,
        "patient_name": patient.full_name,
        "new_doctor_id": doctor_id,
        "new_doctor_name": doctor.full_name,
        "previous_doctor_id": previous_doctor_id,
    }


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
            "status": a.status.value,
            "reason": a.reason,
            "triggered_at": a.triggered_at.isoformat(),
            "resolved_at": a.resolved_at.isoformat() if a.resolved_at else None,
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


@router.get("/users")
def list_all_users(
    current_user: User = Depends(ManagerRequired),
    db: Session = Depends(get_db),
):
    """List all patients and doctors for user management."""
    patients = db.query(Patient).all()
    doctors = db.query(Doctor).all()

    return {
        "patients": [
            {
                "id": p.id,
                "full_name": p.full_name,
                "tmd_risk_level": p.tmd_risk_level.value if p.tmd_risk_level else None,
                "tmd_risk_score": p.tmd_risk_score,
                "assigned_doctor_id": p.assigned_doctor_id,
                "user_id": p.user_id,
            }
            for p in patients
        ],
        "doctors": [
            {
                "id": d.id,
                "full_name": d.full_name,
                "specialization": d.specialization,
                "patient_count": len(d.assigned_patients),
                "user_id": d.user_id,
            }
            for d in doctors
        ],
    }
