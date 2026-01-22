# Data Model: AI Pub Beta

**Date**: 2026-01-22  
**Branch**: `001-ai-pub-beta`

## Infrastructure Components

| Component | Purpose | Persistence |
|-----------|---------|-------------|
| **PostgreSQL 15+** | Primary data store (users, messages, F-Score, events) | Persistent |
| **Redis 7+** | WebSocket pub/sub for Socket.IO scaling | Ephemeral |

> **Note**: Redis stores no persistent data. It enables horizontal scaling by synchronizing WebSocket events across multiple backend pods.

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o| UserSession : "has active"
    User ||--o{ Message : "sends"
    User ||--o{ FScoreLog : "tracks"
    User ||--o{ Inventory : "owns"
    User ||--o{ EventLog : "generates"
    User ||--o| SilasQueue : "joins"
    
    Conversation ||--|{ Message : "contains"
    User }|--|| Conversation : "participant_1"
    User }|--|| Conversation : "participant_2"
    
    Environment ||--o{ UserSession : "hosts"
    Environment ||--o{ Machine : "contains"
    Environment ||--o{ EventLog : "location of"
    
    User {
        uuid id PK
        varchar name UK
        integer f_score "0-100"
        varchar language "en, pt-BR"
        date last_visit_date
        timestamp last_active_at
        timestamp created_at
    }
    
    UserSession {
        uuid id PK
        uuid user_id FK,UK
        uuid environment_id FK
        float position_x
        float position_y
        boolean is_online
        varchar socket_id
        timestamp last_active_at
    }
    
    Environment {
        uuid id PK
        varchar name UK
        varchar display_name_en
        varchar display_name_pt
        integer min_fscore "0=public, 50=VIP"
        varchar tilemap_key
    }
    
    Machine {
        uuid id PK
        uuid environment_id FK
        varchar machine_type "coffee, beer, tea"
        float position_x
        float position_y
    }
    
    Conversation {
        uuid id PK
        uuid participant_1_id FK
        uuid participant_2_id FK
        timestamp created_at
        timestamp updated_at
    }
    
    Message {
        uuid id PK
        uuid conversation_id FK
        uuid sender_id FK
        text body "max 2000 chars"
        timestamp timestamp
        boolean is_edited
        boolean is_deleted
    }
    
    SilasQueue {
        uuid id PK
        uuid user_id FK,UK
        integer position
        timestamp joined_at
        timestamp called_at
        boolean priority "F-Score >= 70"
    }
    
    FScoreLog {
        uuid id PK
        uuid user_id FK
        varchar action_type
        integer points_delta
        date action_date
        timestamp created_at
    }
    
    Inventory {
        uuid id PK
        uuid user_id FK
        varchar item_type "coffee, beer, tea"
        integer quantity
        timestamp updated_at
    }
    
    EventLog {
        uuid id PK
        uuid user_id FK
        varchar event_type
        uuid environment_id FK
        jsonb metadata
        timestamp timestamp
        uuid session_id
    }
```

## Entity Definitions

### User

Represents a player character (predefined for beta).

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| name | VARCHAR(50) | NOT NULL, UNIQUE | Character name (João, Maria, Pedro, Ana) |
| f_score | INTEGER | DEFAULT 0, CHECK 0-100 | Friendship score with Silas |
| language | VARCHAR(10) | DEFAULT 'en' | Preferred language (en, pt-BR) |
| last_visit_date | DATE | NULLABLE | Last calendar day visited (for daily bonus) |
| last_active_at | TIMESTAMP | NULLABLE | Last activity timestamp (for absence penalty) |
| created_at | TIMESTAMP | DEFAULT NOW() | Record creation time |

**Initial Data (Beta)**:
```sql
INSERT INTO users (name, f_score) VALUES
  ('João', 45),
  ('Maria', 35),
  ('Pedro', 10),
  ('Ana', 60);
```

---

### UserSession

Tracks active user state in the game world.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| user_id | UUID | FK → User, UNIQUE | One session per user |
| environment_id | UUID | FK → Environment | Current environment |
| position_x | FLOAT | NOT NULL | X coordinate on map |
| position_y | FLOAT | NOT NULL | Y coordinate on map |
| is_online | BOOLEAN | DEFAULT false | Currently connected |
| socket_id | VARCHAR(100) | NULLABLE | WebSocket connection ID |
| last_active_at | TIMESTAMP | DEFAULT NOW() | Last activity (for timeout) |

---

### Environment

Represents a bar area (Main Bar, VIP Room, Outdoor Patio).

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| name | VARCHAR(50) | NOT NULL, UNIQUE | Environment name |
| display_name_en | VARCHAR(100) | NOT NULL | English display name |
| display_name_pt | VARCHAR(100) | NOT NULL | Portuguese display name |
| min_fscore | INTEGER | DEFAULT 0 | Minimum F-Score to enter |
| tilemap_key | VARCHAR(100) | NOT NULL | Phaser tilemap asset key |

**Initial Data**:
```sql
INSERT INTO environments (name, display_name_en, display_name_pt, min_fscore, tilemap_key) VALUES
  ('main_bar', 'Main Bar', 'Bar Principal', 0, 'map_main_bar'),
  ('vip_room', 'VIP Room', 'Sala VIP', 50, 'map_vip_room'),
  ('outdoor_patio', 'Outdoor Patio', 'Pátio Externo', 0, 'map_patio');
```

---

### Machine

Self-service machines placed in environments.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| environment_id | UUID | FK → Environment | Location |
| machine_type | VARCHAR(50) | NOT NULL | coffee, beer, tea |
| position_x | FLOAT | NOT NULL | X coordinate on map |
| position_y | FLOAT | NOT NULL | Y coordinate on map |

**Initial Data**:
```sql
INSERT INTO machines (environment_id, machine_type, position_x, position_y) VALUES
  -- Main Bar machines
  ((SELECT id FROM environments WHERE name = 'main_bar'), 'coffee', 100.0, 200.0),
  ((SELECT id FROM environments WHERE name = 'main_bar'), 'beer', 150.0, 200.0),
  -- VIP Room machines  
  ((SELECT id FROM environments WHERE name = 'vip_room'), 'tea', 80.0, 150.0),
  -- Outdoor Patio machines
  ((SELECT id FROM environments WHERE name = 'outdoor_patio'), 'coffee', 120.0, 180.0);
```

---

### Message

Private chat messages between users.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| conversation_id | UUID | FK → Conversation | Parent conversation |
| sender_id | UUID | FK → User | Message author |
| body | TEXT | NOT NULL, MAX 2000 | Message content |
| timestamp | TIMESTAMP | DEFAULT NOW() | Send time |
| is_edited | BOOLEAN | DEFAULT false | Has been edited |
| is_deleted | BOOLEAN | DEFAULT false | Soft delete flag |

---

### Conversation

Groups messages between two participants.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| participant_1_id | UUID | FK → User | First participant |
| participant_2_id | UUID | FK → User | Second participant |
| created_at | TIMESTAMP | DEFAULT NOW() | Conversation start |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last message time |

**Constraint**: UNIQUE(participant_1_id, participant_2_id) with ordering

---

### SilasQueue

Manages queue for Silas interaction.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| user_id | UUID | FK → User, UNIQUE | User in queue |
| position | INTEGER | NOT NULL | Queue position (1 = front) |
| joined_at | TIMESTAMP | DEFAULT NOW() | When joined queue |
| called_at | TIMESTAMP | NULLABLE | When called to front |
| priority | BOOLEAN | DEFAULT false | Has VIP priority (F-Score ≥70) |

---

### FScoreLog

Audit trail for F-Score changes (for daily cap enforcement).

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| user_id | UUID | FK → User | User affected |
| action_type | VARCHAR(50) | NOT NULL | Type of action (daily_visit, conversation, machine_use, absence, hostile) |
| points_delta | INTEGER | NOT NULL | Points added/removed |
| action_date | DATE | NOT NULL | Calendar date of action |
| created_at | TIMESTAMP | DEFAULT NOW() | Record creation |

**Constraint**: UNIQUE(user_id, action_type, action_date) for positive actions (enforces daily cap)

---

### Inventory

Items collected by users from machines.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| user_id | UUID | FK → User | Item owner |
| item_type | VARCHAR(50) | NOT NULL | coffee, beer, tea |
| quantity | INTEGER | DEFAULT 0 | Item count |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update |

**Constraint**: UNIQUE(user_id, item_type)

---

### EventLog

Comprehensive audit trail for all user actions and system events (analytics/reporting).

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| user_id | UUID | FK → User, NOT NULL | User who triggered event |
| event_type | VARCHAR(50) | NOT NULL | Event category (see enum below) |
| environment_id | UUID | FK → Environment, NULLABLE | Environment where event occurred |
| metadata | JSONB | DEFAULT '{}' | Event-specific data (see examples) |
| timestamp | TIMESTAMP | DEFAULT NOW() | Event occurrence time |
| session_id | UUID | NULLABLE | Session reference for grouping |

**Event Types Enum**:
```
session_start, session_end, movement, environment_change,
bubble_sent, message_sent, message_edited, message_deleted,
silas_call, silas_conversation_start, silas_conversation_end,
machine_use, queue_join, queue_leave, fscore_change,
vip_unlock, trophy_unlock, language_change
```

**Metadata Examples**:
```json
// session_start
{ "character_name": "João", "initial_fscore": 45 }

// movement (throttled 1/sec)
{ "from": {"x": 100, "y": 200}, "to": {"x": 150, "y": 200}, "method": "keyboard" }

// environment_change
{ "from_environment": "main_bar", "to_environment": "vip_room" }

// message_sent
{ "recipient_id": "uuid", "message_length": 45, "is_to_silas": false }

// machine_use
{ "machine_type": "coffee", "inventory_count_after": 3 }

// fscore_change
{ "delta": 5, "reason": "conversation", "new_score": 50 }

// vip_unlock
{ "unlock_type": "vip_room", "fscore_at_unlock": 50 }
```

**Note**: Message content is NOT logged (privacy). Only length is captured.

---

## State Transitions

### User F-Score States

```mermaid
stateDiagram-v2
    [*] --> GRUMPY: Initial (0-30)
    
    GRUMPY --> NEUTRAL: F-Score >= 31
    NEUTRAL --> GRUMPY: F-Score <= 30
    
    NEUTRAL --> FRIENDLY: F-Score >= 70
    FRIENDLY --> NEUTRAL: F-Score <= 69
    
    GRUMPY --> VIP_UNLOCKED: F-Score >= 50
    NEUTRAL --> VIP_UNLOCKED: F-Score >= 50
    
    FRIENDLY --> TROPHY_BADGE: F-Score >= 90
    
    note right of GRUMPY: 0-30 points
    note right of NEUTRAL: 31-69 points
    note right of FRIENDLY: 70-100 points
```

### Silas States

```mermaid
stateDiagram-v2
    [*] --> IDLE
    
    IDLE --> BUSY: User calls Silas
    BUSY --> IDLE: Conversation ends
    BUSY --> IDLE: 30s timeout
    
    BUSY --> QUEUE_MODE: Queue length > 0
    QUEUE_MODE --> BUSY: Next user called
    QUEUE_MODE --> IDLE: Queue empty
    
    note right of IDLE: Back turned to bar
    note right of BUSY: In conversation
    note right of QUEUE_MODE: Shouts every 2min if > 4 waiting
```

---

## Indexes

```sql
-- User Session
CREATE INDEX idx_user_session_user ON user_sessions(user_id);
CREATE INDEX idx_user_session_environment ON user_sessions(environment_id);

-- Machine
CREATE INDEX idx_machine_environment ON machines(environment_id);

-- Messages
CREATE INDEX idx_message_conversation ON messages(conversation_id);
CREATE INDEX idx_message_timestamp ON messages(timestamp);

-- F-Score Log
CREATE INDEX idx_fscore_log_user_date ON fscore_logs(user_id, action_date);

-- Silas Queue
CREATE INDEX idx_silas_queue_position ON silas_queue(position);

-- Event Log (high volume - optimized)
CREATE INDEX idx_event_log_user ON event_logs(user_id);
CREATE INDEX idx_event_log_type ON event_logs(event_type);
CREATE INDEX idx_event_log_timestamp ON event_logs(timestamp);
CREATE INDEX idx_event_log_user_type ON event_logs(user_id, event_type);
CREATE INDEX idx_event_log_user_timestamp ON event_logs(user_id, timestamp);
```

---

## Validation Rules

| Entity | Field | Rule |
|--------|-------|------|
| User | f_score | 0 ≤ value ≤ 100 (clamped) |
| User | name | Immutable for beta |
| User | language | Enum: 'en', 'pt-BR' |
| Message | body | 1 ≤ length ≤ 2000 chars |
| Machine | machine_type | Enum: coffee, beer, tea |
| SilasQueue | position | Auto-increment, recalculate on remove |
| FScoreLog | action_type | Enum: daily_visit, conversation, machine_use, absence, hostile |
| Inventory | item_type | Enum: coffee, beer, tea |
| EventLog | event_type | See EventLog enum list |

> **Note**: Speech bubbles (60 char max) are not persisted - they are transient WebSocket events only.
