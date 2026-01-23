"""API router aggregation."""
from fastapi import APIRouter

from app.api.users import router as users_router

router = APIRouter()

# Include all API routers
router.include_router(users_router, prefix="/users", tags=["users"])


@router.get("/")
async def api_root() -> dict[str, str]:
    """API root endpoint."""
    return {"message": "Welcome to AI Pub Beta API", "version": "v1"}
