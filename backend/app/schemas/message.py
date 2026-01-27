"""Message and conversation Pydantic schemas."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


# ============= Request Schemas =============

class MessageSend(BaseModel):
    """Request to send a message."""
    body: str = Field(..., min_length=1, max_length=2000)


class MessageEdit(BaseModel):
    """Request to edit a message."""
    body: str = Field(..., min_length=1, max_length=2000)


class ConversationCreate(BaseModel):
    """Request to create or get a conversation."""
    other_user_id: UUID


# ============= Response Schemas =============

class UserBrief(BaseModel):
    """Brief user info for message display."""
    id: UUID
    name: str
    f_score: int

    class Config:
        from_attributes = True


class MessageResponse(BaseModel):
    """Message response."""
    id: UUID
    conversation_id: UUID
    sender_id: UUID
    sender_name: Optional[str] = None
    body: str
    timestamp: datetime
    is_edited: bool
    is_deleted: bool

    class Config:
        from_attributes = True


class ConversationResponse(BaseModel):
    """Conversation response with last message preview."""
    id: UUID
    other_user: UserBrief
    created_at: datetime
    updated_at: datetime
    last_message: Optional[MessageResponse] = None
    unread_count: int = 0

    class Config:
        from_attributes = True


class ConversationListResponse(BaseModel):
    """List of conversations."""
    conversations: list[ConversationResponse]
    total: int


class MessageListResponse(BaseModel):
    """List of messages with pagination info."""
    messages: list[MessageResponse]
    has_more: bool
    conversation_id: UUID


# ============= WebSocket Event Payloads =============

class MessageSendPayload(BaseModel):
    """Payload for message:send WebSocket event."""
    conversation_id: Optional[UUID] = None  # If existing conversation
    other_user_id: Optional[UUID] = None    # If starting new conversation
    body: str = Field(..., min_length=1, max_length=2000)


class MessageEditPayload(BaseModel):
    """Payload for message:edit WebSocket event."""
    message_id: UUID
    body: str = Field(..., min_length=1, max_length=2000)


class MessageDeletePayload(BaseModel):
    """Payload for message:delete WebSocket event."""
    message_id: UUID


class MessageNewEvent(BaseModel):
    """Event emitted when a new message is sent."""
    conversation_id: UUID
    message: MessageResponse


class MessageEditedEvent(BaseModel):
    """Event emitted when a message is edited."""
    conversation_id: UUID
    message_id: UUID
    new_body: str
    is_edited: bool = True


class MessageDeletedEvent(BaseModel):
    """Event emitted when a message is deleted."""
    conversation_id: UUID
    message_id: UUID
    is_deleted: bool = True
