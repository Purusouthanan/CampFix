from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routes import assignments, auth, complaints, dashboard, reference, users

app = FastAPI(
    title="CampusFix API",
    description="Campus Maintenance Management System REST API (Version 1).",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Health"])
def health_check() -> dict[str, str]:
    """Public health check endpoint used by Docker Compose."""
    return {"status": "ok"}


api_v1 = APIRouter(prefix="/api/v1")
api_v1.include_router(auth.router)
api_v1.include_router(users.router)
api_v1.include_router(reference.router)
api_v1.include_router(complaints.router)
api_v1.include_router(assignments.router)
api_v1.include_router(dashboard.router)

app.include_router(api_v1)
