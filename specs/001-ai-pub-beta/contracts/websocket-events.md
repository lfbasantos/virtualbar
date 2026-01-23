# WebSocket Events Contract: AI Pub Beta

**Date**: 2026-01-22  
**Protocol**: Socket.IO v4  
**Namespace**: `/game`

## Connection

### URL
```
ws://localhost:8000/socket.io/?transport=websocket
```

### Authentication
```javascript
// Connect with session token
const socket = io('/game', {
  auth: {
    session_id: 'uuid-from-select-user-response'
  }
});
```

---

## Client → Server Events

### Movement

#### `move:keyboard`
Continuous movement via keyboard input.

```typescript
interface MoveKeyboardPayload {
  direction: 'up' | 'down' | 'left' | 'right';
  pressed: boolean; // true = key down, false = key up
}
```

#### `move:click`
Click-to-move pathfinding request.

```typescript
interface MoveClickPayload {
  target_x: number;
  target_y: number;
}
```

#### `move:stop`
Stop all movement (keyboard released or destination reached).

```typescript
// No payload
```

---

### Chat

#### `bubble:send`
Send ephemeral speech bubble.

```typescript
interface BubbleSendPayload {
  body: string; // max 60 characters
}
```

**Server Response**: `bubble:error` if body > 60 chars

#### `message:send`
Send private message.

```typescript
interface MessageSendPayload {
  recipient_id: string; // UUID
  body: string; // max 2000 characters
}
```

---

### Silas Interaction

#### `silas:call`
Request to call Silas (when in counter zone).

```typescript
// No payload
```

**Server Response**: 
- `silas:conversation_start` if Silas is free
- `queue:joined` if Silas is busy

#### `silas:respond`
User responds when called from queue.

```typescript
// No payload
```

#### `silas:message`
Send message to Silas during conversation.

```typescript
interface SilasMessagePayload {
  body: string;
}
```

#### `silas:end`
End conversation with Silas.

```typescript
// No payload
```

---

### Machine Interaction

#### `machine:use`
Use a self-service machine.

```typescript
interface MachineUsePayload {
  machine_id: string; // UUID
}
```

---

### Environment

#### `environment:change`
Request to change environment (walk through door/exit).

```typescript
interface EnvironmentChangePayload {
  target_environment: string; // 'main_bar' | 'vip_room' | 'outdoor_patio'
}
```

**Server Response**: 
- `environment:entered` on success
- `environment:denied` if F-Score too low (VIP Room)

---

## Server → Client Events

### Player Events

#### `player:join`
Another player joined current environment.

```typescript
interface PlayerJoinPayload {
  user: {
    id: string;
    name: string;
    f_score: number;
    f_score_tier: 'grumpy' | 'neutral' | 'friendly';
    has_trophy_badge: boolean;
  };
  position: { x: number; y: number };
}
```

#### `player:leave`
Player left current environment.

```typescript
interface PlayerLeavePayload {
  user_id: string;
}
```

#### `player:move`
Player position update (sent every 50ms during movement).

```typescript
interface PlayerMovePayload {
  user_id: string;
  position: { x: number; y: number };
  is_moving: boolean;
  direction?: 'up' | 'down' | 'left' | 'right';
}
```

#### `player:disconnect`
Player disconnected from server.

```typescript
interface PlayerDisconnectPayload {
  user_id: string;
}
```

---

### Chat Events

#### `bubble:show`
Speech bubble appeared (broadcast to environment).

```typescript
interface BubbleShowPayload {
  user_id: string;
  body: string;
  duration_ms: number; // 5000-8000
}
```

#### `bubble:error`
Failed to send bubble.

```typescript
interface BubbleErrorPayload {
  code: 'TOO_LONG';
  message: string; // localized
}
```

#### `message:new`
New private message received.

```typescript
interface MessageNewPayload {
  message: {
    id: string;
    sender: { id: string; name: string };
    body: string;
    timestamp: string; // ISO 8601
  };
  conversation_id: string;
}
```

#### `message:edited`
Message was edited.

```typescript
interface MessageEditedPayload {
  message_id: string;
  new_body: string;
}
```

#### `message:deleted`
Message was deleted.

```typescript
interface MessageDeletedPayload {
  message_id: string;
}
```

---

### Silas Events

#### `silas:state`
Silas state changed.

```typescript
interface SilasStatePayload {
  state: 'idle' | 'busy' | 'queue_mode';
  current_customer_id?: string;
}
```

#### `silas:conversation_start`
Conversation with Silas started.

```typescript
interface SilasConversationStartPayload {
  personality: 'grumpy' | 'neutral' | 'friendly';
}
```

#### `silas:message`
Silas sends a message.

```typescript
interface SilasMessagePayload {
  body: string;
  is_typing: boolean; // true while streaming
}
```

#### `silas:bubble`
Silas shouts a bubble (pre-recorded, queue management).

```typescript
interface SilasBubblePayload {
  body: string;
  duration_ms: number;
}
```

---

### Queue Events

#### `queue:joined`
User joined Silas queue.

```typescript
interface QueueJoinedPayload {
  position: number;
  has_priority: boolean;
}
```

#### `queue:update`
Queue position changed.

```typescript
interface QueueUpdatePayload {
  position: number;
}
```

#### `queue:called`
User is called to front of queue (30s to respond).

```typescript
interface QueueCalledPayload {
  timeout_seconds: 30;
}
```

#### `queue:timeout`
User didn't respond in time, removed from queue.

```typescript
// No payload
```

---

### Machine Events

#### `machine:animation`
Machine is being used (broadcast to environment).

```typescript
interface MachineAnimationPayload {
  user_id: string;
  machine_id: string;
  machine_type: 'coffee' | 'beer' | 'tea';
}
```

#### `machine:complete`
Machine use completed.

```typescript
interface MachineCompletePayload {
  item_type: 'coffee' | 'beer' | 'tea';
  new_inventory_count: number;
}
```

---

### F-Score Events

#### `fscore:update`
User's F-Score changed.

```typescript
interface FScoreUpdatePayload {
  new_score: number;
  delta: number;
  reason: 'daily_visit' | 'conversation' | 'machine_use' | 'absence' | 'hostile';
  new_tier?: 'grumpy' | 'neutral' | 'friendly';
}
```

#### `fscore:unlock`
New unlock achieved.

```typescript
interface FScoreUnlockPayload {
  unlock_type: 'vip_room' | 'trophy_badge' | 'priority_queue' | 'proactive_silas';
  message: string; // localized celebration message
}
```

---

### Environment Events

#### `environment:entered`
Successfully entered new environment.

```typescript
interface EnvironmentEnteredPayload {
  environment: {
    id: string;
    name: string;
    display_name: string;
  };
  spawn_position: { x: number; y: number };
  players_present: PlayerJoinPayload[];
}
```

#### `environment:denied`
Cannot enter environment.

```typescript
interface EnvironmentDeniedPayload {
  reason: 'INSUFFICIENT_FSCORE';
  required_fscore: number;
  current_fscore: number;
  message: string; // localized
}
```

---

## Error Handling

All errors follow this format:

```typescript
interface SocketError {
  event: string; // original event that failed
  code: string;
  message: string; // localized
}
```

Sent via `error` event:
```javascript
socket.on('error', (error: SocketError) => {
  console.error(`${error.event} failed: ${error.message}`);
});
```

---

## Rooms (Server-Side)

| Room Name | Description | Members |
|-----------|-------------|---------|
| `env:main_bar` | Main Bar environment | Users in Main Bar |
| `env:vip_room` | VIP Room environment | Users in VIP Room |
| `env:outdoor_patio` | Outdoor Patio environment | Users in Patio |
| `user:{userId}` | Private room for user | Single user (for DMs) |
| `silas:conversation` | Active Silas conversation | Current Silas customer |
