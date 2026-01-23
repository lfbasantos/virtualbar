"""Silas queue service for managing bartender interactions."""
import asyncio
from datetime import datetime, timedelta
from typing import Optional
from uuid import UUID

from sqlalchemy import select, delete, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.session import SilasQueue
from app.models.user import User


class SilasQueueService:
    """Service for managing Silas interaction queue."""

    # Silas state
    _current_customer_id: Optional[str] = None
    _current_customer_socket: Optional[str] = None
    _is_busy: bool = False
    _queue_warning_task: Optional[asyncio.Task] = None
    _call_timeout_task: Optional[asyncio.Task] = None

    # Configuration
    CALL_TIMEOUT_SECONDS = 30
    QUEUE_WARNING_THRESHOLD = 4
    QUEUE_WARNING_DELAY_SECONDS = 120
    VIP_PRIORITY_THRESHOLD = 70
    VIP_JUMP_POSITIONS = 3

    @classmethod
    async def join_queue(
        cls, db: AsyncSession, user_id: UUID, f_score: int
    ) -> tuple[int, bool]:
        """
        Add user to Silas queue.
        Returns (position, has_priority).
        """
        # Check if user already in queue
        existing = await db.execute(
            select(SilasQueue).where(SilasQueue.user_id == user_id)
        )
        if existing.scalar_one_or_none():
            # Return current position
            result = await db.execute(
                select(func.count())
                .select_from(SilasQueue)
                .where(SilasQueue.position < (
                    select(SilasQueue.position).where(SilasQueue.user_id == user_id)
                ))
            )
            pos = result.scalar() + 1
            return pos, f_score >= cls.VIP_PRIORITY_THRESHOLD

        # Calculate position
        has_priority = f_score >= cls.VIP_PRIORITY_THRESHOLD

        # Get current max position
        max_pos_result = await db.execute(
            select(func.max(SilasQueue.position))
        )
        max_pos = max_pos_result.scalar() or 0

        if has_priority:
            # VIP can jump up to 3 positions
            # Find position after other VIPs but before regular users
            vip_result = await db.execute(
                select(SilasQueue)
                .where(SilasQueue.priority == True)  # noqa: E712
                .order_by(SilasQueue.position.desc())
            )
            last_vip = vip_result.scalars().first()

            if last_vip:
                # Insert after last VIP
                new_position = last_vip.position + 1
            else:
                # No VIPs, insert at position that jumps ahead
                jump_position = max(1, max_pos - cls.VIP_JUMP_POSITIONS + 1)
                new_position = jump_position

            # Shift others down
            await db.execute(
                SilasQueue.__table__.update()
                .where(SilasQueue.position >= new_position)
                .values(position=SilasQueue.position + 1)
            )
        else:
            new_position = max_pos + 1

        # Add to queue
        queue_entry = SilasQueue(
            user_id=user_id,
            position=new_position,
            priority=has_priority,
        )
        db.add(queue_entry)
        await db.commit()

        return new_position, has_priority

    @classmethod
    async def leave_queue(cls, db: AsyncSession, user_id: UUID) -> bool:
        """Remove user from queue. Returns True if was in queue."""
        result = await db.execute(
            select(SilasQueue).where(SilasQueue.user_id == user_id)
        )
        entry = result.scalar_one_or_none()

        if not entry:
            return False

        position = entry.position
        await db.delete(entry)

        # Shift positions up
        await db.execute(
            SilasQueue.__table__.update()
            .where(SilasQueue.position > position)
            .values(position=SilasQueue.position - 1)
        )
        await db.commit()

        return True

    @classmethod
    async def get_queue_position(
        cls, db: AsyncSession, user_id: UUID
    ) -> Optional[int]:
        """Get user's position in queue. Returns None if not in queue."""
        result = await db.execute(
            select(SilasQueue).where(SilasQueue.user_id == user_id)
        )
        entry = result.scalar_one_or_none()
        return entry.position if entry else None

    @classmethod
    async def get_queue_length(cls, db: AsyncSession) -> int:
        """Get total number of people in queue."""
        result = await db.execute(select(func.count()).select_from(SilasQueue))
        return result.scalar() or 0

    @classmethod
    async def get_next_in_queue(
        cls, db: AsyncSession
    ) -> Optional[tuple[UUID, str]]:
        """Get next person in queue. Returns (user_id, socket_id) or None."""
        from app.models.session import UserSession

        result = await db.execute(
            select(SilasQueue)
            .order_by(SilasQueue.position)
            .limit(1)
        )
        entry = result.scalar_one_or_none()

        if not entry:
            return None

        # Get socket ID
        session_result = await db.execute(
            select(UserSession).where(UserSession.user_id == entry.user_id)
        )
        session = session_result.scalar_one_or_none()

        if not session or not session.socket_id:
            return None

        return entry.user_id, session.socket_id

    @classmethod
    async def clear_queue(cls, db: AsyncSession) -> None:
        """Clear entire queue."""
        await db.execute(delete(SilasQueue))
        await db.commit()

    @classmethod
    def is_silas_busy(cls) -> bool:
        """Check if Silas is currently serving a customer."""
        return cls._is_busy

    @classmethod
    def get_current_customer(cls) -> Optional[str]:
        """Get current customer ID being served."""
        return cls._current_customer_id

    @classmethod
    def set_silas_busy(
        cls, customer_id: Optional[str], socket_id: Optional[str]
    ) -> None:
        """Set Silas busy state."""
        cls._current_customer_id = customer_id
        cls._current_customer_socket = socket_id
        cls._is_busy = customer_id is not None

    @classmethod
    def get_silas_state(cls) -> str:
        """Get Silas current state."""
        if cls._is_busy:
            return "busy"
        return "idle"

    @classmethod
    async def start_call_timeout(
        cls, 
        user_id: UUID, 
        socket_id: str,
        on_timeout_callback
    ) -> None:
        """Start timeout for user to respond when called from queue."""
        if cls._call_timeout_task:
            cls._call_timeout_task.cancel()

        async def timeout_handler():
            await asyncio.sleep(cls.CALL_TIMEOUT_SECONDS)
            await on_timeout_callback(user_id, socket_id)

        cls._call_timeout_task = asyncio.create_task(timeout_handler())

    @classmethod
    def cancel_call_timeout(cls) -> None:
        """Cancel the current call timeout."""
        if cls._call_timeout_task:
            cls._call_timeout_task.cancel()
            cls._call_timeout_task = None

    @classmethod
    async def start_queue_warning(
        cls,
        environment: str,
        broadcast_callback
    ) -> None:
        """Start periodic warnings when queue is too long."""
        if cls._queue_warning_task:
            cls._queue_warning_task.cancel()

        async def warning_handler():
            while True:
                await asyncio.sleep(cls.QUEUE_WARNING_DELAY_SECONDS)
                # Get queue length
                from app.db.database import async_session_maker
                async with async_session_maker() as db:
                    result = await db.execute(select(func.count()).select_from(SilasQueue))
                    queue_length = result.scalar() or 0
                    
                    if queue_length >= cls.QUEUE_WARNING_THRESHOLD:
                        shouts = [
                            "Wait up! I don't have arms for everyone!",
                            "Patience! I'm just one bartender!",
                            "Hey! The line is getting long!",
                            "One at a time, people!",
                        ]
                        import random
                        message = random.choice(shouts)
                        await broadcast_callback(environment, message)

        cls._queue_warning_task = asyncio.create_task(warning_handler())

    @classmethod
    def stop_queue_warning(cls) -> None:
        """Stop the queue warning task."""
        if cls._queue_warning_task:
            cls._queue_warning_task.cancel()
            cls._queue_warning_task = None


class SilasReactionService:
    """Service for Silas reactive comments on user actions."""

    # Reactions based on machine type and F-Score
    REACTIONS = {
        "coffee": {
            "grumpy": [
                "Coffee? At this hour? *rolls eyes*",
                "Another caffeine addict...",
                "Don't spill it on my floor.",
            ],
            "neutral": [
                "Good choice, the coffee is fresh.",
                "Enjoy your coffee.",
            ],
            "friendly": [
                "Ah, great taste! That's my favorite blend!",
                "Coffee lover, eh? I like you already!",
            ],
        },
        "beer": {
            "grumpy": [
                "*grunts* Another one...",
                "Don't drink too much.",
                "Try not to make a mess.",
            ],
            "neutral": [
                "Cheers.",
                "Good selection.",
            ],
            "friendly": [
                "Excellent choice, my friend! That's a fine brew!",
                "Now you're talking! Enjoy!",
            ],
        },
        "tea": {
            "grumpy": [
                "Tea? This is a bar, not a tea house.",
                "*sighs* Fine, whatever.",
            ],
            "neutral": [
                "Tea it is.",
                "Interesting choice.",
            ],
            "friendly": [
                "Tea? A person of culture! Enjoy!",
                "Ah, taking it easy tonight? Smart choice!",
            ],
        },
    }

    @classmethod
    def get_reaction(cls, machine_type: str, f_score: int) -> str:
        """Get a random reaction based on machine type and F-Score."""
        import random

        # Determine personality
        if f_score >= 70:
            personality = "friendly"
        elif f_score >= 30:
            personality = "neutral"
        else:
            personality = "grumpy"

        reactions = cls.REACTIONS.get(machine_type, {}).get(personality, [])
        
        if not reactions:
            return ""
        
        return random.choice(reactions)

    @classmethod
    def should_react(cls) -> bool:
        """Determine if Silas should react (random chance)."""
        import random
        # 40% chance to react when not busy
        return random.random() < 0.4 and not SilasQueueService.is_silas_busy()
