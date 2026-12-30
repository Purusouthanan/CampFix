from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models.user import User
from app.schemas.dashboard import (
    AdminDashboardStats,
    StaffDashboardStats,
    StudentDashboardStats,
)
from app.services import dashboard_service

router = APIRouter(prefix="/dashboard", tags=["Dashboard Statistics"])


@router.get("/student", response_model=StudentDashboardStats)
def student_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student_faculty")),
) -> StudentDashboardStats:
    return dashboard_service.get_student_stats(db, current_user)


@router.get("/admin", response_model=AdminDashboardStats)
def admin_dashboard(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
) -> AdminDashboardStats:
    return dashboard_service.get_admin_stats(db)


@router.get("/staff", response_model=StaffDashboardStats)
def staff_dashboard(
    db: Session = Depends(get_db),
    staff_user: User = Depends(require_roles("maintenance_staff")),
) -> StaffDashboardStats:
    return dashboard_service.get_staff_stats(db, staff_user)
