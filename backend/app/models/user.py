"""User-related database models."""
import uuid
from datetime import date, datetime
from typing import Optional

from sqlalchemy import Date, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


class User(Base):
    """User entity representing a player character."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    f_score: Mapped[int] = mapped_column(Integer, default=0)
    language: Mapped[str] = mapped_column(String(10), default="en")
    last_visit_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    last_active_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationships
    session: Mapped[Optional["UserSession"]] = relationship(
        "UserSession", back_populates="user", uselist=False
    )
    inventory: Mapped[list["Inventory"]] = relationship("Inventory", back_populates="user")
    fscore_logs: Mapped[list["FScoreLog"]] = relationship("FScoreLog", back_populates="user")

    def __repr__(self) -> str:
        return f"<User(id={self.id}, name={self.name}, f_score={self.f_score})>"

    @property
    def has_vip_access(self) -> bool:
        """Check if user has VIP room access."""
        return self.f_score >= 50


class Inventory(Base):
    """Inventory items collected by users from machines."""

    __tablename__ = "inventory"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=False
    )
    item_type: Mapped[str] = mapped_column(String(50), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=0)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="inventory")

    __table_args__ = ({"sqlite_autoincrement": True},)

    def __repr__(self) -> str:
        return f"<Inventory(user_id={self.user_id}, item={self.item_type}, qty={self.quantity})>"


class FScoreLog(Base):
    """Audit trail for F-Score changes."""

    __tablename__ = "fscore_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=False
    )
    action_type: Mapped[str] = mapped_column(String(50), nullable=False)
    points_delta: Mapped[int] = mapped_column(Integer, nullable=False)
    action_date: Mapped[date] = mapped_column(Date, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="fscore_logs")

    def __repr__(self) -> str:
        return f"<FScoreLog(user_id={self.user_id}, action={self.action_type}, delta={self.points_delta})>"


# Forward reference for UserSession
from app.models.session import UserSession  # noqa: E402, F401
