"""Conversations and messages REST API endpoints."""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.schemas.message import (
    ConversationCreate,
    ConversationListResponse,
    ConversationResponse,
    MessageEdit,
    MessageListResponse,
    MessageResponse,
    MessageSend,
    UserBrief,
)
from app.services.chat_service import ChatService
from app.models.user import User
from sqlalchemy import select

router = APIRouter(prefix="/conversations", tags=["conversations"])


async def get_user_by_id(db: AsyncSession, user_id: UUID) -> Optional[User]:
    """Helper to get user by ID."""
    result = await db.execute(select(User).where(User.id == user_id))
    return result.scalar_one_or_none()


@router.get("", response_model=ConversationListResponse)
async def list_conversations(
    user_id: UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all conversations for a user.
    
    Note: In a real app, user_id would come from authentication.
    For beta, we pass it as a query parameter.
    """
    conversations = await ChatService.get_user_conversations(db, user_id)
    
    response_conversations = []
    for conv in conversations:
        # Determine other user
        other_user = (
            conv.participant_2 
            if conv.participant_1_id == user_id 
            else conv.participant_1
        )
        
        # Get last message
        last_message = None
        if conv.messages:
            last_msg = conv.messages[-1]
            last_message = MessageResponse(
                id=last_msg.id,
                conversation_id=last_msg.conversation_id,
                sender_id=last_msg.sender_id,
                body=last_msg.body,
                timestamp=last_msg.timestamp,
                is_edited=last_msg.is_edited,
                is_deleted=last_msg.is_deleted,
            )
        
        response_conversations.append(
            ConversationResponse(
                id=conv.id,
                other_user=UserBrief(
                    id=other_user.id,
                    name=other_user.name,
                    f_score=other_user.f_score,
                ),
                created_at=conv.created_at,
                updated_at=conv.updated_at,
                last_message=last_message,
                unread_count=0,  # TODO: implement read tracking
            )
        )
    
    return ConversationListResponse(
        conversations=response_conversations,
        total=len(response_conversations),
    )


@router.post("", response_model=ConversationResponse)
async def create_or_get_conversation(
    data: ConversationCreate,
    user_id: UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a new conversation or get existing one with another user.
    """
    # Validate other user exists
    other_user = await get_user_by_id(db, data.other_user_id)
    if not other_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if data.other_user_id == user_id:
        raise HTTPException(status_code=400, detail="Cannot start conversation with yourself")
    
    conversation = await ChatService.get_or_create_conversation(
        db, user_id, data.other_user_id
    )
    
    return ConversationResponse(
        id=conversation.id,
        other_user=UserBrief(
            id=other_user.id,
            name=other_user.name,
            f_score=other_user.f_score,
        ),
        created_at=conversation.created_at,
        updated_at=conversation.updated_at,
        last_message=None,
        unread_count=0,
    )


@router.get("/{conversation_id}/messages", response_model=MessageListResponse)
async def get_conversation_messages(
    conversation_id: UUID,
    user_id: UUID = Query(..., description="Current user ID"),
    limit: int = Query(50, ge=1, le=100),
    before_id: Optional[UUID] = Query(None, description="Cursor for pagination"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get messages from a conversation with pagination.
    """
    success, error, messages = await ChatService.get_messages(
        db, conversation_id, user_id, limit=limit, before_id=before_id
    )
    
    if not success:
        raise HTTPException(status_code=403, detail=error)
    
    # Get sender names
    sender_cache: dict[UUID, str] = {}
    message_responses = []
    for msg in messages:
        if msg.sender_id not in sender_cache:
            sender = await get_user_by_id(db, msg.sender_id)
            sender_cache[msg.sender_id] = sender.name if sender else "Unknown"
        
        message_responses.append(
            MessageResponse(
                id=msg.id,
                conversation_id=msg.conversation_id,
                sender_id=msg.sender_id,
                sender_name=sender_cache[msg.sender_id],
                body=msg.body,
                timestamp=msg.timestamp,
                is_edited=msg.is_edited,
                is_deleted=msg.is_deleted,
            )
        )
    
    return MessageListResponse(
        messages=message_responses,
        has_more=len(messages) == limit,
        conversation_id=conversation_id,
    )


@router.post("/{conversation_id}/messages", response_model=MessageResponse)
async def send_message(
    conversation_id: UUID,
    data: MessageSend,
    user_id: UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db),
):
    """
    Send a message in a conversation.
    
    Note: For real-time delivery, use WebSocket message:send event instead.
    This endpoint is for REST API compatibility.
    """
    success, error, message = await ChatService.send_message(
        db, conversation_id, user_id, data.body
    )
    
    if not success:
        raise HTTPException(status_code=400, detail=error)
    
    # Get sender name
    sender = await get_user_by_id(db, user_id)
    
    return MessageResponse(
        id=message.id,
        conversation_id=message.conversation_id,
        sender_id=message.sender_id,
        sender_name=sender.name if sender else "Unknown",
        body=message.body,
        timestamp=message.timestamp,
        is_edited=message.is_edited,
        is_deleted=message.is_deleted,
    )


# Message-level endpoints
messages_router = APIRouter(prefix="/messages", tags=["messages"])


@messages_router.patch("/{message_id}", response_model=MessageResponse)
async def edit_message(
    message_id: UUID,
    data: MessageEdit,
    user_id: UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db),
):
    """
    Edit a message. Only the sender can edit.
    """
    success, error, message = await ChatService.edit_message(
        db, message_id, user_id, data.body
    )
    
    if not success:
        raise HTTPException(status_code=400, detail=error)
    
    sender = await get_user_by_id(db, user_id)
    
    return MessageResponse(
        id=message.id,
        conversation_id=message.conversation_id,
        sender_id=message.sender_id,
        sender_name=sender.name if sender else "Unknown",
        body=message.body,
        timestamp=message.timestamp,
        is_edited=message.is_edited,
        is_deleted=message.is_deleted,
    )


@messages_router.delete("/{message_id}", response_model=MessageResponse)
async def delete_message(
    message_id: UUID,
    user_id: UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db),
):
    """
    Soft-delete a message. Only the sender can delete.
    """
    success, error, message = await ChatService.delete_message(
        db, message_id, user_id
    )
    
    if not success:
        raise HTTPException(status_code=400, detail=error)
    
    sender = await get_user_by_id(db, user_id)
    
    return MessageResponse(
        id=message.id,
        conversation_id=message.conversation_id,
        sender_id=message.sender_id,
        sender_name=sender.name if sender else "Unknown",
        body=message.body,
        timestamp=message.timestamp,
        is_edited=message.is_edited,
        is_deleted=message.is_deleted,
    )
