import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, Integer, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from ..database import Base


class Screening(Base):
    """One TMD model result for one uploaded recording."""
    __tablename__ = "screenings"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    uploaded_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    score = Column(Float, nullable=False)        # model score, 0 to 1
    threshold = Column(Float, nullable=False)    # at or above = TMD signs
    predicted = Column(Integer, nullable=False)  # 0 or 1
    warnings = Column(Text, nullable=True)

    # What the model was told about the person
    age = Column(Float, nullable=False)
    sex = Column(String(1), nullable=False)
    bruxism = Column(Integer, nullable=False)

    original_filename = Column(String(255), nullable=False)
    stored_file = Column(String(255), nullable=False)
    file_hash = Column(String(64), nullable=False, unique=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    patient = relationship("Patient", back_populates="screenings")

    @property
    def result(self) -> dict:
        """The shape every screen reads."""
        return {
            "id": self.id,
            "patient_id": self.patient_id,
            "score": self.score,
            "threshold": self.threshold,
            "predicted": self.predicted,
            "warnings": [w for w in (self.warnings or "").split("; ") if w],
            "age": self.age,
            "sex": self.sex,
            "bruxism": self.bruxism,
            "filename": self.original_filename,
            # SQLite drops the timezone; stored values are UTC
            "created_at": self.created_at.replace(tzinfo=timezone.utc).isoformat(),
        }
