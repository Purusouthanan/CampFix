from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models.user import User
from app.schemas.user import StaffCreateRequest, UserResponse, UserRole, UserStatusUpdateRequest
from app.services import user_service

router = APIRouter(prefix="/users", tags=["Users & Staff Management"])


@router.get("", response_model=list[UserResponse])
def list_users(
    role: UserRole | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
) -> list[User]:
    return user_service.list_users(db, role=role.value if role else None)


@router.get("/staff", response_model=list[UserResponse])
def list_staff(
    is_active: bool | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
) -> list[User]:
    return user_service.list_staff(db, is_active=is_active)


@router.post("/staff", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_staff(
    payload: StaffCreateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
) -> User:
    return user_service.create_staff_account(db, payload)


@router.patch("/{user_id}/status", response_model=UserResponse)
def update_user_status(
    user_id: int,
    payload: UserStatusUpdateRequest,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_roles("admin")),
) -> User:
    return user_service.update_user_status(db, user_id, payload.is_active, admin_user)
