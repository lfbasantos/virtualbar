"""User service for user management operations."""
import uuid
from datetime import date, datetime
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.middleware.errors import NotFoundError
from app.models.environment import Environment
from app.models.session import UserSession
from app.models.user import User


class UserService:
    """Service for user-related operations."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_users(self) -> list[User]:
        """Get all available users."""
        result = await self.db.execute(select(User).order_by(User.name))
        return list(result.scalars().all())

    async def get_user(self, user_id: uuid.UUID) -> User:
        """Get a user by ID."""
        result = await self.db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise NotFoundError("User", str(user_id))
        return user

    async def get_user_by_name(self, name: str) -> Optional[User]:
        """Get a user by name."""
        result = await self.db.execute(select(User).where(User.name == name))
        return result.scalar_one_or_none()

    async def update_language(self, user_id: uuid.UUID, language: str) -> User:
        """Update user's preferred language."""
        user = await self.get_user(user_id)
        user.language = language
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def select_user(
        self, user_id: uuid.UUID, language: Optional[str] = None
    ) -> tuple[User, UserSession]:
        """Select a user and create/update their session."""
        user = await self.get_user(user_id)

        # Update language if provided
        if language:
            user.language = language

        # Check if this is a new daily visit
        today = date.today()
        if user.last_visit_date != today:
            # Will be handled by FScoreService when implemented
            user.last_visit_date = today

        user.last_active_at = datetime.utcnow()

        # Get default environment (Main Bar)
        env_result = await self.db.execute(
            select(Environment).where(Environment.name == "main_bar")
        )
        main_bar = env_result.scalar_one()

        # Get or create session
        session_result = await self.db.execute(
            select(UserSession)
            .where(UserSession.user_id == user_id)
            .options(selectinload(UserSession.environment))
        )
        session = session_result.scalar_one_or_none()

        if session:
            # Reset position to spawn point
            session.position_x = 400.0
            session.position_y = 300.0
            session.environment_id = main_bar.id
            session.is_online = False
            session.socket_id = None
        else:
            # Create new session
            session = UserSession(
                user_id=user_id,
                environment_id=main_bar.id,
                position_x=400.0,
                position_y=300.0,
                is_online=False,
            )
            self.db.add(session)

        await self.db.commit()
        await self.db.refresh(user)
        await self.db.refresh(session)

        # Load environment relationship
        session_with_env = await self.db.execute(
            select(UserSession)
            .where(UserSession.id == session.id)
            .options(selectinload(UserSession.environment))
        )
        session = session_with_env.scalar_one()

        return user, session
