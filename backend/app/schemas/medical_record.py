from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import datetime


class AcousticEvent(BaseModel):
    time_sec: float
    type: str                      # "SINGLE_CLICK" | "CREPITUS" | "POP"
    amplitude_db: float


class SEMGData(BaseModel):
    right_masseter_rms_uv: Optional[float] = None
    left_masseter_rms_uv: Optional[float] = None
    asymmetry_index_percent: Optional[float] = None
    fatigue_index_hz: Optional[float] = None


class KinematicsData(BaseModel):
    max_opening_mm: Optional[float] = None
    lateral_deviation_right_mm: Optional[float] = None
    lateral_deviation_left_mm: Optional[float] = None
    reference_range_mm: Optional[str] = "40.0 - 55.0"


class SessionPayload(BaseModel):
    """Multimodal TMD session data payload (project_context.md)"""
    session_id: Optional[str] = None
    semg_data: Optional[SEMGData] = None
    kinematics_data: Optional[KinematicsData] = None
    acoustic_events: Optional[List[AcousticEvent]] = None


class MedicalRecordCreate(BaseModel):
    title: str
    file_type: Optional[str] = None
    doctor_notes: Optional[str] = None
    session_payload: Optional[SessionPayload] = None


class MedicalRecordOut(BaseModel):
    id: str
    patient_id: str
    doctor_id: Optional[str] = None
    title: str
    file_url: Optional[str] = None
    file_type: Optional[str] = None
    doctor_notes: Optional[str] = None
    session_id: Optional[str] = None
    semg_data: Optional[Dict[str, Any]] = None
    kinematics_data: Optional[Dict[str, Any]] = None
    acoustic_events: Optional[List[Dict[str, Any]]] = None
    created_at: datetime
    doctor_name: Optional[str] = None

    model_config = {"from_attributes": True}
