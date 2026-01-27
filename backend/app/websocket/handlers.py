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
    from app.services.silas_service import SilasQueueService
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

            # Clean up Silas queue - remove user from queue if present
            if user_id:
                await SilasQueueService.leave_queue(db, UUID(user_id))
                
                # If user was current customer, free Silas
                if SilasQueueService.get_current_customer() == user_id:
                    SilasQueueService.set_silas_busy(None, None)
                    # Call next in queue
                    await _call_next_in_queue(db, environment)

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


# ============================================
# Silas Interaction Handlers
# ============================================

@sio.on(ClientEvent.SILAS_CALL.value)
async def handle_silas_call(sid: str, data: dict) -> dict:
    """Handle user calling Silas."""
    from app.db.database import async_session_maker
    from app.services.silas_service import SilasQueueService

    session = get_session(sid)
    if not session:
        return {"success": False, "error": "Not authenticated"}

    user_id = UUID(session["user_id"])
    f_score = session["f_score"]
    environment = session["environment"]

    # Only works in main_bar
    if environment != "main_bar":
        return {"success": False, "error": "Silas is only in the main bar"}

    # First, check if user is already in queue and remove them
    # (handles orphaned queue entries from disconnects/restarts)
    async with async_session_maker() as db:
        existing_position = await SilasQueueService.get_queue_position(db, user_id)
        if existing_position is not None:
            await SilasQueueService.leave_queue(db, user_id)

    # Check if Silas is free
    if not SilasQueueService.is_silas_busy():
        # Start conversation immediately
        SilasQueueService.set_silas_busy(str(user_id), sid)

        # Determine personality based on F-Score
        if f_score >= 70:
            personality = "friendly"
            greeting = "Hey, my friend! Great to see you again! What can I get you today?"
        elif f_score >= 30:
            personality = "neutral"
            greeting = "Welcome. What can I get you?"
        else:
            personality = "grumpy"
            greeting = "*grumbles* Yeah, yeah... what do you want?"

        await manager.emit_to_sid(
            ServerEvent.SILAS_CONVERSATION_START.value,
            {"personality": personality},
            sid,
        )

        # Send initial greeting after a short delay
        import asyncio
        await asyncio.sleep(0.5)
        
        await manager.emit_to_sid(
            ServerEvent.SILAS_MESSAGE.value,
            {"body": greeting, "is_typing": False},
            sid,
        )

        # Broadcast Silas state change
        await RoomManager.broadcast_to_environment(
            "silas:state",
            {"state": "busy", "current_customer_id": str(user_id)},
            environment,
            skip_sid=sid,
        )

        return {"success": True, "status": "conversation_started"}
    else:
        # Add to queue
        async with async_session_maker() as db:
            position, has_priority = await SilasQueueService.join_queue(
                db, user_id, f_score
            )

        await manager.emit_to_sid(
            ServerEvent.QUEUE_JOINED.value,
            {"position": position, "has_priority": has_priority},
            sid,
        )

        # Broadcast queue update
        await RoomManager.broadcast_to_environment(
            "queue:update",
            {"user_id": str(user_id), "position": position},
            environment,
        )

        # Start queue warning if queue is getting long
        queue_size = await SilasQueueService.get_queue_length(db)
        if queue_size >= SilasQueueService.QUEUE_WARNING_THRESHOLD:
            async def shout_callback(message: str):
                await RoomManager.broadcast_to_environment(
                    ServerEvent.SILAS_SHOUT.value,
                    {"message": message},
                    environment,
                )
            await SilasQueueService.start_queue_warning(environment, shout_callback)

        return {"success": True, "status": "queued", "position": position}


@sio.on(ClientEvent.SILAS_ACCEPT.value)
async def handle_silas_accept(sid: str, data: dict) -> dict:
    """Handle user accepting Silas queue call."""
    from app.db.database import async_session_maker
    from app.services.silas_service import SilasQueueService

    session = get_session(sid)
    if not session:
        return {"success": False, "error": "Not authenticated"}

    user_id = UUID(session["user_id"])
    f_score = session["f_score"]
    environment = session["environment"]

    # Check if Silas is already busy with someone else
    current_customer = SilasQueueService.get_current_customer()
    if current_customer and current_customer != str(user_id):
        return {"success": False, "error": "Silas is busy"}

    # Cancel the timeout since user responded
    SilasQueueService.cancel_call_timeout()

    # Remove from queue and start conversation
    async with async_session_maker() as db:
        was_in_queue = await SilasQueueService.leave_queue(db, user_id)
        if not was_in_queue:
            return {"success": False, "error": "Not in queue"}

        # Check queue size to potentially stop shout warning
        queue_size = await SilasQueueService.get_queue_length(db)
        if queue_size < SilasQueueService.QUEUE_WARNING_THRESHOLD:
            SilasQueueService.stop_queue_warning()

    # Start conversation
    SilasQueueService.set_silas_busy(str(user_id), sid)

    # Determine personality based on F-Score
    if f_score >= 70:
        personality = "friendly"
        greeting = "Hey, my friend! Thanks for waiting. What can I get you?"
    elif f_score >= 30:
        personality = "neutral"
        greeting = "You're up. What'll it be?"
    else:
        personality = "grumpy"
        greeting = "*grumbles* Finally... what do you want?"

    await manager.emit_to_sid(
        ServerEvent.SILAS_CONVERSATION_START.value,
        {"personality": personality},
        sid,
    )

    import asyncio
    await asyncio.sleep(0.5)

    await manager.emit_to_sid(
        ServerEvent.SILAS_MESSAGE.value,
        {"body": greeting, "is_typing": False},
        sid,
    )

    # Broadcast Silas state change
    await RoomManager.broadcast_to_environment(
        "silas:state",
        {"state": "busy", "current_customer_id": str(user_id)},
        environment,
        skip_sid=sid,
    )

    return {"success": True, "status": "conversation_started"}


@sio.on(ClientEvent.SILAS_LEAVE.value)
async def handle_silas_leave(sid: str, data: dict) -> dict:
    """Handle user leaving Silas interaction or queue."""
    from app.db.database import async_session_maker
    from app.services.silas_service import SilasQueueService

    session = get_session(sid)
    if not session:
        return {"success": False, "error": "Not authenticated"}

    user_id = UUID(session["user_id"])
    environment = session["environment"]

    # Cancel any pending timeout
    SilasQueueService.cancel_call_timeout()

    # Check if user is current customer
    if SilasQueueService.get_current_customer() == str(user_id):
        # End conversation
        SilasQueueService.set_silas_busy(None, None)

        await manager.emit_to_sid(
            ServerEvent.SILAS_CONVERSATION_END.value,
            {},
            sid,
        )

        # Broadcast Silas state change
        await RoomManager.broadcast_to_environment(
            "silas:state",
            {"state": "idle"},
            environment,
        )

        # Call next in queue
        async with async_session_maker() as db:
            await _call_next_in_queue(db, environment)

        return {"success": True, "status": "conversation_ended"}
    else:
        # Remove from queue
        async with async_session_maker() as db:
            was_in_queue = await SilasQueueService.leave_queue(db, user_id)

        if was_in_queue:
            await manager.emit_to_sid(
                ServerEvent.QUEUE_LEFT.value,
                {},
                sid,
            )
            return {"success": True, "status": "left_queue"}

        return {"success": False, "error": "Not in queue or conversation"}


@sio.on(ClientEvent.SILAS_MESSAGE.value)
async def handle_silas_message(sid: str, data: dict) -> None:
    """Handle message sent to Silas during conversation."""
    from app.services.silas_service import SilasQueueService

    session = get_session(sid)
    if not session:
        return

    user_id = session["user_id"]

    # Verify user is current customer
    if SilasQueueService.get_current_customer() != user_id:
        await manager.emit_to_sid(
            ServerEvent.AUTH_ERROR.value,
            {"code": "NOT_IN_CONVERSATION", "message": "You are not talking to Silas"},
            sid,
        )
        return

    message = data.get("message", "")
    if not message.strip():
        return

    # TODO: Integrate with Ollama LLM for AI responses
    # For now, send a placeholder response based on F-Score
    f_score = session["f_score"]

    if f_score >= 70:
        response = "Ah, my friend! What can I get for you today? The usual?"
    elif f_score >= 30:
        response = "What do you want?"
    else:
        response = "*grumbles* Yeah, yeah... what is it?"

    # Send Silas typing indicator
    await manager.emit_to_sid(
        ServerEvent.SILAS_TYPING.value,
        {"is_typing": True},
        sid,
    )

    # Simulate typing delay
    import asyncio
    await asyncio.sleep(1)

    # Send response
    await manager.emit_to_sid(
        ServerEvent.SILAS_MESSAGE.value,
        {"body": response, "is_typing": False},
        sid,
    )


async def _call_next_in_queue(db, environment: str) -> None:
    """Call the next person in queue."""
    from app.services.silas_service import SilasQueueService

    next_customer = await SilasQueueService.get_next_in_queue(db)

    if next_customer:
        user_id, socket_id = next_customer

        # Update called_at timestamp
        from app.models.session import SilasQueue
        from sqlalchemy import select

        result = await db.execute(
            select(SilasQueue).where(SilasQueue.user_id == user_id)
        )
        queue_entry = result.scalar_one_or_none()
        if queue_entry:
            from datetime import datetime
            queue_entry.called_at = datetime.utcnow()
            await db.commit()

        # Notify user they're being called
        await manager.emit_to_sid(
            "queue:called",
            {"timeout_seconds": SilasQueueService.CALL_TIMEOUT_SECONDS},
            socket_id,
        )

        # Set up timeout callback
        async def on_timeout(timeout_user_id, timeout_socket_id):
            """Called when user doesn't respond in time."""
            from app.db.database import async_session_maker
            async with async_session_maker() as timeout_db:
                await SilasQueueService.leave_queue(timeout_db, timeout_user_id)
            
            # Notify user they timed out
            await manager.emit_to_sid(
                ServerEvent.QUEUE_TIMEOUT.value,
                {"message": "You took too long to respond. Please try again."},
                timeout_socket_id,
            )
            
            # Call next in queue
            async with async_session_maker() as timeout_db:
                await _call_next_in_queue(timeout_db, environment)

        # Start timeout
        await SilasQueueService.start_call_timeout(user_id, socket_id, on_timeout)
    else:
        # No one in queue - Silas should be idle
        SilasQueueService.set_silas_busy(None, None)
        
        # Broadcast Silas state change to idle
        await RoomManager.broadcast_to_environment(
            "silas:state",
            {"state": "idle"},
            environment,
        )


@sio.on(ClientEvent.MACHINE_USE.value)
async def handle_machine_use(sid: str, data: dict) -> dict:
    """Handle machine use request."""
    from app.db.database import async_session_maker
    from app.services.machine_service import MachineService
    from app.services.silas_service import SilasReactionService

    session = get_session(sid)
    if not session:
        return {"success": False, "error": "Not authenticated"}

    machine_id = data.get("machine_id")
    if not machine_id:
        return {"success": False, "error": "Machine ID required"}

    user_id = UUID(session["user_id"])
    environment = session["environment"]
    f_score = session.get("f_score", 0)

    async with async_session_maker() as db:
        # Use the machine (machine_id is a string like "coffee-1", "beer-1")
        success, message, item_type = await MachineService.use_machine(
            db, user_id, machine_id
        )

        if not success:
            return {"success": False, "error": message}

        # Get updated inventory
        inventory = await MachineService.get_inventory_dict(db, user_id)

        # Broadcast animation to room
        await RoomManager.broadcast_to_environment(
            ServerEvent.MACHINE_ANIMATION.value,
            {
                "user_id": str(user_id),
                "machine_id": machine_id,
                "item_type": item_type,
            },
            environment,
        )

        # Send inventory update to user
        await manager.emit_to_sid(
            ServerEvent.INVENTORY_UPDATE.value,
            {"inventory": inventory, "item_received": item_type},
            sid,
        )

        # Check if Silas should react
        if SilasReactionService.should_react():
            reaction = SilasReactionService.get_reaction(item_type, f_score)
            if reaction:
                # Broadcast Silas reaction to room
                await RoomManager.broadcast_to_environment(
                    ServerEvent.SILAS_REACT.value,
                    {"message": reaction, "target_user": str(user_id)},
                    environment,
                )

        return {
            "success": True,
            "item_type": item_type,
            "inventory": inventory,
        }


# ============= Private Message Handlers =============

@sio.on(ClientEvent.MESSAGE_SEND.value)
async def handle_message_send(sid: str, data: dict) -> dict:
    """Handle sending a private message."""
    from app.db.database import async_session_maker
    from app.services.chat_service import ChatService
    from app.models.user import User
    from sqlalchemy import select

    session = get_session(sid)
    if not session:
        return {"success": False, "error": "Not authenticated"}

    user_id = UUID(session["user_id"])
    body = data.get("body", "").strip()
    conversation_id = data.get("conversation_id")
    other_user_id = data.get("other_user_id")

    if not body:
        return {"success": False, "error": "Message cannot be empty"}

    async with async_session_maker() as db:
        # Get or create conversation
        if conversation_id:
            conv_id = UUID(conversation_id)
        elif other_user_id:
            # Create new conversation
            conversation = await ChatService.get_or_create_conversation(
                db, user_id, UUID(other_user_id)
            )
            conv_id = conversation.id
        else:
            return {"success": False, "error": "conversation_id or other_user_id required"}

        # Send message
        success, error, message = await ChatService.send_message(
            db, conv_id, user_id, body
        )

        if not success:
            return {"success": False, "error": error}

        # Get sender name
        sender_result = await db.execute(
            select(User).where(User.id == user_id)
        )
        sender = sender_result.scalar_one()

        # Get conversation to find other participant
        conversation = await ChatService.get_conversation_by_id(db, conv_id)
        other_participant_id = (
            conversation.participant_2_id
            if conversation.participant_1_id == user_id
            else conversation.participant_1_id
        )

        # Build message payload
        message_data = {
            "id": str(message.id),
            "conversation_id": str(message.conversation_id),
            "sender_id": str(message.sender_id),
            "sender_name": sender.name,
            "body": message.body,
            "timestamp": message.timestamp.isoformat(),
            "is_edited": message.is_edited,
            "is_deleted": message.is_deleted,
        }

        # Send to other participant if online
        other_sid = await _get_user_socket_id(other_participant_id)
        if other_sid:
            await manager.emit_to_sid(
                ServerEvent.MESSAGE_NEW.value,
                {"conversation_id": str(conv_id), "message": message_data},
                other_sid,
            )

        return {
            "success": True,
            "message": message_data,
            "conversation_id": str(conv_id),
        }


@sio.on(ClientEvent.MESSAGE_EDIT.value)
async def handle_message_edit(sid: str, data: dict) -> dict:
    """Handle editing a message."""
    from app.db.database import async_session_maker
    from app.services.chat_service import ChatService

    session = get_session(sid)
    if not session:
        return {"success": False, "error": "Not authenticated"}

    user_id = UUID(session["user_id"])
    message_id = data.get("message_id")
    new_body = data.get("body", "").strip()

    if not message_id:
        return {"success": False, "error": "message_id required"}

    if not new_body:
        return {"success": False, "error": "Message cannot be empty"}

    async with async_session_maker() as db:
        success, error, message = await ChatService.edit_message(
            db, UUID(message_id), user_id, new_body
        )

        if not success:
            return {"success": False, "error": error}

        # Get conversation to find other participant
        conversation = await ChatService.get_conversation_by_id(db, message.conversation_id)
        other_participant_id = (
            conversation.participant_2_id
            if conversation.participant_1_id == user_id
            else conversation.participant_1_id
        )

        # Notify other participant
        other_sid = await _get_user_socket_id(other_participant_id)
        if other_sid:
            await manager.emit_to_sid(
                ServerEvent.MESSAGE_EDITED.value,
                {
                    "conversation_id": str(message.conversation_id),
                    "message_id": str(message.id),
                    "new_body": message.body,
                    "is_edited": True,
                },
                other_sid,
            )

        return {
            "success": True,
            "message_id": str(message.id),
            "new_body": message.body,
        }


@sio.on(ClientEvent.MESSAGE_DELETE.value)
async def handle_message_delete(sid: str, data: dict) -> dict:
    """Handle deleting a message."""
    from app.db.database import async_session_maker
    from app.services.chat_service import ChatService

    session = get_session(sid)
    if not session:
        return {"success": False, "error": "Not authenticated"}

    user_id = UUID(session["user_id"])
    message_id = data.get("message_id")

    if not message_id:
        return {"success": False, "error": "message_id required"}

    async with async_session_maker() as db:
        success, error, message = await ChatService.delete_message(
            db, UUID(message_id), user_id
        )

        if not success:
            return {"success": False, "error": error}

        # Get conversation to find other participant
        conversation = await ChatService.get_conversation_by_id(db, message.conversation_id)
        other_participant_id = (
            conversation.participant_2_id
            if conversation.participant_1_id == user_id
            else conversation.participant_1_id
        )

        # Notify other participant
        other_sid = await _get_user_socket_id(other_participant_id)
        if other_sid:
            await manager.emit_to_sid(
                ServerEvent.MESSAGE_DELETED.value,
                {
                    "conversation_id": str(message.conversation_id),
                    "message_id": str(message.id),
                    "is_deleted": True,
                },
                other_sid,
            )

        return {
            "success": True,
            "message_id": str(message.id),
        }


async def _get_user_socket_id(user_id: UUID) -> Optional[str]:
    """Get the socket ID for a user if they are online."""
    from app.db.database import async_session_maker
    from app.models.session import UserSession
    from sqlalchemy import select

    async with async_session_maker() as db:
        result = await db.execute(
            select(UserSession.socket_id).where(
                UserSession.user_id == user_id,
                UserSession.is_online == True,  # noqa: E712
                UserSession.socket_id.isnot(None)
            )
        )
        socket_id = result.scalar_one_or_none()
        return socket_id
