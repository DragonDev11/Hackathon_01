from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check() -> dict[str, str]:
    """Liveness check; database-dependent operations are covered by API requests."""
    return {"status": "ok"}
