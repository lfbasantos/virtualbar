"""WebSocket event type definitions."""
from enum import Enum
from typing import Any, TypedDict


class ClientEvent(str, Enum):
    """Events sent from client to server."""

    # Authentication
    AUTH = "auth"

    # Movement
    MOVE_KEYBOARD = "move:keyboard"
    MOVE_CLICK = "move:click"
    MOVE_STOP = "move:stop"

    # Silas interaction
    SILAS_CALL = "silas:call"
    SILAS_LEAVE = "silas:leave"
    SILAS_ACCEPT = "silas:accept"  # User accepts queue call
    SILAS_MESSAGE = "silas:message"

    # Chat
    BUBBLE_SEND = "bubble:send"
    MESSAGE_SEND = "message:send"
    MESSAGE_EDIT = "message:edit"
    MESSAGE_DELETE = "message:delete"

    # Machines
    MACHINE_USE = "machine:use"

    # Environment
    ENVIRONMENT_CHANGE = "environment:change"


class ServerEvent(str, Enum):
    """Events sent from server to client."""

    # Connection
    AUTH_SUCCESS = "auth:success"
    AUTH_ERROR = "auth:error"

    # Player state
    PLAYER_JOIN = "player:join"
    PLAYER_LEAVE = "player:leave"
    PLAYER_MOVE = "player:move"
    PLAYERS_LIST = "players:list"

    # Silas
    QUEUE_JOINED = "queue:joined"
    QUEUE_POSITION = "queue:position"
    QUEUE_LEFT = "queue:left"
    QUEUE_TIMEOUT = "queue:timeout"
    SILAS_CONVERSATION_START = "silas:conversation_start"
    SILAS_CONVERSATION_END = "silas:conversation_end"
    SILAS_MESSAGE = "silas:message"
    SILAS_TYPING = "silas:typing"
    SILAS_SHOUT = "silas:shout"
    SILAS_REACT = "silas:react"  # Silas reacts to machine use

    # Chat
    BUBBLE_SHOW = "bubble:show"
    BUBBLE_ERROR = "bubble:error"
    MESSAGE_NEW = "message:new"
    MESSAGE_EDITED = "message:edited"
    MESSAGE_DELETED = "message:deleted"

    # Machine
    MACHINE_ANIMATION = "machine:animation"
    INVENTORY_UPDATE = "inventory:update"

    # F-Score
    FSCORE_UPDATE = "fscore:update"
    VIP_UNLOCKED = "vip:unlocked"
    TROPHY_UNLOCKED = "trophy:unlocked"

    # Environment
    ENVIRONMENT_ENTERED = "environment:entered"
    ENVIRONMENT_DENIED = "environment:denied"

    # Errors
    ERROR = "error"


class PlayerJoinData(TypedDict):
    """Data for player:join event."""

    user_id: str
    name: str
    f_score: int
    position_x: float
    position_y: float


class PlayerMoveData(TypedDict):
    """Data for player:move event."""

    user_id: str
    position_x: float
    position_y: float
    direction: str


class BubbleShowData(TypedDict):
    """Data for bubble:show event."""

    user_id: str
    message: str
    duration: int


class ErrorData(TypedDict):
    """Data for error event."""

    code: str
    message: str
    detail: Any
