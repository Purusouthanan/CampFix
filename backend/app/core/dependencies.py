from collections.abc import Callable

import jwt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenException, UnauthorizedException
from app.core.security import decode_access_token
from app.database import get_db
from app.models.user import User
from app.repositories import user_repo

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise UnauthorizedException("Authentication credentials were not provided.")

    try:
        payload = decode_access_token(credentials.credentials)
        sub = payload.get("sub")
        if sub is None:
            raise UnauthorizedException("Invalid token payload.")
        user_id = int(sub)
    except (jwt.PyJWTError, ValueError, TypeError):
        raise UnauthorizedException("Invalid or expired access token.")

    user = user_repo.get_by_id(db, user_id)
    if user is None:
        raise UnauthorizedException("User account no longer exists.")
    if not user.is_active:
        raise ForbiddenException("User account has been deactivated.")

    return user


def require_roles(*allowed_roles: str) -> Callable[..., User]:
    def _role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise ForbiddenException("Insufficient permissions for this action.")
        return current_user

    return _role_checker
