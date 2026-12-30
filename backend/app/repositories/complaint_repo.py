from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload

from app.models.assignment import Assignment
from app.models.complaint import Complaint


def _with_relations(stmt):
    return stmt.options(
        joinedload(Complaint.creator),
        joinedload(Complaint.category),
        joinedload(Complaint.location),
        joinedload(Complaint.assignments).joinedload(Assignment.staff),
    )


def get_by_id(db: Session, complaint_id: int) -> Complaint | None:
    stmt = _with_relations(select(Complaint).where(Complaint.id == complaint_id))
    return db.scalars(stmt).unique().first()


def create_complaint(
    db: Session,
    *,
    title: str,
    description: str,
    created_by: int,
    category_id: int,
    location_id: int,
    status: str = "Pending",
    priority: str = "Medium",
) -> Complaint:
    complaint = Complaint(
        title=title.strip(),
        description=description.strip(),
        created_by=created_by,
        category_id=category_id,
        location_id=location_id,
        status=status,
        priority=priority,
    )
    db.add(complaint)
    db.flush()
    return complaint


def list_complaints(
    db: Session,
    *,
    created_by: int | None = None,
    status: str | None = None,
    priority: str | None = None,
    category_id: int | None = None,
    location_id: int | None = None,
    search: str | None = None,
) -> list[Complaint]:
    stmt = _with_relations(select(Complaint))

    if created_by is not None:
        stmt = stmt.where(Complaint.created_by == created_by)
    if status:
        stmt = stmt.where(Complaint.status == status)
    if priority:
        stmt = stmt.where(Complaint.priority == priority)
    if category_id is not None:
        stmt = stmt.where(Complaint.category_id == category_id)
    if location_id is not None:
        stmt = stmt.where(Complaint.location_id == location_id)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Complaint.title.ilike(pattern),
                Complaint.description.ilike(pattern),
            )
        )

    stmt = stmt.order_by(Complaint.created_at.desc())
    return list(db.scalars(stmt).unique().all())
