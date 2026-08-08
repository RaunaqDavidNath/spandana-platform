from pydantic import BaseModel
from typing import Optional, Dict, List, Any


class DoctorOut(BaseModel):
    id: str
    user_id: str
    full_name: str
    specialization: str
    available_hours: Optional[Dict[str, List[str]]] = None
    assigned_patient_count: Optional[int] = None

    model_config = {"from_attributes": True}


class DoctorUpdate(BaseModel):
    specialization: Optional[str] = None
    available_hours: Optional[Dict[str, List[str]]] = None
