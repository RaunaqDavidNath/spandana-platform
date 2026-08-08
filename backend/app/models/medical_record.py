import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.types import JSON
from ..database import Base


class MedicalRecord(Base):
    """
    Medical record model.
    Extends base spec (backend_and_database.md) with domain-specific
    multimodal sensor payload fields from project_context.md.
    """
    __tablename__ = "medical_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))

    patient_id = Column(
        String(36),
        ForeignKey("patients.id", ondelete="CASCADE"),
        nullable=False,
    )
    doctor_id = Column(
        String(36),
        ForeignKey("doctors.id", ondelete="SET NULL"),
        nullable=True,
    )

    # --- Base Fields (backend_and_database.md) ---
    title = Column(String(255), nullable=False)
    file_url = Column(Text, nullable=True)                   # Local path or S3 URL
    file_type = Column(String(50), nullable=True)            # 'PDF', 'DICOM', 'JPEG'
    doctor_notes = Column(Text, nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # --- TMD Multimodal Session Payload (project_context.md) ---
    session_id = Column(String(50), nullable=True)           # e.g. "SESS-1042"

    # sEMG Analysis: {right_masseter_rms_uv, left_masseter_rms_uv, asymmetry_index_percent, fatigue_index_hz}
    semg_data = Column(JSON, nullable=True)

    # Jaw Kinematics: {max_opening_mm, lateral_deviation_right_mm, lateral_deviation_left_mm, reference_range_mm}
    kinematics_data = Column(JSON, nullable=True)

    # Acoustic Events: [{time_sec, type, amplitude_db}, ...]
    acoustic_events = Column(JSON, nullable=True)

    # Relationships
    patient = relationship("Patient", back_populates="medical_records")
    doctor = relationship("Doctor", back_populates="uploaded_records")

    def __repr__(self):
        return f"<MedicalRecord {self.title} session={self.session_id}>"
