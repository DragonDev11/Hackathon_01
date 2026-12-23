from datetime import UTC, datetime, timedelta

from jose import JWTError, jwt

from app.core.config import settings

ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    # stdlib scrypt gives a memory-hard salted hash without an optional native dependency.
    import base64
    import hashlib
    import secrets

    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1)
    return "scrypt$" + base64.urlsafe_b64encode(salt + digest).decode("ascii")


def verify_password(password: str, stored_hash: str) -> bool:
    import base64
    import hashlib
    import hmac

    try:
        scheme, encoded = stored_hash.split("$", 1)
        if scheme != "scrypt":
            return False
        raw = base64.urlsafe_b64decode(encoded.encode("ascii"))
        salt, expected = raw[:16], raw[16:]
        actual = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1)
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def create_access_token(subject: str, expires_minutes: int | None = None) -> str:
    exp = datetime.now(UTC) + timedelta(
        minutes=expires_minutes or settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    return jwt.encode(
        {"sub": subject, "exp": exp}, settings.SECRET_KEY, algorithm=ALGORITHM
    )


def decode_access_token(token: str) -> str | None:
    try:
        subject = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM]).get(
            "sub"
        )
        return subject if isinstance(subject, str) and subject else None
    except JWTError:
        return None
