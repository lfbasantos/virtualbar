# Research: AI Pub Beta

**Date**: 2026-01-22  
**Branch**: `001-ai-pub-beta`  
**Purpose**: Resolve technical unknowns and document best practices for implementation

## Research Tasks Completed

### 1. Phaser.js 2D Game Development

**Decision**: Use Phaser 3 with TypeScript for 2D game rendering

**Rationale**:
- Mature framework with excellent documentation
- Built-in support for tilemaps (bar environments)
- Sprite management for avatars and machines
- Input handling (keyboard + mouse)
- Scene management for multiple environments

**Alternatives Considered**:
- **PixiJS**: Lower-level, would require more custom code for game logic
- **HTML5 Canvas**: Too basic, would need to build sprite/animation system from scratch
- **Kaboom.js**: Simpler but less mature ecosystem

**Best Practices**:
- Use Phaser scenes for each environment (MainBar, VIPRoom, Patio)
- Implement pathfinding using EasyStar.js plugin (A* algorithm)
- Use Tiled map editor for creating tilemaps
- Separate game logic from rendering (service layer)

---

### 2. FastAPI WebSocket Implementation

**Decision**: Use python-socketio with FastAPI for WebSocket support

**Rationale**:
- Socket.IO provides rooms/namespaces (useful for environments)
- Automatic reconnection handling
- Fallback to HTTP polling if WebSocket fails
- Compatible with Socket.IO client on frontend

**Alternatives Considered**:
- **Native WebSocket (Starlette)**: Lower-level, no room management
- **FastAPI WebSocket**: Basic, would need custom room logic

**Best Practices**:
- Use rooms for each environment (users only receive events for their current room)
- Implement heartbeat/ping to detect disconnections
- Use async handlers to avoid blocking
- Throttle position updates (send every 50ms max)

**Event Types**:
```
Server → Client:
- player:join, player:leave, player:move
- bubble:show, message:new
- queue:update, silas:state
- fscore:update, machine:use

Client → Server:
- move:start, move:stop, move:click
- bubble:send, message:send
- silas:call, machine:use
```

---

### 3. Ollama LLM Integration

**Decision**: Use ollama-python library with async support

**Rationale**:
- Official Python client with async/await support
- Local inference (no API costs, data stays local)
- Configurable models (can use smaller models for faster responses)

**Alternatives Considered**:
- **HTTP calls to Ollama API**: Would work but library is cleaner
- **LangChain**: Overkill for simple chat, adds unnecessary complexity

**Best Practices**:
- Use streaming responses for better UX (show typing indicator)
- Include system prompt with Silas personality based on F-Score
- Set max tokens to limit response length
- Implement timeout (10s) with fallback to pre-recorded responses
- Cache common responses to reduce latency

**System Prompt Template**:
```
You are Silas, the bartender at AI Pub. 
Personality: {grumpy|neutral|friendly} based on customer's friendship score.
Customer: {name} with F-Score {score}/100.
Previous interactions: {context}
Respond in character. Keep responses under 150 words.
Language: {en|pt-BR}
```

---

### 4. PostgreSQL Schema Design

**Decision**: Use SQLAlchemy with asyncpg for async PostgreSQL access

**Rationale**:
- asyncpg is the fastest async PostgreSQL driver
- SQLAlchemy 2.0 has excellent async support
- Alembic for migrations

**Alternatives Considered**:
- **Tortoise ORM**: Less mature, smaller ecosystem
- **Raw SQL**: Would lose type safety and migration management

**Best Practices**:
- Use UUIDs for primary keys (no sequential IDs exposed)
- Index frequently queried fields (user_id, environment, timestamp)
- Use connection pooling (asyncpg pool)
- Implement soft deletes for messages (is_deleted flag)

---

### 5. Internationalization (i18n)

**Decision**: Use i18next on frontend, JSON files on backend

**Rationale**:
- i18next is the de-facto standard for JS/TS i18n
- JSON translation files are easy to maintain
- Supports interpolation for dynamic values

**Alternatives Considered**:
- **react-intl**: React-specific, we're using Phaser
- **Custom solution**: Would reinvent the wheel

**Best Practices**:
- Store translations in separate JSON files
- Use namespaces (ui, errors, silas)
- Detect browser language, fallback to English
- Persist preference in localStorage + backend

---

### 6. Pathfinding for Click-to-Move

**Decision**: Use EasyStar.js A* pathfinding library with Phaser

**Rationale**:
- Lightweight A* implementation
- Works with Phaser tilemaps
- Handles obstacles automatically

**Alternatives Considered**:
- **NavMesh**: Overkill for grid-based movement
- **Custom BFS/DFS**: Would need to handle edge cases

**Best Practices**:
- Generate walkability grid from tilemap collision layer
- Update path on click, cancel on keyboard input
- Smooth path with interpolation for natural movement
- Show click indicator at destination

---

### 7. Redis for WebSocket Scaling (Future-Proofing)

**Decision**: Use Redis as Socket.IO message adapter

**Rationale**:
- Enables horizontal scaling (multiple backend pods in Kubernetes)
- Socket.IO has native AsyncRedisManager support
- Minimal overhead for single-instance deployment
- No code changes needed when scaling out

**Alternatives Considered**:
- **No Redis**: Would work for beta but block future scaling
- **RabbitMQ**: More complex, overkill for pub/sub only
- **Kafka**: Enterprise-grade, unnecessary complexity

**Best Practices**:
- Use Redis only for WebSocket pub/sub (not caching initially)
- Configure connection pooling for async operations
- Add health check for Redis connectivity
- Graceful fallback if Redis unavailable (single-pod mode)

**Implementation**:
```python
import socketio
from app.core.config import settings

# With Redis adapter (K8s-ready)
if settings.REDIS_URL:
    mgr = socketio.AsyncRedisManager(settings.REDIS_URL)
    sio = socketio.AsyncServer(async_mode='asgi', client_manager=mgr)
else:
    # Fallback for local dev without Redis
    sio = socketio.AsyncServer(async_mode='asgi')
```

---

## Unresolved Questions

None - all technical decisions have been made during clarification.

## Dependencies Summary

### Backend (Python)
```
fastapi>=0.109.0
uvicorn[standard]>=0.27.0
python-socketio>=5.10.0
redis>=5.0.0
sqlalchemy[asyncio]>=2.0.25
asyncpg>=0.29.0
alembic>=1.13.0
ollama>=0.1.0
pydantic>=2.5.0
python-jose[cryptography]  # JWT for session tokens
```

### Frontend (TypeScript)
```
phaser@^3.70.0
socket.io-client@^4.7.0
i18next@^23.0.0
easystarjs@^0.4.4
```

### Infrastructure
```
PostgreSQL 15+
Redis 7+ (WebSocket pub/sub)
Ollama (with llama2 or similar model)
Docker + docker-compose
```
