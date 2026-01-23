# Implementation Plan: AI Pub Beta

**Branch**: `001-ai-pub-beta` | **Date**: 2026-01-22 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-ai-pub-beta/spec.md`

## Summary

AI Pub Beta is a virtual 2D bar portal where users interact with Silas, an autonomous AI bartender powered by local Ollama LLM. Users select from 4 predefined characters, navigate a 2D top-down environment using Phaser.js, communicate via speech bubbles and private conversations, use self-service machines, and build friendship (F-Score) with Silas. The system uses Python/FastAPI backend with WebSockets for real-time sync and PostgreSQL for persistence.

## Technical Context

**Language/Version**: Python 3.11+ (backend), TypeScript/JavaScript (frontend)  
**Primary Dependencies**: 
- Backend: FastAPI, asyncpg, SQLAlchemy, python-socketio, ollama-python, redis
- Frontend: Phaser 3, Socket.IO client, i18next  
**Storage**: PostgreSQL 15+ (users, messages, F-Score, session state), Redis 7+ (WebSocket pub/sub)  
**Testing**: pytest (backend), Jest + Playwright (frontend)  
**Target Platform**: Modern browsers (Chrome, Firefox, Safari, Edge - latest 2 versions)
**Project Type**: Web application (frontend + backend)  
**Performance Goals** *(CONSTITUTION REQUIRED)*:
- Avatar input response: <50ms
- Position sync latency: <200ms p95
- Speech bubble broadcast: <100ms
- Message delivery: <500ms
- App launch to Main Bar: <3 seconds
- Max concurrent users: 5
**Constraints**: Single server instance, no horizontal scaling, session timeout 30 minutes  
**Scale/Scope**: 4 predefined users, 1 NPC (Silas), 3 environments, beta testing only
**Future-Proofing**: Redis adapter for Socket.IO enables horizontal scaling via Kubernetes when needed

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. Code Quality and Maintainability ✅

| Rule | Compliance | Evidence |
|------|------------|----------|
| Readable code first | ✅ PASS | Simple stack (FastAPI, Phaser.js), no over-engineering |
| Consistent formatting | ✅ PASS | Will use ruff (Python), ESLint/Prettier (TS) |
| Avoid unnecessary deps | ✅ PASS | Minimal deps: FastAPI, Phaser, Socket.IO, Ollama client |
| Code review verifies simplicity | ✅ PASS | PR template will include simplicity checklist |

### II. User Experience Consistency ✅

| Rule | Compliance | Evidence |
|------|------------|----------|
| Consistent design patterns | ✅ PASS | Phaser for game, HTML/CSS for UI - clear separation |
| Clear error messages | ✅ PASS | Bilingual error messages defined in spec |
| Consistent terminology | ✅ PASS | Glossary defined (Call, Bubble, Conversation, F-Score) |
| API contracts documented | ✅ PASS | Will generate OpenAPI spec from FastAPI |
| End-to-end UX tests | ✅ PASS | Playwright tests for user flows |

### III. Performance Requirements ✅

| Rule | Compliance | Evidence |
|------|------------|----------|
| Performance targets defined | ✅ PASS | <50ms input, <200ms sync, <100ms broadcast |
| Measure before merge | ✅ PASS | Will add latency metrics in WebSocket handlers |
| No premature optimization | ✅ PASS | Simple direct implementation first |
| Monitor in production | ✅ PASS | Logging middleware for latency tracking |

### Simplicity Over Complexity ✅

| Decision | Simpler Alternative | Justification |
|----------|---------------------|---------------|
| Phaser.js | HTML Canvas | Phaser provides sprite/tilemap management needed for 2D game |
| PostgreSQL | SQLite | User requested PostgreSQL for future scalability |
| Ollama | Scripted responses | User requirement for dynamic AI conversations |

**GATE RESULT**: ✅ PASSED - No violations requiring justification

## Project Structure

### Documentation (this feature)

```text
specs/001-ai-pub-beta/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (OpenAPI, WebSocket events)
├── checklists/          # Review checklists
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI app entry point
│   ├── config.py            # Environment configuration
│   ├── models/              # SQLAlchemy models
│   │   ├── __init__.py
│   │   ├── user.py          # User, F-Score
│   │   ├── message.py       # Message, Conversation
│   │   ├── session.py       # Game session state
│   │   ├── environment.py   # Environment, Machine
│   │   └── event_log.py     # EventLog (audit trail)
│   ├── services/            # Business logic
│   │   ├── __init__.py
│   │   ├── user_service.py
│   │   ├── chat_service.py
│   │   ├── silas_service.py # Ollama integration
│   │   ├── fscore_service.py
│   │   ├── queue_service.py
│   │   ├── machine_service.py
│   │   └── event_service.py # Event logging & analytics
│   ├── api/                 # REST endpoints
│   │   ├── __init__.py
│   │   ├── users.py
│   │   ├── messages.py
│   │   ├── environments.py
│   │   └── events.py        # Event logs & analytics API
│   ├── websocket/           # Real-time handlers
│   │   ├── __init__.py
│   │   ├── connection_manager.py
│   │   ├── events.py        # Event definitions
│   │   └── handlers.py      # Movement, chat, queue
│   ├── i18n/                # Translation files
│   │   ├── en.json
│   │   └── pt-BR.json
│   └── db/
│       ├── __init__.py
│       ├── database.py      # Async PostgreSQL connection
│       └── migrations/      # Alembic migrations
├── tests/
│   ├── conftest.py
│   ├── unit/
│   ├── integration/
│   └── contract/
├── requirements.txt
├── pyproject.toml
└── Dockerfile

frontend/
├── src/
│   ├── index.html
│   ├── main.ts              # Entry point
│   ├── config.ts            # Environment config
│   ├── game/                # Phaser game
│   │   ├── Game.ts          # Main Phaser game
│   │   ├── scenes/
│   │   │   ├── BootScene.ts
│   │   │   ├── WelcomeScene.ts    # Character selection
│   │   │   ├── MainBarScene.ts
│   │   │   ├── VIPRoomScene.ts
│   │   │   └── PatioScene.ts
│   │   ├── sprites/
│   │   │   ├── Avatar.ts
│   │   │   ├── Silas.ts
│   │   │   └── Machine.ts
│   │   ├── ui/
│   │   │   ├── SpeechBubble.ts
│   │   │   ├── InteractionIndicator.ts
│   │   │   └── QueueDisplay.ts
│   │   └── utils/
│   │       ├── pathfinding.ts
│   │       └── collision.ts
│   ├── ui/                  # HTML/CSS UI panels
│   │   ├── ConversationPanel.ts
│   │   ├── Sidebar.ts
│   │   ├── LanguageSelector.ts
│   │   └── Notifications.ts
│   ├── services/
│   │   ├── SocketService.ts
│   │   ├── ApiService.ts
│   │   └── I18nService.ts
│   ├── stores/              # State management
│   │   ├── UserStore.ts
│   │   ├── ChatStore.ts
│   │   └── GameStore.ts
│   ├── i18n/
│   │   ├── en.json
│   │   └── pt-BR.json
│   └── assets/
│       ├── sprites/
│       ├── tilemaps/
│       └── audio/
├── tests/
│   ├── unit/
│   └── e2e/
├── package.json
├── tsconfig.json
├── vite.config.ts
└── Dockerfile

docker-compose.yml           # PostgreSQL, Ollama, backend, frontend
```

**Structure Decision**: Web application with separate frontend (Phaser.js + TypeScript) and backend (Python + FastAPI). Clear separation allows independent testing and deployment. Phaser handles game rendering while HTML/CSS panels handle conversation UI.

## Complexity Tracking

> No violations requiring justification - all decisions align with Constitution principles.
