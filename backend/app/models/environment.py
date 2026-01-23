"""Environment and Machine database models."""
import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Float, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base

if TYPE_CHECKING:
    from app.models.session import UserSession


class Environment(Base):
    """Environment entity representing a bar area."""

    __tablename__ = "environments"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    display_name_en: Mapped[str] = mapped_column(String(100), nullable=False)
    display_name_pt: Mapped[str] = mapped_column(String(100), nullable=False)
    min_fscore: Mapped[int] = mapped_column(Integer, default=0)
    tilemap_key: Mapped[str] = mapped_column(String(100), nullable=False)

    # Relationships
    machines: Mapped[list["Machine"]] = relationship("Machine", back_populates="environment")
    sessions: Mapped[list["UserSession"]] = relationship(
        "UserSession", back_populates="environment"
    )

    def __repr__(self) -> str:
        return f"<Environment(id={self.id}, name={self.name})>"

    def get_display_name(self, language: str = "en") -> str:
        """Get localized display name."""
        if language.startswith("pt"):
            return self.display_name_pt
        return self.display_name_en


class Machine(Base):
    """Self-service machines placed in environments."""

    __tablename__ = "machines"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    environment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("environments.id"), nullable=False
    )
    machine_type: Mapped[str] = mapped_column(String(50), nullable=False)
    position_x: Mapped[float] = mapped_column(Float, nullable=False)
    position_y: Mapped[float] = mapped_column(Float, nullable=False)

    # Relationships
    environment: Mapped["Environment"] = relationship("Environment", back_populates="machines")

    def __repr__(self) -> str:
        return f"<Machine(id={self.id}, type={self.machine_type})>"
