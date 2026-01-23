"""WebSocket event handlers."""
from typing import Any, Optional
from uuid import UUID

from app.websocket.connection_manager import manager, sio
from app.websocket.events import ClientEvent, ServerEvent
from app.websocket.rooms import RoomManager


# Store session data per socket
_socket_sessions: dict[str, dict[str, Any]] = {}


def get_session(sid: str) -> Optional[dict[str, Any]]:
    """Get session data for a socket."""
    return _socket_sessions.get(sid)


def set_session(sid: str, data: dict[str, Any]) -> None:
    """Set session data for a socket."""
    _socket_sessions[sid] = data


def clear_session(sid: str) -> None:
    """Clear session data for a socket."""
    _socket_sessions.pop(sid, None)


@sio.on(ClientEvent.AUTH.value)
async def handle_auth(sid: str, data: dict) -> dict:
    """Handle client authentication with session token."""
    from app.db.database import async_session_maker
    from app.models.session import UserSession
    from app.models.user import User
    from app.models.environment import Environment
    from sqlalchemy import select
    from sqlalchemy.orm import selectinload

    session_id = data.get("session_id")
    if not session_id:
        await manager.emit_to_sid(
            ServerEvent.AUTH_ERROR.value,
            {"code": "MISSING_SESSION", "message": "Session ID required"},
            sid,
        )
        return {"success": False}

    try:
        async with async_session_maker() as db:
            # Get user session with environment eagerly loaded
            result = await db.execute(
                select(UserSession)
                .options(selectinload(UserSession.environment))
                .join(User)
                .where(UserSession.id == UUID(session_id))
            )
            user_session = result.scalar_one_or_none()

            if not user_session:
                await manager.emit_to_sid(
                    ServerEvent.AUTH_ERROR.value,
                    {"code": "INVALID_SESSION", "message": "Invalid session"},
                    sid,
                )
                return {"success": False}

            # Get user data
            user_result = await db.execute(
                select(User).where(User.id == user_session.user_id)
            )
            user = user_result.scalar_one()

            # Update session with socket ID
            user_session.socket_id = sid
            user_session.is_online = True
            await db.commit()

            # Store session data
            set_session(sid, {
                "user_id": str(user.id),
                "session_id": session_id,
                "name": user.name,
                "f_score": user.f_score,
                "environment": user_session.environment.name,
            })

            # Join environment room
            await RoomManager.join_room(sid, user_session.environment.name)

            # Notify room of new player
            await RoomManager.broadcast_to_environment(
                ServerEvent.PLAYER_JOIN.value,
                {
                    "user_id": str(user.id),
                    "name": user.name,
                    "f_score": user.f_score,
                    "position_x": user_session.position_x,
                    "position_y": user_session.position_y,
                },
                user_session.environment.name,
                skip_sid=sid,
            )

            # Send success and current players list
            await manager.emit_to_sid(
                ServerEvent.AUTH_SUCCESS.value,
                {
                    "user_id": str(user.id),
                    "name": user.name,
                    "f_score": user.f_score,
                    "environment": user_session.environment.name,
                    "position_x": user_session.position_x,
                    "position_y": user_session.position_y,
                },
                sid,
            )

            # Get and send list of other online players
            online_result = await db.execute(
                select(UserSession, User)
                .join(User)
                .where(UserSession.is_online == True)  # noqa: E712
                .where(UserSession.environment_id == user_session.environment_id)
                .where(UserSession.id != user_session.id)
            )
            players = [
                {
                    "user_id": str(us.user_id),
                    "name": u.name,
                    "f_score": u.f_score,
                    "position_x": us.position_x,
                    "position_y": us.position_y,
                }
                for us, u in online_result.all()
            ]

            await manager.emit_to_sid(
                ServerEvent.PLAYERS_LIST.value,
                {"players": players},
                sid,
            )

            return {"success": True}

    except Exception as e:
        print(f"Auth error: {e}")
        await manager.emit_to_sid(
            ServerEvent.AUTH_ERROR.value,
            {"code": "AUTH_ERROR", "message": str(e)},
            sid,
        )
        return {"success": False}


async def handle_disconnect(sid: str) -> None:
    """Handle client disconnection."""
    from app.db.database import async_session_maker
    from app.models.session import UserSession
    from sqlalchemy import select

    session = get_session(sid)
    if not session:
        return

    user_id = session.get("user_id")
    environment = session.get("environment")

    try:
        async with async_session_maker() as db:
            # Update session
            result = await db.execute(
                select(UserSession).where(UserSession.socket_id == sid)
            )
            user_session = result.scalar_one_or_none()
            if user_session:
                user_session.is_online = False
                user_session.socket_id = None
                await db.commit()

        # Notify room
        if environment:
            await RoomManager.broadcast_to_environment(
                ServerEvent.PLAYER_LEAVE.value,
                {"user_id": user_id},
                environment,
            )

        # Leave room
        if environment:
            await RoomManager.leave_room(sid, environment)

    except Exception as e:
        print(f"Disconnect error: {e}")
    finally:
        clear_session(sid)


@sio.on(ClientEvent.MOVE_KEYBOARD.value)
async def handle_move_keyboard(sid: str, data: dict) -> None:
    """Handle keyboard movement input."""
    from app.db.database import async_session_maker
    from app.models.session import UserSession
    from sqlalchemy import select
    from uuid import UUID

    session = get_session(sid)
    if not session:
        return

    user_id = session["user_id"]
    environment = session["environment"]
    position_x = data.get("position_x")
    position_y = data.get("position_y")

    # Update position in database
    try:
        async with async_session_maker() as db:
            result = await db.execute(
                select(UserSession).where(UserSession.socket_id == sid)
            )
            user_session = result.scalar_one_or_none()
            if user_session and position_x is not None and position_y is not None:
                user_session.position_x = position_x
                user_session.position_y = position_y
                await db.commit()
    except Exception as e:
        print(f"Position update error: {e}")

    # Broadcast movement to room
    await RoomManager.broadcast_to_environment(
        ServerEvent.PLAYER_MOVE.value,
        {
            "user_id": user_id,
            "position_x": position_x,
            "position_y": position_y,
            "direction": data.get("direction"),
        },
        environment,
        skip_sid=sid,
    )


@sio.on(ClientEvent.MOVE_CLICK.value)
async def handle_move_click(sid: str, data: dict) -> None:
    """Handle click-to-move input."""
    from app.db.database import async_session_maker
    from app.models.session import UserSession
    from sqlalchemy import select
    from uuid import UUID

    session = get_session(sid)
    if not session:
        return

    user_id = session["user_id"]
    environment = session["environment"]
    position_x = data.get("position_x")
    position_y = data.get("position_y")

    # Update position in database
    try:
        async with async_session_maker() as db:
            result = await db.execute(
                select(UserSession).where(UserSession.socket_id == sid)
            )
            user_session = result.scalar_one_or_none()
            if user_session and position_x is not None and position_y is not None:
                user_session.position_x = position_x
                user_session.position_y = position_y
                await db.commit()
    except Exception as e:
        print(f"Position update error: {e}")

    # Broadcast movement to room
    await RoomManager.broadcast_to_environment(
        ServerEvent.PLAYER_MOVE.value,
        {
            "user_id": user_id,
            "position_x": position_x,
            "position_y": position_y,
            "direction": data.get("direction"),
        },
        environment,
        skip_sid=sid,
    )


@sio.on(ClientEvent.BUBBLE_SEND.value)
async def handle_bubble_send(sid: str, data: dict) -> None:
    """Handle speech bubble message."""
    session = get_session(sid)
    if not session:
        return

    message = data.get("message", "")

    # Validate message length
    if len(message) > 60:
        await manager.emit_to_sid(
            ServerEvent.BUBBLE_ERROR.value,
            {"code": "MESSAGE_TOO_LONG", "message": "Message exceeds 60 characters"},
            sid,
        )
        return

    if not message.strip():
        await manager.emit_to_sid(
            ServerEvent.BUBBLE_ERROR.value,
            {"code": "EMPTY_MESSAGE", "message": "Message cannot be empty"},
            sid,
        )
        return

    user_id = session["user_id"]
    environment = session["environment"]

    # Broadcast bubble to room
    await RoomManager.broadcast_to_environment(
        ServerEvent.BUBBLE_SHOW.value,
        {
            "user_id": user_id,
            "message": message,
            "duration": 6000,
        },
        environment,
    )
