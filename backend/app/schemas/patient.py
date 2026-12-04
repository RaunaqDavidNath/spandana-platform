from pydantic import BaseModel
from typing import Optional, List
from datetime import date
from ..models.patient import TMDRiskLevel


class PatientOut(BaseModel):
    id: str
    user_id: str
    full_name: str
    date_of_birth: Optional[date] = None
    blood_group: Optional[str] = None
    assigned_doctor_id: Optional[str] = None
    medical_history_summary: Optional[str] = None
    location: Optional[str] = None

    # TMD Domain Fields
    tmd_risk_score: Optional[float] = None
    tmd_risk_level: Optional[TMDRiskLevel] = None
    max_opening_mm: Optional[float] = None
    lateral_deviation_right_mm: Optional[float] = None
    lateral_deviation_left_mm: Optional[float] = None
    right_masseter_rms_uv: Optional[float] = None
    left_masseter_rms_uv: Optional[float] = None
    asymmetry_index_percent: Optional[float] = None
    fatigue_index_hz: Optional[float] = None
    primary_complaints: Optional[List[str]] = None
    vas_pain_score: Optional[float] = None

    latest_screening: Optional[dict] = None

    model_config = {"from_attributes": True}


class PatientUpdate(BaseModel):
    medical_history_summary: Optional[str] = None
    blood_group: Optional[str] = None
    location: Optional[str] = None
    tmd_risk_score: Optional[float] = None
    tmd_risk_level: Optional[TMDRiskLevel] = None
    max_opening_mm: Optional[float] = None
    right_masseter_rms_uv: Optional[float] = None
    left_masseter_rms_uv: Optional[float] = None
    asymmetry_index_percent: Optional[float] = None
    primary_complaints: Optional[List[str]] = None
    vas_pain_score: Optional[float] = None


class PatientDashboard(BaseModel):
    patient: PatientOut
    upcoming_appointments: list = []
    recent_records: list = []
    active_alerts: list = []
