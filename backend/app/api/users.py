"""User REST API endpoints."""
import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.schemas.user import (
    SelectUserRequest,
    SelectUserResponse,
    SessionResponse,
    UpdateLanguageRequest,
    UserResponse,
)
from app.services.user_service import UserService

router = APIRouter()


@router.get("", response_model=list[UserResponse])
async def list_users(db: AsyncSession = Depends(get_db)) -> list[UserResponse]:
    """Get all available users."""
    service = UserService(db)
    users = await service.list_users()
    return [
        UserResponse(
            id=user.id,
            name=user.name,
            f_score=user.f_score,
            language=user.language,
            has_vip_access=user.has_vip_access,
        )
        for user in users
    ]


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: uuid.UUID, db: AsyncSession = Depends(get_db)
) -> UserResponse:
    """Get a specific user by ID."""
    service = UserService(db)
    user = await service.get_user(user_id)
    return UserResponse(
        id=user.id,
        name=user.name,
        f_score=user.f_score,
        language=user.language,
        has_vip_access=user.has_vip_access,
    )


@router.post("/{user_id}/select", response_model=SelectUserResponse)
async def select_user(
    user_id: uuid.UUID,
    request: SelectUserRequest,
    db: AsyncSession = Depends(get_db),
) -> SelectUserResponse:
    """Select a user and create a session."""
    service = UserService(db)
    user, session = await service.select_user(user_id, request.language)

    return SelectUserResponse(
        user=UserResponse(
            id=user.id,
            name=user.name,
            f_score=user.f_score,
            language=user.language,
            has_vip_access=user.has_vip_access,
        ),
        session=SessionResponse(
            id=session.id,
            user_id=session.user_id,
            environment_id=session.environment_id,
            environment_name=session.environment.name,
            position_x=session.position_x,
            position_y=session.position_y,
        ),
    )


@router.patch("/{user_id}/language", response_model=UserResponse)
async def update_language(
    user_id: uuid.UUID,
    request: UpdateLanguageRequest,
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    """Update user's preferred language."""
    service = UserService(db)
    user = await service.update_language(user_id, request.language)
    return UserResponse(
        id=user.id,
        name=user.name,
        f_score=user.f_score,
        language=user.language,
        has_vip_access=user.has_vip_access,
    )
