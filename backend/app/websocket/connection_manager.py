"""Socket.IO connection manager with Redis adapter support."""
from typing import Optional

import socketio

from app.config import settings


def create_socket_server() -> socketio.AsyncServer:
    """Create Socket.IO server with optional Redis adapter."""
    # In debug mode, allow all origins for Codespaces compatibility
    cors_origins = "*" if settings.debug else settings.cors_origins_list
    
    if settings.redis_url:
        # Redis adapter for horizontal scaling (K8s-ready)
        mgr = socketio.AsyncRedisManager(settings.redis_url)
        sio = socketio.AsyncServer(
            async_mode="asgi",
            client_manager=mgr,
            cors_allowed_origins=cors_origins,
            logger=settings.debug,
            engineio_logger=settings.debug,
        )
        print(f"🔗 Socket.IO with Redis adapter: {settings.redis_url}")
    else:
        # Fallback for local development without Redis
        sio = socketio.AsyncServer(
            async_mode="asgi",
            cors_allowed_origins=cors_origins,
            logger=settings.debug,
            engineio_logger=settings.debug,
        )
        print("🔗 Socket.IO in standalone mode (no Redis)")

    return sio


# Create global Socket.IO instance
sio = create_socket_server()


class ConnectionManager:
    """Manages WebSocket connections and room subscriptions."""

    def __init__(self, socket_server: socketio.AsyncServer) -> None:
        self.sio = socket_server
        self._user_sockets: dict[str, str] = {}  # user_id -> socket_id

    async def connect(self, sid: str, user_id: str, environment: str) -> None:
        """Handle new connection."""
        self._user_sockets[user_id] = sid
        await self.sio.enter_room(sid, environment)
        print(f"👤 User {user_id} connected (sid: {sid}) in {environment}")

    async def disconnect(self, sid: str) -> Optional[str]:
        """Handle disconnection. Returns user_id if found."""
        user_id = None
        for uid, socket_id in list(self._user_sockets.items()):
            if socket_id == sid:
                user_id = uid
                del self._user_sockets[uid]
                break
        if user_id:
            print(f"👋 User {user_id} disconnected")
        return user_id

    async def switch_room(self, sid: str, old_room: str, new_room: str) -> None:
        """Switch user to a different room (environment)."""
        await self.sio.leave_room(sid, old_room)
        await self.sio.enter_room(sid, new_room)
        print(f"🚪 Socket {sid} moved from {old_room} to {new_room}")

    async def emit_to_room(
        self, event: str, data: dict, room: str, skip_sid: Optional[str] = None
    ) -> None:
        """Emit event to all users in a room."""
        await self.sio.emit(event, data, room=room, skip_sid=skip_sid)

    async def emit_to_user(self, event: str, data: dict, user_id: str) -> None:
        """Emit event to a specific user."""
        sid = self._user_sockets.get(user_id)
        if sid:
            await self.sio.emit(event, data, to=sid)

    async def emit_to_sid(self, event: str, data: dict, sid: str) -> None:
        """Emit event to a specific socket."""
        await self.sio.emit(event, data, to=sid)

    def get_socket_id(self, user_id: str) -> Optional[str]:
        """Get socket ID for a user."""
        return self._user_sockets.get(user_id)

    def is_user_online(self, user_id: str) -> bool:
        """Check if user is currently connected."""
        return user_id in self._user_sockets


# Global connection manager
manager = ConnectionManager(sio)


# Socket.IO event handlers
@sio.event
async def connect(sid: str, environ: dict) -> bool:
    """Handle client connection."""
    print(f"🔌 Client connecting: {sid}")
    return True


@sio.event
async def disconnect(sid: str) -> None:
    """Handle client disconnection."""
    from app.websocket.handlers import handle_disconnect

    await handle_disconnect(sid)
