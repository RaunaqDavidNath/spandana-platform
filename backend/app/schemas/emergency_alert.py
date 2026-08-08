from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from ..models.emergency_alert import AlertStatus


class EmergencyAlertCreate(BaseModel):
    reason: Optional[str] = None


class EmergencyAlertUpdate(BaseModel):
    status: AlertStatus


class EmergencyAlertOut(BaseModel):
    id: str
    patient_id: str
    status: AlertStatus
    reason: Optional[str] = None
    triggered_at: datetime
    resolved_at: Optional[datetime] = None
    resolved_by: Optional[str] = None
    patient_name: Optional[str] = None

    model_config = {"from_attributes": True}
