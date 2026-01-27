"""Chat service for private conversations."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.message import Conversation, Message
from app.models.user import User


class ChatService:
    """Service for managing private conversations and messages."""

    # Maximum message length
    MAX_MESSAGE_LENGTH = 2000

    @classmethod
    async def get_or_create_conversation(
        cls, db: AsyncSession, user_1_id: UUID, user_2_id: UUID
    ) -> Conversation:
        """
        Get existing conversation between two users or create new one.
        
        The order of user IDs doesn't matter - we normalize by always
        storing the smaller UUID as participant_1.
        """
        # Normalize order - smaller UUID is always participant_1
        if str(user_1_id) > str(user_2_id):
            user_1_id, user_2_id = user_2_id, user_1_id

        # Try to find existing conversation
        result = await db.execute(
            select(Conversation).where(
                and_(
                    Conversation.participant_1_id == user_1_id,
                    Conversation.participant_2_id == user_2_id
                )
            )
        )
        conversation = result.scalar_one_or_none()

        if conversation:
            return conversation

        # Create new conversation
        conversation = Conversation(
            participant_1_id=user_1_id,
            participant_2_id=user_2_id
        )
        db.add(conversation)
        await db.commit()
        await db.refresh(conversation)
        return conversation

    @classmethod
    async def get_conversation_by_id(
        cls, db: AsyncSession, conversation_id: UUID
    ) -> Optional[Conversation]:
        """Get a conversation by ID with messages loaded."""
        result = await db.execute(
            select(Conversation)
            .options(selectinload(Conversation.messages))
            .where(Conversation.id == conversation_id)
        )
        return result.scalar_one_or_none()

    @classmethod
    async def get_user_conversations(
        cls, db: AsyncSession, user_id: UUID
    ) -> list[Conversation]:
        """Get all conversations for a user, ordered by most recent activity."""
        result = await db.execute(
            select(Conversation)
            .options(
                selectinload(Conversation.participant_1),
                selectinload(Conversation.participant_2),
                selectinload(Conversation.messages)
            )
            .where(
                or_(
                    Conversation.participant_1_id == user_id,
                    Conversation.participant_2_id == user_id
                )
            )
            .order_by(Conversation.updated_at.desc())
        )
        return list(result.scalars().all())

    @classmethod
    async def send_message(
        cls, 
        db: AsyncSession, 
        conversation_id: UUID,
        sender_id: UUID,
        body: str
    ) -> tuple[bool, str, Optional[Message]]:
        """
        Send a message in a conversation.
        
        Returns:
            Tuple of (success, error_message, message)
        """
        # Validate message length
        if not body or not body.strip():
            return False, "Message cannot be empty", None
        
        if len(body) > cls.MAX_MESSAGE_LENGTH:
            return False, f"Message too long (max {cls.MAX_MESSAGE_LENGTH} chars)", None

        # Get conversation
        result = await db.execute(
            select(Conversation).where(Conversation.id == conversation_id)
        )
        conversation = result.scalar_one_or_none()
        
        if not conversation:
            return False, "Conversation not found", None

        # Verify sender is a participant
        if not conversation.has_participant(sender_id):
            return False, "You are not part of this conversation", None

        # Create message
        message = Message(
            conversation_id=conversation_id,
            sender_id=sender_id,
            body=body.strip()
        )
        db.add(message)

        # Update conversation's updated_at
        conversation.updated_at = datetime.utcnow()

        await db.commit()
        await db.refresh(message)
        
        return True, "", message

    @classmethod
    async def edit_message(
        cls,
        db: AsyncSession,
        message_id: UUID,
        user_id: UUID,
        new_body: str
    ) -> tuple[bool, str, Optional[Message]]:
        """
        Edit a message. Only the sender can edit.
        
        Returns:
            Tuple of (success, error_message, message)
        """
        if not new_body or not new_body.strip():
            return False, "Message cannot be empty", None

        if len(new_body) > cls.MAX_MESSAGE_LENGTH:
            return False, f"Message too long (max {cls.MAX_MESSAGE_LENGTH} chars)", None

        # Get message
        result = await db.execute(
            select(Message).where(Message.id == message_id)
        )
        message = result.scalar_one_or_none()

        if not message:
            return False, "Message not found", None

        if message.sender_id != user_id:
            return False, "You can only edit your own messages", None

        if message.is_deleted:
            return False, "Cannot edit a deleted message", None

        # Update message
        message.body = new_body.strip()
        message.is_edited = True

        await db.commit()
        await db.refresh(message)

        return True, "", message

    @classmethod
    async def delete_message(
        cls,
        db: AsyncSession,
        message_id: UUID,
        user_id: UUID
    ) -> tuple[bool, str, Optional[Message]]:
        """
        Soft-delete a message. Only the sender can delete.
        
        Returns:
            Tuple of (success, error_message, message)
        """
        # Get message
        result = await db.execute(
            select(Message).where(Message.id == message_id)
        )
        message = result.scalar_one_or_none()

        if not message:
            return False, "Message not found", None

        if message.sender_id != user_id:
            return False, "You can only delete your own messages", None

        if message.is_deleted:
            return False, "Message already deleted", None

        # Soft delete
        message.is_deleted = True
        message.body = "[Message deleted]"

        await db.commit()
        await db.refresh(message)

        return True, "", message

    @classmethod
    async def get_messages(
        cls,
        db: AsyncSession,
        conversation_id: UUID,
        user_id: UUID,
        limit: int = 50,
        before_id: Optional[UUID] = None
    ) -> tuple[bool, str, list[Message]]:
        """
        Get messages from a conversation with pagination.
        
        Returns:
            Tuple of (success, error_message, messages)
        """
        # Verify user is part of conversation
        conv_result = await db.execute(
            select(Conversation).where(Conversation.id == conversation_id)
        )
        conversation = conv_result.scalar_one_or_none()

        if not conversation:
            return False, "Conversation not found", []

        if not conversation.has_participant(user_id):
            return False, "You are not part of this conversation", []

        # Build query
        query = (
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.timestamp.desc())
            .limit(limit)
        )

        # Add cursor pagination if before_id provided
        if before_id:
            before_result = await db.execute(
                select(Message.timestamp).where(Message.id == before_id)
            )
            before_timestamp = before_result.scalar_one_or_none()
            if before_timestamp:
                query = query.where(Message.timestamp < before_timestamp)

        result = await db.execute(query)
        messages = list(result.scalars().all())

        # Return in chronological order
        messages.reverse()

        return True, "", messages

    @classmethod
    async def get_other_participant(
        cls, db: AsyncSession, conversation: Conversation, user_id: UUID
    ) -> Optional[User]:
        """Get the other participant in a conversation."""
        other_id = (
            conversation.participant_2_id 
            if conversation.participant_1_id == user_id 
            else conversation.participant_1_id
        )
        result = await db.execute(
            select(User).where(User.id == other_id)
        )
        return result.scalar_one_or_none()
