# Quickstart Guide: AI Pub Beta

**Date**: 2026-01-22  
**Branch**: `001-ai-pub-beta`

## Prerequisites

- **Docker** and **Docker Compose** (v2.0+)
- **Node.js** 18+ (for frontend development)
- **Python** 3.11+ (for backend development)
- **Ollama** installed locally with a model (llama2 recommended)

## Quick Start (Docker)

### 1. Clone and Setup

```bash
git clone https://github.com/lfbasantos/virtualbar.git
cd virtualbar
git checkout 001-ai-pub-beta
```

### 2. Start Services

```bash
# Start all services (PostgreSQL, Redis, Backend, Frontend)
docker-compose up -d

# Verify services are running
docker-compose ps
```

### 3. Start Ollama (separate terminal)

```bash
# Pull recommended model
ollama pull llama2

# Start Ollama server (if not running as service)
ollama serve
```

### 4. Initialize Database

```bash
# Run migrations
docker-compose exec backend alembic upgrade head

# Seed initial data (4 users, 3 environments)
docker-compose exec backend python -m app.db.seed
```

### 5. Access Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000/api/v1
- **API Docs**: http://localhost:8000/docs
- **WebSocket**: ws://localhost:8000/socket.io/

---

## Development Setup

### Backend (Python/FastAPI)

```bash
cd backend

# Create virtual environment
python -m venv .venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows

# Install dependencies
pip install -r requirements.txt
pip install -r requirements-dev.txt

# Set environment variables
cp .env.example .env
# Edit .env with your PostgreSQL and Ollama settings

# Run migrations
alembic upgrade head

# Start development server
uvicorn app.main:app --reload --port 8000
```

### Frontend (TypeScript/Phaser)

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

---

## Environment Variables

### Backend (.env)

```env
# Database
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/aipub

# Redis (WebSocket pub/sub for scaling)
REDIS_URL=redis://localhost:6379

# Ollama
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama2

# Application
DEBUG=true
CORS_ORIGINS=http://localhost:3000

# Session
SESSION_TIMEOUT_MINUTES=30
```

### Frontend (.env)

```env
VITE_API_URL=http://localhost:8000/api/v1
VITE_WEBSOCKET_URL=http://localhost:8000
```

---

## Testing

### Backend Tests

```bash
cd backend

# Run all tests
pytest

# Run with coverage
pytest --cov=app --cov-report=html

# Run specific test types
pytest tests/unit/
pytest tests/integration/
pytest tests/contract/
```

### Frontend Tests

```bash
cd frontend

# Run unit tests
npm run test

# Run E2E tests
npm run test:e2e

# Run with coverage
npm run test:coverage
```

---

## Common Commands

### Database

```bash
# Create new migration
alembic revision --autogenerate -m "description"

# Apply migrations
alembic upgrade head

# Rollback one migration
alembic downgrade -1

# Reset database
docker-compose exec db psql -U postgres -c "DROP DATABASE aipub;"
docker-compose exec db psql -U postgres -c "CREATE DATABASE aipub;"
docker-compose exec backend alembic upgrade head
```

### Docker

```bash
# Rebuild containers
docker-compose build

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Stop all services
docker-compose down

# Stop and remove volumes (full reset)
docker-compose down -v
```

### Ollama

```bash
# List available models
ollama list

# Pull a different model
ollama pull mistral

# Test model
ollama run llama2 "Hello, I am Silas the bartender. How can I help you?"
```

---

## Project Structure

```
virtualbar/
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI entry
│   │   ├── models/           # SQLAlchemy models
│   │   ├── services/         # Business logic
│   │   ├── api/              # REST endpoints
│   │   ├── websocket/        # Socket.IO handlers
│   │   └── i18n/             # Translations
│   ├── tests/
│   ├── alembic/              # Migrations
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── game/             # Phaser game
│   │   ├── ui/               # HTML/CSS panels
│   │   ├── services/         # API/Socket clients
│   │   └── i18n/             # Translations
│   ├── tests/
│   └── package.json
├── specs/                    # Documentation
├── docker-compose.yml
└── README.md
```

---

## Troubleshooting

### "Connection refused" to PostgreSQL

```bash
# Ensure PostgreSQL container is running
docker-compose ps db

# Check logs
docker-compose logs db
```

### "Ollama connection failed"

```bash
# Ensure Ollama is running
curl http://localhost:11434/api/tags

# If not running, start it
ollama serve
```

### "WebSocket connection failed"

- Check CORS settings in backend .env
- Ensure frontend VITE_WEBSOCKET_URL matches backend URL
- Check browser console for specific errors

### "Module not found" (Python)

```bash
# Ensure virtual environment is activated
source .venv/bin/activate

# Reinstall dependencies
pip install -r requirements.txt
```

---

## Next Steps

1. Run `/speckit.tasks` to generate implementation tasks
2. Start with Phase 1 (Setup) tasks
3. Implement features by User Story priority (P1 → P2 → P3)
