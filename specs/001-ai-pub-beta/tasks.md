# Tasks: AI Pub Beta

**Input**: Design documents from `/specs/001-ai-pub-beta/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅

**Tests**: Not explicitly requested in specification. Test tasks excluded.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/` (Python/FastAPI), `frontend/` (TypeScript/Phaser)
- Structure follows plan.md project structure

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization, Docker, database, and development environment

- [X] T001 Create project directory structure per plan.md (`backend/app/`, `frontend/src/`)
- [X] T002 [P] Create `docker-compose.yml` with PostgreSQL 15, Redis 7, Ollama, backend, frontend services
- [X] T003 [P] Initialize Python backend with `pyproject.toml` and `requirements.txt` (FastAPI, asyncpg, SQLAlchemy, python-socketio, ollama, redis)
- [X] T004 [P] Initialize TypeScript frontend with `package.json` and `vite.config.ts` (Phaser 3, Socket.IO client, i18next, EasyStar.js)
- [X] T005 [P] Create backend `app/config.py` with environment configuration (DATABASE_URL, REDIS_URL, OLLAMA_HOST, CORS)
- [X] T006 [P] Create frontend `src/config.ts` with environment configuration (API_URL, WEBSOCKET_URL)
- [X] T007 [P] Configure linting: `ruff` for Python, `eslint`/`prettier` for TypeScript
- [X] T008 [P] Create backend `Dockerfile` and frontend `Dockerfile`
- [X] T009 [P] Create `.env.example` files for backend and frontend

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Database Foundation

- [X] T010 Setup Alembic migrations in `backend/alembic/`
- [X] T011 Create `backend/app/db/database.py` with async PostgreSQL connection pool (asyncpg)
- [X] T012 [P] Create User model in `backend/app/models/user.py` with id, name, f_score, language, last_visit_date, last_active_at
- [X] T013 [P] Create Environment model in `backend/app/models/environment.py` with id, name, display_name_en, display_name_pt, min_fscore, tilemap_key
- [X] T014 [P] Create Machine model in `backend/app/models/environment.py` with id, environment_id, machine_type, position_x, position_y
- [X] T015 [P] Create UserSession model in `backend/app/models/session.py` with id, user_id, environment_id, position_x, position_y, is_online, socket_id
- [X] T016 Generate initial Alembic migration for User, Environment, Machine, UserSession tables
- [X] T017 Create `backend/app/db/seed.py` with initial data (4 users, 3 environments, machines)

### API Foundation

- [X] T018 Create FastAPI app entry point in `backend/app/main.py` with CORS and router setup
- [X] T019 [P] Create error handling middleware in `backend/app/middleware/errors.py`
- [X] T020 [P] Create base response schemas in `backend/app/schemas/base.py`

### WebSocket Foundation

- [X] T021 Create Socket.IO server integration in `backend/app/websocket/connection_manager.py` with Redis adapter
- [X] T021a [P] Configure AsyncRedisManager for Socket.IO horizontal scaling support
- [X] T022 [P] Define WebSocket event types in `backend/app/websocket/events.py`
- [X] T023 Create room management for environments in `backend/app/websocket/rooms.py`

### Frontend Foundation

- [X] T024 Create Phaser game initialization in `frontend/src/game/Game.ts`
- [X] T025 [P] Create BootScene for asset loading in `frontend/src/game/scenes/BootScene.ts`
- [X] T026 [P] Create Socket.IO service in `frontend/src/services/SocketService.ts`
- [X] T027 [P] Create API service in `frontend/src/services/ApiService.ts`
- [X] T028 [P] Create i18n service with i18next in `frontend/src/services/I18nService.ts`
- [X] T029 [P] Create English translations in `frontend/src/i18n/en.json`
- [X] T030 [P] Create Portuguese translations in `frontend/src/i18n/pt-BR.json`
- [X] T031 [P] Create backend English translations in `backend/app/i18n/en.json`
- [X] T032 [P] Create backend Portuguese translations in `backend/app/i18n/pt-BR.json`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - User Selection and Bar Entry (Priority: P1) 🎯 MVP

**Goal**: Users can select a character, choose language, and enter the Main Bar

**Independent Test**: Launch app → select language → select character → verify Main Bar loads with avatar visible

### Implementation for User Story 1

- [X] T033 [P] [US1] Create UserService in `backend/app/services/user_service.py` with list_users, get_user, select_user
- [X] T034 [P] [US1] Create User schemas in `backend/app/schemas/user.py` (UserResponse, SessionResponse)
- [X] T035 [US1] Create users REST endpoints in `backend/app/api/users.py` (GET /users, GET /users/{id}, POST /users/{id}/select)
- [X] T036 [US1] Implement session creation on user select (return session_id for WebSocket auth)
- [X] T036a [US1] Implement PATCH /users/{id}/language REST endpoint for language persistence
- [X] T037 [P] [US1] Create WelcomeScene in `frontend/src/game/scenes/WelcomeScene.ts` with language selector and character list
- [X] T038 [P] [US1] Create LanguageSelector component in `frontend/src/ui/LanguageSelector.ts`
- [X] T039 [US1] Create MainBarScene in `frontend/src/game/scenes/MainBarScene.ts` with tilemap loading
- [X] T040 [US1] Create Avatar sprite class in `frontend/src/game/sprites/Avatar.ts` with name label and F-Score color
- [X] T041 [US1] Implement WebSocket connection on scene enter in `frontend/src/game/scenes/MainBarScene.ts`
- [X] T042 [US1] Implement player:join event broadcast when user enters environment
- [X] T043 [US1] Display all connected avatars in MainBarScene with names and F-Score colors (red/yellow/green)
- [X] T044 [US1] Handle player:leave and player:disconnect events to remove avatars

**Checkpoint**: User Story 1 complete - can select character and enter bar

---

## Phase 4: User Story 2 - Avatar Movement and Navigation (Priority: P1) 🎯 MVP

**Goal**: Users can move their avatar using keyboard or mouse clicks with real-time sync

**Independent Test**: Enter bar → use WASD/arrows to move → click on map to pathfind → verify all users see movement

### Implementation for User Story 2

- [X] T045 [P] [US2] Implement keyboard movement handler (WASD/arrows) in `frontend/src/game/sprites/Avatar.ts`
- [X] T046 [P] [US2] Create pathfinding utility with EasyStar.js in `frontend/src/game/utils/pathfinding.ts`
- [X] T047 [US2] Implement click-to-move in MainBarScene with pathfinding around obstacles
- [X] T048 [P] [US2] Create collision detection utility in `frontend/src/game/utils/collision.ts`
- [X] T049 [US2] Implement move:keyboard WebSocket event in `backend/app/websocket/handlers.py`
- [X] T050 [US2] Implement move:click WebSocket event in `backend/app/websocket/handlers.py`
- [X] T051 [US2] Broadcast player:move events to room at 50ms throttle
- [X] T052 [US2] Update UserSession position in database on movement
- [X] T053 [US2] Handle player movement sync on frontend (animate remote avatars)
- [X] T054 [US2] Cancel click-to-move when keyboard pressed or new click

**Checkpoint**: User Story 2 complete - movement works with sync

---

## Phase 5: User Story 3 - Silas Interaction and Queue System (Priority: P2)

**Goal**: Users can call Silas, join queue, and have AI-powered conversations

**Independent Test**: Approach counter → press E → Silas turns → conversation opens (or queue if busy)

### Implementation for User Story 3

- [X] T055 [P] [US3] Create SilasQueue model in `backend/app/models/session.py` with id, user_id, position, joined_at, priority
- [X] T056 [P] [US3] Create Silas sprite class in `frontend/src/game/sprites/Silas.ts` with idle/busy/queue states
- [X] T057 [US3] Generate Alembic migration for SilasQueue table
- [X] T058 [P] [US3] Create QueueService in `backend/app/services/queue_service.py` with join, leave, get_position, call_next
- [X] T059 [P] [US3] Create SilasService in `backend/app/services/silas_service.py` with Ollama integration
- [X] T060 [US3] Create InteractionIndicator component in `frontend/src/game/ui/InteractionIndicator.ts` ("Press E to call Silas")
- [X] T061 [US3] Implement counter zone detection in MainBarScene
- [X] T062 [US3] Implement silas:call WebSocket event handler with queue logic
- [X] T063 [US3] Implement queue:joined, queue:position events
- [X] T064 [US3] Create QueueDisplay component in `frontend/src/game/ui/QueueDisplay.ts`
- [X] T065 [US3] Implement silas:conversation_start event and open conversation panel
- [X] T066 [US3] Create ConversationPanel component in `frontend/src/ui/ConversationPanel.ts`
- [X] T067 [US3] Implement silas:message handler with Ollama response generation
- [X] T068 [US3] Implement F-Score priority advancement (up to 3 positions for F≥70)
- [X] T069 [US3] Implement 30-second timeout for unresponsive users in queue
- [X] T070 [US3] Implement queue shout every 2 minutes when queue > 4
- [ ] T071 [US3] Implement Ollama fallback to pre-recorded responses if unavailable (DEFERRED to US9)
- [X] T072 [US3] Add system prompt template with F-Score personality modes (grumpy/neutral/friendly)

**Checkpoint**: User Story 3 complete - Silas interaction works

---

## Phase 6: User Story 4 - Ephemeral Speech Bubbles (Priority: P2)

**Goal**: Users can send quick messages as speech bubbles visible to all in environment

**Independent Test**: Type short message → send → bubble appears above avatar for 5-8 seconds

### Implementation for User Story 4

- [X] T073 [P] [US4] Create SpeechBubble component in `frontend/src/game/ui/SpeechBubble.ts`
- [X] T074 [US4] Implement bubble:send WebSocket event handler in `backend/app/websocket/handlers.py`
- [X] T075 [US4] Validate bubble message length (max 60 chars), return bubble:error if exceeded
- [X] T076 [US4] Broadcast bubble:show event to environment room
- [X] T077 [US4] Display speech bubble above avatar with fade-out (5-8 seconds)
- [X] T078 [US4] Create bubble input UI in MainBarScene
- [X] T079 [US4] Implement Silas reactive bubbles on machine use observation

**Checkpoint**: User Story 4 complete - speech bubbles work

---

## Phase 7: User Story 5 - Private Conversation Panel (Priority: P2)

**Goal**: Users can have private persistent conversations with other users or Silas

**Independent Test**: Click on user avatar → panel opens → send message → verify only participants see it

### Implementation for User Story 5

- [ ] T080 [P] [US5] Create Conversation model in `backend/app/models/message.py` with participant_1_id, participant_2_id
- [ ] T081 [P] [US5] Create Message model in `backend/app/models/message.py` with conversation_id, sender_id, body, is_edited, is_deleted
- [ ] T082 [US5] Generate Alembic migration for Conversation and Message tables
- [ ] T083 [P] [US5] Create ChatService in `backend/app/services/chat_service.py` with create_conversation, send_message, edit_message, delete_message
- [ ] T084 [P] [US5] Create message schemas in `backend/app/schemas/message.py`
- [ ] T085 [US5] Create conversations REST endpoints in `backend/app/api/messages.py` (GET /conversations, GET /conversations/{id}/messages)
- [ ] T086 [US5] Create message REST endpoints in `backend/app/api/messages.py` (PATCH /messages/{id}, DELETE /messages/{id})
- [ ] T087 [US5] Implement message:send WebSocket event handler
- [ ] T088 [US5] Implement message:new event broadcast to conversation participants
- [ ] T089 [US5] Implement message:edited and message:deleted events
- [ ] T090 [US5] Create Sidebar component in `frontend/src/ui/Sidebar.ts` with contacts list
- [ ] T091 [US5] Implement click-on-avatar to open conversation panel
- [ ] T092 [US5] Display message history with sender avatar, name, timestamp
- [ ] T093 [US5] Implement edit/delete UI for own messages with "(edited)" indicator

**Checkpoint**: User Story 5 complete - private chat works

---

## Phase 8: User Story 6 - Self-Service Machines (Priority: P3)

**Goal**: Users can use machines to get drinks without Silas

**Independent Test**: Approach coffee machine → press E → animation plays → inventory increments

### Implementation for User Story 6

- [ ] T094 [P] [US6] Create Inventory model in `backend/app/models/user.py` with user_id, item_type, quantity
- [ ] T095 [US6] Generate Alembic migration for Inventory table
- [ ] T096 [P] [US6] Create MachineService in `backend/app/services/machine_service.py` with use_machine, get_inventory
- [ ] T097 [P] [US6] Create Machine sprite class in `frontend/src/game/sprites/Machine.ts` with use animation
- [ ] T098 [US6] Implement machine zone detection with "Press E to use [Machine]" indicator
- [ ] T099 [US6] Implement machine:use WebSocket event handler
- [ ] T100 [US6] Broadcast machine:animation event to environment room
- [ ] T101 [US6] Update user inventory and return inventory:update event
- [ ] T102 [US6] Display item in user's hand temporarily after machine use
- [ ] T103 [US6] Trigger Silas reactive bubble on machine observation ("Coffee again?")

**Checkpoint**: User Story 6 complete - machines work

---

## Phase 9: User Story 7 - F-Score System (Priority: P3)

**Goal**: F-Score changes based on user interactions, affecting Silas behavior

**Independent Test**: Have conversation with Silas → verify F-Score increases → observe Silas personality change at thresholds

### Implementation for User Story 7

- [ ] T104 [P] [US7] Create FScoreLog model in `backend/app/models/user.py` with user_id, action_type, points_delta, action_date
- [ ] T105 [US7] Generate Alembic migration for FScoreLog table
- [ ] T106 [US7] Create FScoreService in `backend/app/services/fscore_service.py` with calculate_change, apply_change, check_daily_cap
- [ ] T107 [US7] Implement daily visit bonus (+1) on session start
- [ ] T108 [US7] Implement conversation bonus (+2 to +5) on Silas conversation end
- [ ] T109 [US7] Implement machine-while-queued bonus (+1)
- [ ] T110 [US7] Implement absence penalty (-2 after 7 days)
- [ ] T111 [US7] Implement hostile behavior penalty (-5) with keyword detection
- [ ] T112 [US7] Enforce daily caps on positive F-Score changes per action type
- [ ] T113 [US7] Broadcast fscore:update event on changes
- [ ] T114 [US7] Update avatar F-Score color indicator in real-time
- [ ] T115 [US7] Display trophy badge on avatar when F-Score ≥90
- [ ] T115a [US7] Implement Silas proactive conversation initiation for users with F-Score ≥70 in `backend/app/services/silas_service.py`

**Checkpoint**: User Story 7 complete - F-Score system works

---

## Phase 10: User Story 8 - VIP Room Access Unlock (Priority: P3)

**Goal**: Users unlock VIP Room access at F-Score 50 with celebration

**Independent Test**: Raise F-Score to 50 → verify popup appears → verify VIP Room door is passable

### Implementation for User Story 8

- [ ] T116 [US8] Implement VIP access check in FScoreService when F-Score crosses 50
- [ ] T117 [US8] Broadcast vip:unlocked event on threshold cross
- [ ] T118 [US8] Create celebration popup component in `frontend/src/ui/Notifications.ts`
- [ ] T119 [US8] Display "🎉 You unlocked: VIP Room Access!" popup
- [ ] T120 [US8] Update door passability based on user F-Score

**Checkpoint**: User Story 8 complete - VIP unlock works

---

## Phase 11: User Story 9 - Multiple Bar Environments (Priority: P3)

**Goal**: Users can navigate between Main Bar, VIP Room, and Outdoor Patio

**Independent Test**: Walk to exit → transition to new environment → verify correct machines available

### Implementation for User Story 9

- [ ] T121 [P] [US9] Create VIPRoomScene in `frontend/src/game/scenes/VIPRoomScene.ts`
- [ ] T122 [P] [US9] Create PatioScene in `frontend/src/game/scenes/PatioScene.ts`
- [ ] T123 [US9] Implement door/exit zone detection in all scenes
- [ ] T124 [US9] Implement environment:change WebSocket event handler
- [ ] T125 [US9] Implement VIP Room access check (F-Score ≥50 required)
- [ ] T126 [US9] Return environment:denied event if F-Score too low
- [ ] T127 [US9] Broadcast environment:entered event and switch Socket.IO room
- [ ] T128 [US9] Transition Phaser scene on environment change
- [ ] T129 [US9] Load correct machines per environment (Coffee/Beer in Main Bar, Coffee in Patio, Tea in VIP)

**Checkpoint**: User Story 9 complete - environment transitions work

---

## Phase 12: User Story 10 - Event Logging for Analytics (Priority: P2)

**Goal**: All user actions are logged for future analytics and reporting

**Independent Test**: Perform actions → query events API → verify all events captured with metadata

### Implementation for User Story 10

- [ ] T130 [P] [US10] Create EventLog model in `backend/app/models/event_log.py` with id, user_id, event_type, environment_id, metadata, timestamp, session_id
- [ ] T131 [US10] Generate Alembic migration for EventLog table with indexes
- [ ] T132 [US10] Create EventService in `backend/app/services/event_service.py` with log_event, query_events, get_stats
- [ ] T133 [US10] Create event schemas in `backend/app/schemas/event.py` (EventLog, EventLogPage, EventStats, UserEventSummary)
- [ ] T134 [US10] Create events REST endpoints in `backend/app/api/events.py` (GET /events, GET /events/stats, GET /events/users/{id}/summary)
- [ ] T135 [US10] Add event logging hook to session start/end
- [ ] T136 [US10] Add event logging hook to movement (throttled 1/sec)
- [ ] T137 [US10] Add event logging hook to environment change
- [ ] T138 [US10] Add event logging hook to bubble:send and message:send (log length only, not content)
- [ ] T139 [US10] Add event logging hook to machine:use
- [ ] T140 [US10] Add event logging hook to silas:call, silas:conversation_start, silas:conversation_end
- [ ] T141 [US10] Add event logging hook to queue:join, queue:leave
- [ ] T142 [US10] Add event logging hook to fscore:change
- [ ] T143 [US10] Add event logging hook to vip:unlocked
- [ ] T143a [US10] Add event logging hook to trophy:unlocked (F-Score ≥90)
- [ ] T143b [US10] Add event logging hook to language change

**Checkpoint**: User Story 10 complete - all events logged

---

## Phase 13: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T144 [P] Add loading states and spinners across all UI components
- [ ] T145 [P] Add toast notifications for errors in `frontend/src/ui/Notifications.ts`
- [ ] T146 Implement session timeout (30 minutes inactivity) in backend
- [ ] T147 [P] Add WebSocket reconnection logic with exponential backoff
- [ ] T148 Create `README.md` with project overview and setup instructions
- [ ] T149 Validate quickstart.md steps work end-to-end
- [ ] T150 Performance validation: measure latencies against targets (<50ms input, <200ms sync, <100ms bubble)

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1 (Setup) ─────────────────────────────────┐
                                                 │
Phase 2 (Foundational) ◄─────────────────────────┘
         │
         │ BLOCKS ALL USER STORIES
         ▼
┌────────┴────────────────────────────────────────────────────────┐
│                                                                  │
│  ┌─────────────┐   ┌─────────────┐                              │
│  │ US1 (P1)    │   │ US2 (P1)    │  ◄── MVP: Complete both      │
│  │ Selection   │   │ Movement    │                               │
│  └──────┬──────┘   └──────┬──────┘                              │
│         │                  │                                     │
│         └────────┬─────────┘                                     │
│                  ▼                                               │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ US3-US5 (P2): Silas, Bubbles, Chat ─ can run parallel   │    │
│  │ US10 (P2): Event Logging ─ can run parallel             │    │
│  └─────────────────────────────────────────────────────────┘    │
│                  │                                               │
│                  ▼                                               │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ US6-US9 (P3): Machines, F-Score, VIP, Environments      │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
                  │
                  ▼
        Phase 13 (Polish)
```

### User Story Dependencies

| Story | Depends On | Can Parallel With |
|-------|------------|-------------------|
| US1 | Foundational | US2 |
| US2 | Foundational | US1 |
| US3 | US1, US2 (avatar in bar) | US4, US5, US10 |
| US4 | US1, US2 (avatar in bar) | US3, US5, US10 |
| US5 | US1, US2 (avatar in bar) | US3, US4, US10 |
| US6 | US1, US2 | US7, US8, US9 |
| US7 | US3 (Silas conversations) | US8, US9 |
| US8 | US7 (F-Score) | US9 |
| US9 | US1, US2 | US6, US7, US8 |
| US10 | Foundational | All (add hooks after each feature) |

### Parallel Opportunities per Phase

```bash
# Phase 2 - All models can be created in parallel:
T012, T013, T014, T015  # User, Environment, Machine, UserSession models
T029, T030, T031, T032  # i18n translation files

# Phase 3 (US1) - Parallel tasks:
T033, T034  # UserService and schemas
T037, T038  # WelcomeScene and LanguageSelector

# Phase 4 (US2) - Parallel tasks:
T045, T046, T048  # Keyboard, pathfinding, collision utilities

# Phase 12 (US10) - Event hooks can be added incrementally:
T135-T143  # Each hook is independent after EventService exists
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL)
3. Complete Phase 3: US1 - User Selection
4. Complete Phase 4: US2 - Avatar Movement
5. **STOP and VALIDATE**: Users can select character, enter bar, move around, see each other
6. Deploy/demo MVP

### Incremental Delivery

| Increment | Stories | Value Delivered |
|-----------|---------|-----------------|
| MVP | US1 + US2 | Character selection, bar entry, movement |
| Alpha | +US3, US4, US5 | Silas interaction, chat system |
| Beta | +US6, US7, US8, US9 | Machines, F-Score, VIP, all environments |
| Release | +US10, Polish | Analytics, stability, performance |

---

## Summary

| Category | Count |
|----------|-------|
| **Total Tasks** | 155 |
| **Phase 1 (Setup)** | 9 |
| **Phase 2 (Foundational)** | 24 |
| **US1 (P1)** | 13 |
| **US2 (P1)** | 10 |
| **US3 (P2)** | 18 |
| **US4 (P2)** | 7 |
| **US5 (P2)** | 14 |
| **US6 (P3)** | 10 |
| **US7 (P3)** | 13 |
| **US8 (P3)** | 5 |
| **US9 (P3)** | 9 |
| **US10 (P2)** | 16 |
| **Polish** | 7 |
| **Parallelizable [P]** | 53 |

### Suggested MVP Scope

**User Stories 1 + 2** (22 tasks after foundational):
- Character selection with i18n
- Bar entry and avatar rendering
- Keyboard and click-to-move navigation
- Real-time position sync
- Player join/leave events
