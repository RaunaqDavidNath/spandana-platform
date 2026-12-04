from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from ..models.appointment import AppointmentStatus


class AppointmentCreate(BaseModel):
    doctor_id: str
    appointment_date: datetime
    appointment_type: Optional[str] = "TMD Risk Assessment"
    symptom_description: Optional[str] = None


class DoctorAppointmentCreate(BaseModel):
    """A doctor booking a visit for one of their own patients — the doctor is
    taken from the auth token, so only the patient needs naming."""
    patient_id: str
    appointment_date: datetime
    appointment_type: Optional[str] = "Doctor Follow-up"
    symptom_description: Optional[str] = None


class AppointmentUpdate(BaseModel):
    status: Optional[AppointmentStatus] = None
    notes: Optional[str] = None
    appointment_date: Optional[datetime] = None


class AppointmentOut(BaseModel):
    id: str
    patient_id: str
    doctor_id: str
    appointment_date: datetime
    status: AppointmentStatus
    appointment_type: Optional[str] = None
    symptom_description: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime

    # Denormalized display fields
    patient_name: Optional[str] = None
    doctor_name: Optional[str] = None

    model_config = {"from_attributes": True}
