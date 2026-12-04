import uuid
import enum
from sqlalchemy import Column, String, Float, Date, ForeignKey, Text, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.types import JSON
from ..database import Base


class TMDRiskLevel(str, enum.Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"


class Patient(Base):
    """
    Patient profile model.
    Extends the base spec from backend_and_database.md with domain-specific
    TMD Neuromuscular metrics from project_context.md.
    """
    __tablename__ = "patients"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))

    # FK to users table
    user_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )

    # --- Base Fields (backend_and_database.md) ---
    full_name = Column(String(255), nullable=False)
    date_of_birth = Column(Date, nullable=True)
    blood_group = Column(String(10), nullable=True)
    assigned_doctor_id = Column(
        String(36),
        ForeignKey("doctors.id", ondelete="SET NULL"),
        nullable=True,
    )
    medical_history_summary = Column(Text, nullable=True)
    location = Column(String(255), nullable=True)  # Ward / Unit

    # --- TMD Domain Fields (project_context.md) ---
    tmd_risk_score = Column(Float, nullable=True)          # 0–100 scale
    tmd_risk_level = Column(SAEnum(TMDRiskLevel), nullable=True)

    # Jaw Kinematics
    max_opening_mm = Column(Float, nullable=True)            # Max Unassisted Opening
    lateral_deviation_right_mm = Column(Float, nullable=True)
    lateral_deviation_left_mm = Column(Float, nullable=True)

    # sEMG Analysis
    right_masseter_rms_uv = Column(Float, nullable=True)    # µV
    left_masseter_rms_uv = Column(Float, nullable=True)     # µV
    asymmetry_index_percent = Column(Float, nullable=True)
    fatigue_index_hz = Column(Float, nullable=True)         # Median Freq shift Hz

    # Clinical
    primary_complaints = Column(JSON, nullable=True)         # List[str]
    vas_pain_score = Column(Float, nullable=True)            # 0–10 VAS

    # Relationships
    user = relationship("User", back_populates="patient_profile")
    assigned_doctor = relationship("Doctor", back_populates="assigned_patients")
    appointments = relationship("Appointment", back_populates="patient", cascade="all, delete-orphan")
    medical_records = relationship("MedicalRecord", back_populates="patient", cascade="all, delete-orphan")
    emergency_alerts = relationship("EmergencyAlert", back_populates="patient", cascade="all, delete-orphan")

    screenings = relationship(
        "Screening", back_populates="patient", cascade="all, delete-orphan",
        order_by="Screening.created_at.desc()",
    )

    @property
    def latest_screening(self):
        return self.screenings[0].result if self.screenings else None

    def __repr__(self):
        return f"<Patient {self.full_name} TMD={self.tmd_risk_score}>"
