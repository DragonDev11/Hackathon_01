from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db


def get_current_subject(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> str:
    _ = db
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid bearer token",
        )
    return authorization.removeprefix("Bearer ").strip()
