# AI Pub Beta

A virtual 2D bar portal where users interact with Silas, an autonomous AI bartender powered by local Ollama LLM.

## Features

- 🎮 **2D Bar Environment**: Navigate a virtual bar using keyboard (WASD/arrows) or click-to-move
- 🤖 **AI Bartender Silas**: Converse with an AI-powered bartender with dynamic personality
- 💬 **Real-time Chat**: Speech bubbles and private conversations with other users
- ☕ **Self-Service Machines**: Get coffee, beer, or tea from machines throughout the bar
- ⭐ **F-Score System**: Build friendship with Silas through positive interactions
- 🚪 **Multiple Environments**: Main Bar, VIP Room (F-Score ≥50), and Outdoor Patio
- 🌍 **Internationalization**: Full support for English and Portuguese (pt-BR)

## Tech Stack

- **Backend**: Python 3.11+ / FastAPI / SQLAlchemy / python-socketio
- **Frontend**: TypeScript / Phaser 3 / Socket.IO client / i18next
- **Database**: PostgreSQL 15+
- **Cache/PubSub**: Redis 7+ (for WebSocket scaling)
- **AI**: Ollama local LLM

## Quick Start

### Prerequisites

- Docker and Docker Compose (v2.0+)
- Ollama installed locally

### 1. Clone and Setup

```bash
git clone https://github.com/lfbasantos/virtualbar.git
cd virtualbar
```

### 2. Start Services

```bash
# Start all services (PostgreSQL, Redis, Backend, Frontend)
docker-compose up -d

# Check services are running
docker-compose ps
```

### 3. Start Ollama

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

## Development

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Project Structure

```
backend/
├── app/
│   ├── api/           # REST endpoints
│   ├── db/            # Database connection
│   ├── i18n/          # Translations
│   ├── middleware/    # Error handling
│   ├── models/        # SQLAlchemy models
│   ├── schemas/       # Pydantic schemas
│   ├── services/      # Business logic
│   └── websocket/     # Socket.IO handlers
├── alembic/           # Migrations
└── tests/

frontend/
├── src/
│   ├── game/          # Phaser game
│   │   ├── scenes/    # Game scenes
│   │   ├── sprites/   # Game sprites
│   │   ├── ui/        # Game UI components
│   │   └── utils/     # Utilities
│   ├── i18n/          # Translations
│   ├── services/      # API & Socket services
│   ├── stores/        # State management
│   └── ui/            # HTML/CSS UI panels
└── tests/
```

## Beta Users

| Name  | F-Score | Description |
|-------|---------|-------------|
| João  | 45      | Regular customer, close to VIP |
| Maria | 35      | Occasional visitor |
| Pedro | 10      | Newcomer |
| Ana   | 60      | VIP access unlocked |

## License

MIT
