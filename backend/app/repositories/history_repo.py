from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.complaint_history import ComplaintHistory


def add_history(
    db: Session,
    *,
    complaint_id: int,
    changed_by: int,
    old_status: str | None,
    new_status: str,
    action_type: str,
    remarks: str | None = None,
) -> ComplaintHistory:
    entry = ComplaintHistory(
        complaint_id=complaint_id,
        changed_by=changed_by,
        old_status=old_status,
        new_status=new_status,
        action_type=action_type,
        remarks=remarks,
    )
    db.add(entry)
    db.flush()
    return entry


def list_by_complaint(db: Session, complaint_id: int) -> list[ComplaintHistory]:
    stmt = (
        select(ComplaintHistory)
        .options(joinedload(ComplaintHistory.actor))
        .where(ComplaintHistory.complaint_id == complaint_id)
        .order_by(ComplaintHistory.created_at.asc(), ComplaintHistory.id.asc())
    )
    return list(db.scalars(stmt).all())
