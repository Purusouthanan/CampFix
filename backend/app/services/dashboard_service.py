from sqlalchemy.orm import Session

from app.models.user import User
from app.repositories import dashboard_repo
from app.schemas.dashboard import (
    AdminDashboardStats,
    PriorityBreakdown,
    StaffDashboardStats,
    StudentDashboardStats,
)


def get_student_stats(db: Session, user: User) -> StudentDashboardStats:
    counts = dashboard_repo.count_by_status_for_user(db, user.id)
    pending = counts.get("Pending", 0)
    assigned = counts.get("Assigned", 0)
    in_progress = counts.get("In Progress", 0)
    resolved = counts.get("Resolved", 0)
    return StudentDashboardStats(
        total=pending + assigned + in_progress + resolved,
        pending=pending,
        assigned=assigned,
        in_progress=in_progress,
        resolved=resolved,
    )


def get_admin_stats(db: Session) -> AdminDashboardStats:
    status_counts = dashboard_repo.count_by_status_all(db)
    priority_counts = dashboard_repo.count_by_priority_all(db)
    pending = status_counts.get("Pending", 0)
    assigned = status_counts.get("Assigned", 0)
    in_progress = status_counts.get("In Progress", 0)
    resolved = status_counts.get("Resolved", 0)
    return AdminDashboardStats(
        total=pending + assigned + in_progress + resolved,
        pending=pending,
        assigned=assigned,
        in_progress=in_progress,
        resolved=resolved,
        by_priority=PriorityBreakdown(
            low=priority_counts.get("Low", 0),
            medium=priority_counts.get("Medium", 0),
            high=priority_counts.get("High", 0),
            critical=priority_counts.get("Critical", 0),
        ),
        active_staff_count=dashboard_repo.count_active_staff(db),
    )


def get_staff_stats(db: Session, staff_user: User) -> StaffDashboardStats:
    counts = dashboard_repo.count_by_status_for_staff(db, staff_user.id)
    assigned = counts.get("Assigned", 0)
    in_progress = counts.get("In Progress", 0)
    resolved = counts.get("Resolved", 0)
    return StaffDashboardStats(
        total_assigned=assigned + in_progress + resolved,
        assigned=assigned,
        in_progress=in_progress,
        resolved=resolved,
    )
