"""User-related Pydantic schemas."""
import uuid
from typing import Optional

from pydantic import BaseModel, Field

from app.schemas.base import BaseSchema


class UserResponse(BaseSchema):
    """User response schema."""

    id: uuid.UUID
    name: str
    f_score: int = Field(ge=0, le=100)
    language: str
    has_vip_access: bool


class UserListResponse(BaseModel):
    """List of users response."""

    users: list[UserResponse]


class SessionResponse(BaseSchema):
    """Session response schema."""

    id: uuid.UUID
    user_id: uuid.UUID
    environment_id: uuid.UUID
    environment_name: str
    position_x: float
    position_y: float


class SelectUserRequest(BaseModel):
    """Request to select a user."""

    language: Optional[str] = Field(None, pattern="^(en|pt-BR)$")


class SelectUserResponse(BaseModel):
    """Response after selecting a user."""

    user: UserResponse
    session: SessionResponse


class UpdateLanguageRequest(BaseModel):
    """Request to update user language."""

    language: str = Field(..., pattern="^(en|pt-BR)$")
