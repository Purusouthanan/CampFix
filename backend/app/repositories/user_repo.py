from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User


def get_by_id(db: Session, user_id: int) -> User | None:
    return db.get(User, user_id)


def get_by_email(db: Session, email: str) -> User | None:
    stmt = select(User).where(User.email == email.strip().lower())
    return db.scalar(stmt)


def create_user(
    db: Session,
    *,
    full_name: str,
    email: str,
    password_hash: str,
    role: str,
    department: str | None = None,
) -> User:
    user = User(
        full_name=full_name.strip(),
        email=email.strip().lower(),
        password_hash=password_hash,
        role=role,
        department=department.strip() if department else None,
        is_active=True,
    )
    db.add(user)
    db.flush()
    return user


def list_users(db: Session, role: str | None = None) -> list[User]:
    stmt = select(User).order_by(User.created_at.desc())
    if role:
        stmt = stmt.where(User.role == role)
    return list(db.scalars(stmt).all())


def list_staff(db: Session, is_active: bool | None = None) -> list[User]:
    stmt = (
        select(User)
        .where(User.role == "maintenance_staff")
        .order_by(User.full_name.asc())
    )
    if is_active is not None:
        stmt = stmt.where(User.is_active == is_active)
    return list(db.scalars(stmt).all())


def update_active_status(db: Session, user: User, is_active: bool) -> User:
    user.is_active = is_active
    db.flush()
    return user
