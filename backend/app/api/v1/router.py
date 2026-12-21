"""Top-level API v1 router."""

from fastapi import APIRouter

from app.api.v1 import (
    analytics,
    auth,
    care_gaps,
    dashboard,
    escalations,
    health,
    integrations,
    patients,
    settings,
    workflows,
)

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(dashboard.router)
api_router.include_router(patients.router)
api_router.include_router(care_gaps.router)
api_router.include_router(workflows.router)
api_router.include_router(escalations.router)
api_router.include_router(analytics.router)
api_router.include_router(settings.router)
api_router.include_router(integrations.router)
