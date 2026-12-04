"""Staff upload recordings and read results. Patients read their own via /patient/screenings."""
import hashlib
import os
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ..auth.dependencies import require_role
from ..config import settings
from ..database import get_db
from ..models.patient import Patient
from ..models.screening import Screening
from ..models.user import User, UserRole
from ..services.tmd import BadRecording, run_model

router = APIRouter(prefix="/api/v1/screenings", tags=["Screenings"])

StaffRequired = require_role([UserRole.SYSTEM_MANAGER, UserRole.DOCTOR])

# Kept outside /uploads, which is served to anyone with the link.
RECORDINGS_DIR = os.path.join("data", "recordings")


def _allowed_patients(user: User, db: Session):
    query = db.query(Patient)
    if user.role == UserRole.DOCTOR:
        doctor_id = user.doctor_profile.id if user.doctor_profile else ""
        query = query.filter(Patient.assigned_doctor_id == doctor_id)
    return query


def _patient_for(user: User, patient_id: str, db: Session) -> Patient:
    patient = _allowed_patients(user, db).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found, or not assigned to you.")
    return patient


@router.get("/patients")
def selectable_patients(user: User = Depends(StaffRequired), db: Session = Depends(get_db)):
    patients = _allowed_patients(user, db).order_by(Patient.full_name).all()
    return [
        {
            "id": p.id,
            "full_name": p.full_name,
            "email": p.user.email,
            "date_of_birth": p.date_of_birth.isoformat() if p.date_of_birth else None,
        }
        for p in patients
    ]


@router.get("")
def list_screenings(patient_id: str, user: User = Depends(StaffRequired), db: Session = Depends(get_db)):
    return [s.result for s in _patient_for(user, patient_id, db).screenings]


@router.post("", status_code=201)
def create_screening(
    patient_id: str = Form(...),
    age: float = Form(..., gt=0, lt=120),
    sex: str = Form(..., pattern="^[MF]$"),
    bruxism: int = Form(..., ge=0, le=1),
    file: UploadFile = File(...),
    user: User = Depends(StaffRequired),
    db: Session = Depends(get_db),
):
    patient = _patient_for(user, patient_id, db)
    name = os.path.basename(file.filename or "")
    if not name.lower().endswith(".csv"):
        raise HTTPException(status_code=422, detail="Upload a .csv recording.")

    limit = settings.max_upload_size_mb * 1024 * 1024
    content = file.file.read(limit + 1)
    if len(content) > limit:
        raise HTTPException(status_code=413, detail=f"File is larger than {settings.max_upload_size_mb} MB.")

    digest = hashlib.sha256(content).hexdigest()
    if db.query(Screening).filter(Screening.file_hash == digest).first():
        raise HTTPException(status_code=409, detail="This exact recording has already been uploaded.")

    os.makedirs(RECORDINGS_DIR, exist_ok=True)
    stored = os.path.join(RECORDINGS_DIR, f"{uuid.uuid4()}.csv")
    with open(stored, "wb") as out:
        out.write(content)

    try:
        outcome = run_model(stored, age, sex, bruxism)
        screening = Screening(
            patient_id=patient.id, uploaded_by=user.id, age=age, sex=sex, bruxism=bruxism,
            original_filename=name, stored_file=stored, file_hash=digest, **outcome,
        )
        db.add(screening)
        db.commit()
    except BadRecording as exc:
        os.remove(stored)
        raise HTTPException(status_code=422, detail=f"Not predicted: {exc}")
    except Exception:
        os.remove(stored)
        raise
    db.refresh(screening)
    return screening.result
