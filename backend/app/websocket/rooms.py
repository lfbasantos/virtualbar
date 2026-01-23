"""Room management for environments."""
from typing import Optional

from app.websocket.connection_manager import manager, sio


class RoomManager:
    """Manages Socket.IO rooms for game environments."""

    # Environment room names
    MAIN_BAR = "room:main_bar"
    VIP_ROOM = "room:vip_room"
    OUTDOOR_PATIO = "room:outdoor_patio"

    @staticmethod
    def get_room_name(environment_name: str) -> str:
        """Get room name for an environment."""
        return f"room:{environment_name}"

    @staticmethod
    async def join_room(sid: str, environment_name: str) -> None:
        """Add socket to environment room."""
        room = RoomManager.get_room_name(environment_name)
        await sio.enter_room(sid, room)

    @staticmethod
    async def leave_room(sid: str, environment_name: str) -> None:
        """Remove socket from environment room."""
        room = RoomManager.get_room_name(environment_name)
        await sio.leave_room(sid, room)

    @staticmethod
    async def switch_environment(
        sid: str, old_environment: str, new_environment: str
    ) -> None:
        """Switch socket from one environment room to another."""
        old_room = RoomManager.get_room_name(old_environment)
        new_room = RoomManager.get_room_name(new_environment)
        await manager.switch_room(sid, old_room, new_room)

    @staticmethod
    async def broadcast_to_environment(
        event: str, data: dict, environment_name: str, skip_sid: Optional[str] = None
    ) -> None:
        """Broadcast event to all users in an environment."""
        room = RoomManager.get_room_name(environment_name)
        await manager.emit_to_room(event, data, room, skip_sid)

    @staticmethod
    def get_private_room(user_id_1: str, user_id_2: str) -> str:
        """Get a private room name for two users (order-independent)."""
        sorted_ids = sorted([user_id_1, user_id_2])
        return f"private:{sorted_ids[0]}:{sorted_ids[1]}"

    @staticmethod
    async def join_private_room(sid: str, user_id_1: str, user_id_2: str) -> str:
        """Join a private room for conversation between two users."""
        room = RoomManager.get_private_room(user_id_1, user_id_2)
        await sio.enter_room(sid, room)
        return room
