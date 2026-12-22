from fastapi import APIRouter

router = APIRouter(prefix="/resources", tags=["resources"])


@router.get("")
def list_resources() -> list[dict[str, str]]:
    return []
