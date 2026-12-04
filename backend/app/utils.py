"""Shared helpers for the manager and doctor routers."""
from datetime import datetime, timezone, date
from typing import Optional

from .models.appointment import Appointment, AppointmentStatus

# Statuses that still occupy a slot on a doctor's schedule.
OPEN_STATUSES = (AppointmentStatus.PENDING, AppointmentStatus.ACCEPTED)


def as_utc(dt: Optional[datetime]) -> Optional[datetime]:
    """SQLite drops tzinfo on round-trip; treat naive datetimes as UTC so
    comparisons against now() never raise."""
    if dt is None:
        return None
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


def age(dob: Optional[date]) -> Optional[int]:
    if not dob:
        return None
    today = date.today()
    return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))


def appointment_out(a: Appointment) -> dict:
    """One appointment shape shared by every role, so the doctor and the
    manager are always looking at the same fields for the same visit."""
    return {
        "id": a.id,
        "patient_id": a.patient_id,
        "patient_name": a.patient.full_name if a.patient else "Unknown",
        "doctor_id": a.doctor_id,
        "doctor_name": a.doctor.full_name if a.doctor else "Unassigned",
        "appointment_date": as_utc(a.appointment_date).isoformat(),
        "status": a.status.value,
        "appointment_type": a.appointment_type,
        "symptom_description": a.symptom_description,
        "notes": a.notes,
        "booked_by_staff": a.status == AppointmentStatus.ACCEPTED,
    }


def find_clash(doctor, when: datetime, exclude_id: Optional[str] = None) -> Optional[Appointment]:
    """Another open appointment for this doctor in the same minute."""
    slot = when.replace(second=0, microsecond=0)
    for a in doctor.appointments:
        if a.id == exclude_id or a.status not in OPEN_STATUSES:
            continue
        if as_utc(a.appointment_date).replace(second=0, microsecond=0) == slot:
            return a
    return None
