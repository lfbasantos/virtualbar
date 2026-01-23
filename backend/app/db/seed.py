"""Database seed script for initial data."""
import asyncio
import uuid
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import async_session_maker, engine, Base
from app.models.environment import Environment, Machine
from app.models.user import User


# Predefined UUIDs for consistent references
ENVIRONMENT_IDS = {
    "main_bar": uuid.UUID("10000000-0000-0000-0000-000000000001"),
    "vip_room": uuid.UUID("10000000-0000-0000-0000-000000000002"),
    "outdoor_patio": uuid.UUID("10000000-0000-0000-0000-000000000003"),
}

USER_IDS = {
    "joao": uuid.UUID("20000000-0000-0000-0000-000000000001"),
    "maria": uuid.UUID("20000000-0000-0000-0000-000000000002"),
    "pedro": uuid.UUID("20000000-0000-0000-0000-000000000003"),
    "ana": uuid.UUID("20000000-0000-0000-0000-000000000004"),
}


async def seed_environments(session: AsyncSession) -> None:
    """Seed environment data."""
    environments = [
        Environment(
            id=ENVIRONMENT_IDS["main_bar"],
            name="main_bar",
            display_name_en="Main Bar",
            display_name_pt="Bar Principal",
            min_fscore=0,
            tilemap_key="map_main_bar",
        ),
        Environment(
            id=ENVIRONMENT_IDS["vip_room"],
            name="vip_room",
            display_name_en="VIP Room",
            display_name_pt="Sala VIP",
            min_fscore=50,
            tilemap_key="map_vip_room",
        ),
        Environment(
            id=ENVIRONMENT_IDS["outdoor_patio"],
            name="outdoor_patio",
            display_name_en="Outdoor Patio",
            display_name_pt="Pátio Externo",
            min_fscore=0,
            tilemap_key="map_patio",
        ),
    ]

    for env in environments:
        existing = await session.execute(
            select(Environment).where(Environment.id == env.id)
        )
        if not existing.scalar_one_or_none():
            session.add(env)

    await session.commit()
    print(f"✓ Seeded {len(environments)} environments")


async def seed_machines(session: AsyncSession) -> None:
    """Seed machine data."""
    machines = [
        # Main Bar machines
        Machine(
            id=uuid.uuid4(),
            environment_id=ENVIRONMENT_IDS["main_bar"],
            machine_type="coffee",
            position_x=100.0,
            position_y=200.0,
        ),
        Machine(
            id=uuid.uuid4(),
            environment_id=ENVIRONMENT_IDS["main_bar"],
            machine_type="beer",
            position_x=150.0,
            position_y=200.0,
        ),
        # VIP Room machines
        Machine(
            id=uuid.uuid4(),
            environment_id=ENVIRONMENT_IDS["vip_room"],
            machine_type="tea",
            position_x=80.0,
            position_y=150.0,
        ),
        # Outdoor Patio machines
        Machine(
            id=uuid.uuid4(),
            environment_id=ENVIRONMENT_IDS["outdoor_patio"],
            machine_type="coffee",
            position_x=120.0,
            position_y=180.0,
        ),
    ]

    # Check if machines already exist
    existing = await session.execute(select(Machine).limit(1))
    if not existing.scalar_one_or_none():
        for machine in machines:
            session.add(machine)
        await session.commit()
        print(f"✓ Seeded {len(machines)} machines")
    else:
        print("✓ Machines already seeded")


async def seed_users(session: AsyncSession) -> None:
    """Seed initial user data."""
    users = [
        User(
            id=USER_IDS["joao"],
            name="João",
            f_score=45,
            language="pt-BR",
            created_at=datetime.utcnow(),
        ),
        User(
            id=USER_IDS["maria"],
            name="Maria",
            f_score=35,
            language="pt-BR",
            created_at=datetime.utcnow(),
        ),
        User(
            id=USER_IDS["pedro"],
            name="Pedro",
            f_score=10,
            language="en",
            created_at=datetime.utcnow(),
        ),
        User(
            id=USER_IDS["ana"],
            name="Ana",
            f_score=60,
            language="pt-BR",
            created_at=datetime.utcnow(),
        ),
    ]

    for user in users:
        existing = await session.execute(select(User).where(User.id == user.id))
        if not existing.scalar_one_or_none():
            session.add(user)

    await session.commit()
    print(f"✓ Seeded {len(users)} users")


async def seed_all() -> None:
    """Run all seed functions."""
    print("Starting database seed...")

    # Create tables if they don't exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session_maker() as session:
        await seed_environments(session)
        await seed_machines(session)
        await seed_users(session)

    print("✓ Database seeding complete!")


if __name__ == "__main__":
    asyncio.run(seed_all())
