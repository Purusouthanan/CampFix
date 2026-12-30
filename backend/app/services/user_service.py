from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestException, ConflictException, NotFoundException
from app.core.security import hash_password
from app.models.user import User
from app.repositories import user_repo
from app.schemas.user import StaffCreateRequest


def list_users(db: Session, role: str | None = None) -> list[User]:
    return user_repo.list_users(db, role=role)


def list_staff(db: Session, is_active: bool | None = None) -> list[User]:
    return user_repo.list_staff(db, is_active=is_active)


def create_staff_account(db: Session, data: StaffCreateRequest) -> User:
    existing = user_repo.get_by_email(db, data.email)
    if existing:
        raise ConflictException("An account with this email already exists.")

    try:
        staff = user_repo.create_user(
            db,
            full_name=data.full_name,
            email=data.email,
            password_hash=hash_password(data.password),
            role="maintenance_staff",  # Always enforced server-side
            department=data.department,
        )
        db.commit()
        db.refresh(staff)
        return staff
    except Exception:
        db.rollback()
        raise


def update_user_status(
    db: Session, user_id: int, is_active: bool, acting_admin: User
) -> User:
    user = user_repo.get_by_id(db, user_id)
    if not user:
        raise NotFoundException("User not found.")
    if user.id == acting_admin.id and not is_active:
        raise BadRequestException("Administrators cannot deactivate their own account.")

    try:
        user_repo.update_active_status(db, user, is_active)
        db.commit()
        db.refresh(user)
        return user
    except Exception:
        db.rollback()
        raise
