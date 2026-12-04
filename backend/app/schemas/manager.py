from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import date, datetime
from ..models.appointment import AppointmentStatus


class AssignDoctorRequest(BaseModel):
    """Assign a patient to a doctor. doctor_id=None unassigns the patient."""
    patient_id: str
    doctor_id: Optional[str] = None


class DoctorCreate(BaseModel):
    """Provision a new doctor account (login user + doctor profile)."""
    full_name: str
    email: EmailStr
    specialization: str
    password: str = "sampledoctor"


class PatientCreate(BaseModel):
    full_name: str = Field(min_length=1)
    email: EmailStr
    password: str = Field(min_length=6)
    date_of_birth: Optional[date] = None
    doctor_id: Optional[str] = None


class DoctorStatusUpdate(BaseModel):
    is_active: bool


class ManagerAppointmentCreate(BaseModel):
    """Manager books a patient's next visit. Booked as ACCEPTED — the front
    office scheduling it *is* the confirmation, so the doctor need not approve."""
    patient_id: str
    doctor_id: str
    appointment_date: datetime
    appointment_type: Optional[str] = "TMD Follow-up"
    symptom_description: Optional[str] = None


class ManagerAppointmentUpdate(BaseModel):
    appointment_date: Optional[datetime] = None
    status: Optional[AppointmentStatus] = None
    notes: Optional[str] = None
