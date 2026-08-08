import uuid
from sqlalchemy import Column, String, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.types import JSON
from ..database import Base


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))

    # FK to users
    user_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )

    full_name = Column(String(255), nullable=False)
    specialization = Column(String(255), nullable=False)

    # JSONB: {"mon": ["09:00-12:00", "14:00-17:00"], "tue": [...], ...}
    available_hours = Column(
        JSON,
        nullable=True,
        default=lambda: {"mon": ["09:00-12:00", "14:00-17:00"], "wed": ["09:00-12:00"], "fri": ["14:00-17:00"]},
    )

    # Relationships
    user = relationship("User", back_populates="doctor_profile")
    assigned_patients = relationship("Patient", back_populates="assigned_doctor")
    appointments = relationship("Appointment", back_populates="doctor")
    uploaded_records = relationship("MedicalRecord", back_populates="doctor")

    def __repr__(self):
        return f"<Doctor {self.full_name} [{self.specialization}]>"
