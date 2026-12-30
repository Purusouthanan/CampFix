from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.assignment import Assignment
from app.models.complaint import Complaint
from app.models.user import User


def count_by_status_for_user(db: Session, user_id: int) -> dict[str, int]:
    stmt = (
        select(Complaint.status, func.count(Complaint.id))
        .where(Complaint.created_by == user_id)
        .group_by(Complaint.status)
    )
    return {status: count for status, count in db.execute(stmt).all()}


def count_by_status_all(db: Session) -> dict[str, int]:
    stmt = select(Complaint.status, func.count(Complaint.id)).group_by(Complaint.status)
    return {status: count for status, count in db.execute(stmt).all()}


def count_by_priority_all(db: Session) -> dict[str, int]:
    stmt = select(Complaint.priority, func.count(Complaint.id)).group_by(Complaint.priority)
    return {priority: count for priority, count in db.execute(stmt).all()}


def count_active_staff(db: Session) -> int:
    stmt = select(func.count(User.id)).where(
        User.role == "maintenance_staff",
        User.is_active.is_(True),
    )
    return int(db.scalar(stmt) or 0)


def count_by_status_for_staff(db: Session, staff_id: int) -> dict[str, int]:
    stmt = (
        select(Complaint.status, func.count(Complaint.id))
        .join(Assignment, Assignment.complaint_id == Complaint.id)
        .where(Assignment.staff_id == staff_id, Assignment.is_active.is_(True))
        .group_by(Complaint.status)
    )
    return {status: count for status, count in db.execute(stmt).all()}
