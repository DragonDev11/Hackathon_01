from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models import Teacher


def get_current_subject(
    authorization: str | None = Header(default=None), db: Session = Depends(get_db)
) -> str:
    token = (
        authorization.removeprefix("Bearer ").strip()
        if authorization and authorization.startswith("Bearer ")
        else ""
    )
    subject = decode_access_token(token)
    if not subject or not db.query(Teacher).filter_by(email=subject).first():
        raise HTTPException(
            status_code=401, detail="Session expired. Please sign in again."
        )
    return subject
