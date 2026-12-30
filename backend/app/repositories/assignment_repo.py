from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.assignment import Assignment
from app.models.complaint import Complaint


def get_active_by_complaint(db: Session, complaint_id: int) -> Assignment | None:
    stmt = select(Assignment).where(
        Assignment.complaint_id == complaint_id,
        Assignment.is_active.is_(True),
    )
    return db.scalar(stmt)


def create_assignment(
    db: Session,
    *,
    complaint_id: int,
    staff_id: int,
    assigned_by: int,
) -> Assignment:
    assignment = Assignment(
        complaint_id=complaint_id,
        staff_id=staff_id,
        assigned_by=assigned_by,
        is_active=True,
    )
    db.add(assignment)
    db.flush()
    return assignment


def deactivate_assignment(db: Session, assignment: Assignment) -> Assignment:
    assignment.is_active = False
    assignment.unassigned_at = datetime.now(timezone.utc)
    db.flush()
    return assignment


def list_by_complaint(db: Session, complaint_id: int) -> list[Assignment]:
    stmt = (
        select(Assignment)
        .options(joinedload(Assignment.staff), joinedload(Assignment.assigned_by_user))
        .where(Assignment.complaint_id == complaint_id)
        .order_by(Assignment.assigned_at.desc())
    )
    return list(db.scalars(stmt).all())


def list_active_complaints_for_staff(
    db: Session,
    staff_id: int,
    *,
    status: str | None = None,
    priority: str | None = None,
    category_id: int | None = None,
    location_id: int | None = None,
) -> list[Complaint]:
    stmt = (
        select(Complaint)
        .join(Assignment, Assignment.complaint_id == Complaint.id)
        .options(
            joinedload(Complaint.creator),
            joinedload(Complaint.category),
            joinedload(Complaint.location),
            joinedload(Complaint.assignments).joinedload(Assignment.staff),
        )
        .where(Assignment.staff_id == staff_id, Assignment.is_active.is_(True))
    )

    if status:
        stmt = stmt.where(Complaint.status == status)
    if priority:
        stmt = stmt.where(Complaint.priority == priority)
    if category_id is not None:
        stmt = stmt.where(Complaint.category_id == category_id)
    if location_id is not None:
        stmt = stmt.where(Complaint.location_id == location_id)

    stmt = stmt.order_by(Complaint.updated_at.desc())
    return list(db.scalars(stmt).unique().all())
