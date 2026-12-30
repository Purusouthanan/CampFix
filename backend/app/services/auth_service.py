from sqlalchemy.orm import Session

from app.core.exceptions import ConflictException, ForbiddenException, UnauthorizedException
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.repositories import user_repo
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.schemas.user import UserResponse


def register_student_faculty(db: Session, data: RegisterRequest) -> User:
    existing = user_repo.get_by_email(db, data.email)
    if existing:
        raise ConflictException("An account with this email already exists.")

    try:
        user = user_repo.create_user(
            db,
            full_name=data.full_name,
            email=data.email,
            password_hash=hash_password(data.password),
            role="student_faculty",  # Always enforced server-side
            department=data.department,
        )
        db.commit()
        db.refresh(user)
        return user
    except Exception:
        db.rollback()
        raise


def login_user(db: Session, data: LoginRequest) -> TokenResponse:
    user = user_repo.get_by_email(db, data.email)
    if not user or not verify_password(data.password, user.password_hash):
        raise UnauthorizedException("Invalid email or password.")
    if not user.is_active:
        raise ForbiddenException("Your account has been deactivated. Contact an administrator.")

    token = create_access_token(user_id=user.id, role=user.role)
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )
