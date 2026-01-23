"""FastAPI application entry point."""
from contextlib import asynccontextmanager
from typing import AsyncIterator

import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import router as api_router
from app.config import settings
from app.middleware.errors import add_exception_handlers
from app.websocket.connection_manager import sio


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Application lifespan events."""
    # Startup
    print("🚀 Starting AI Pub Beta...")
    yield
    # Shutdown
    print("👋 Shutting down AI Pub Beta...")


# Create FastAPI app
app = FastAPI(
    title="AI Pub Beta",
    description="Virtual 2D bar portal with AI bartender Silas",
    version="0.1.0",
    lifespan=lifespan,
    docs_url="/docs" if settings.debug else None,
    redoc_url="/redoc" if settings.debug else None,
)

# Add CORS middleware
# In development/Codespaces, allow all origins
cors_origins = ["*"] if settings.debug else settings.cors_origins_list
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add exception handlers
add_exception_handlers(app)

# Include API routes
app.include_router(api_router, prefix="/api/v1")

# Mount Socket.IO
socket_app = socketio.ASGIApp(sio, app)


# Health check endpoint
@app.get("/health")
async def health_check() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "healthy", "service": "aipub-backend"}


# For uvicorn
application = socket_app
