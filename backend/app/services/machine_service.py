"""Machine service for self-service machine interactions."""
from typing import Optional
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import Inventory, User


# Static machine definitions (no DB needed for MVP)
STATIC_MACHINES = {
    "coffee-1": {"type": "coffee", "environment": "main_bar"},
    "beer-1": {"type": "beer", "environment": "main_bar"},
    "beer-2": {"type": "beer", "environment": "main_bar"},
    "tea-1": {"type": "tea", "environment": "vip_room"},
    "coffee-2": {"type": "coffee", "environment": "patio"},
}


class MachineService:
    """Service for machine interactions and inventory management."""

    # Machine interaction cooldown in seconds
    COOLDOWN_SECONDS = 3

    # Track last use time per user (in-memory, resets on restart)
    _last_use: dict[str, float] = {}

    @classmethod
    def get_machine_type(cls, machine_id: str) -> Optional[str]:
        """Get the item type for a machine by ID."""
        machine = STATIC_MACHINES.get(machine_id)
        return machine["type"] if machine else None

    @classmethod
    async def use_machine(
        cls, db: AsyncSession, user_id: UUID, machine_id: str
    ) -> tuple[bool, str, Optional[str]]:
        """
        Use a machine to get an item.
        
        Args:
            db: Database session
            user_id: User's UUID
            machine_id: Machine ID string (e.g., "coffee-1", "beer-1")
        
        Returns:
            Tuple of (success, message, item_type)
        """
        import time

        # Check cooldown
        user_key = str(user_id)
        current_time = time.time()
        last_use = cls._last_use.get(user_key, 0)
        
        if current_time - last_use < cls.COOLDOWN_SECONDS:
            remaining = cls.COOLDOWN_SECONDS - (current_time - last_use)
            return False, f"Please wait {remaining:.1f} seconds", None

        # Get machine type from static definition
        item_type = cls.get_machine_type(machine_id)
        if not item_type:
            return False, "Machine not found", None

        # Update inventory
        await cls.add_to_inventory(db, user_id, item_type)

        # Update cooldown
        cls._last_use[user_key] = current_time

        return True, f"You got a {item_type}!", item_type

    @classmethod
    async def add_to_inventory(
        cls, db: AsyncSession, user_id: UUID, item_type: str, quantity: int = 1
    ) -> Inventory:
        """Add item to user's inventory."""
        # Find existing inventory entry
        result = await db.execute(
            select(Inventory).where(
                Inventory.user_id == user_id,
                Inventory.item_type == item_type
            )
        )
        inventory = result.scalar_one_or_none()

        if inventory:
            inventory.quantity += quantity
        else:
            inventory = Inventory(
                user_id=user_id,
                item_type=item_type,
                quantity=quantity
            )
            db.add(inventory)

        await db.commit()
        await db.refresh(inventory)
        return inventory

    @classmethod
    async def get_inventory(
        cls, db: AsyncSession, user_id: UUID
    ) -> list[Inventory]:
        """Get user's inventory."""
        result = await db.execute(
            select(Inventory).where(Inventory.user_id == user_id)
        )
        return list(result.scalars().all())

    @classmethod
    async def get_inventory_dict(
        cls, db: AsyncSession, user_id: UUID
    ) -> dict[str, int]:
        """Get user's inventory as a dictionary."""
        inventory = await cls.get_inventory(db, user_id)
        return {item.item_type: item.quantity for item in inventory}
