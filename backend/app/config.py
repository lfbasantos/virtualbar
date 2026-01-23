"""Application configuration using pydantic-settings."""
from functools import lru_cache
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Database
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/aipub"

    # Redis (WebSocket pub/sub)
    redis_url: Optional[str] = None

    # Ollama LLM
    ollama_host: str = "http://localhost:11434"
    ollama_model: str = "llama2"

    # Application
    debug: bool = False
    cors_origins: str = "http://localhost:3000,https://*.app.github.dev"

    # Session
    session_timeout_minutes: int = 30

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse CORS origins as a list, supporting wildcards for Codespaces."""
        origins = [origin.strip() for origin in self.cors_origins.split(",")]
        return origins


@lru_cache
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()


settings = get_settings()
