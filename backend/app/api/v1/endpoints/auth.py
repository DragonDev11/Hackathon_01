import re

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_subject
from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import get_db
from app.models import Teacher
from app.schemas import Credentials, Registration

router = APIRouter(prefix="/auth", tags=["auth"])


def valid_password(s):
    return (
        len(s) >= 8
        and bool(re.search(r"[A-Z]", s))
        and bool(re.search(r"[a-z]", s))
        and bool(re.search(r"\d", s))
        and bool(re.search(r"[^A-Za-z0-9]", s))
    )


def issue(user):
    return {
        "access_token": create_access_token(user.email),
        "token_type": "bearer",
        "teacher": {"name": user.name, "email": user.email},
    }


@router.post("/register")
def register(payload: Registration, db: Session = Depends(get_db)):
    if not valid_password(payload.password):
        raise HTTPException(
            422, "Password needs uppercase, lowercase, digit, and special character."
        )
    if db.query(Teacher).count():
        raise HTTPException(
            409, "This local workspace is already initialized. Sign in instead."
        )
    user = Teacher(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            409,
            "This workspace was initialized while registration was in progress. Sign in instead.",
        )
    db.refresh(user)
    return issue(user)


@router.post("/login")
def login(payload: Credentials, db: Session = Depends(get_db)):
    user = db.query(Teacher).filter_by(email=payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(401, "Email or password is incorrect.")
    return issue(user)


@router.get("/me")
def me(email: str = Depends(get_current_subject), db: Session = Depends(get_db)):
    user = db.query(Teacher).filter_by(email=email).first()
    if not user:
        raise HTTPException(404, "Teacher not found")
    return {"name": user.name, "email": user.email}
