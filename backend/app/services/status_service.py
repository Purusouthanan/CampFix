from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.exceptions import (
    BadRequestException,
    ForbiddenException,
    NotFoundException,
    UnprocessableEntityException,
)
from app.models.user import User
from app.repositories import assignment_repo, complaint_repo, history_repo
from app.schemas.complaint import (
    ComplaintRemarksUpdate,
    ComplaintResponse,
    ComplaintStatusUpdate,
)
from app.services.complaint_service import serialize_complaint

ALLOWED_STAFF_TRANSITIONS: dict[str, set[str]] = {
    "Assigned": {"In Progress"},
    "In Progress": {"Resolved"},
}


def _ensure_is_active_assignee(db: Session, complaint_id: int, staff_user: User) -> None:
    active = assignment_repo.get_active_by_complaint(db, complaint_id)
    if not active or active.staff_id != staff_user.id:
        raise ForbiddenException(
            "Only the currently assigned maintenance staff member can update this complaint."
        )


def update_status(
    db: Session,
    complaint_id: int,
    data: ComplaintStatusUpdate,
    staff_user: User,
) -> ComplaintResponse:
    complaint = complaint_repo.get_by_id(db, complaint_id)
    if not complaint:
        raise NotFoundException("Complaint not found.")

    _ensure_is_active_assignee(db, complaint.id, staff_user)

    old_status = complaint.status
    new_status = data.status.value
    allowed_next = ALLOWED_STAFF_TRANSITIONS.get(old_status, set())

    if new_status not in allowed_next:
        raise BadRequestException(
            f"Invalid status transition from '{old_status}' to '{new_status}'."
        )

    remarks = data.resolution_remarks.strip() if data.resolution_remarks else None
    if new_status == "Resolved" and not remarks:
        raise UnprocessableEntityException(
            "Resolution remarks are required when marking a complaint as Resolved."
        )

    try:
        complaint.status = new_status
        if remarks:
            complaint.resolution_remarks = remarks
        if new_status == "Resolved":
            complaint.resolved_at = datetime.now(timezone.utc)

        history_repo.add_history(
            db,
            complaint_id=complaint.id,
            changed_by=staff_user.id,
            old_status=old_status,
            new_status=new_status,
            action_type="STATUS_CHANGE",
            remarks=remarks or f"Status updated from {old_status} to {new_status}.",
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    updated = complaint_repo.get_by_id(db, complaint.id)
    assert updated is not None
    return serialize_complaint(updated)


def update_remarks(
    db: Session,
    complaint_id: int,
    data: ComplaintRemarksUpdate,
    staff_user: User,
) -> ComplaintResponse:
    complaint = complaint_repo.get_by_id(db, complaint_id)
    if not complaint:
        raise NotFoundException("Complaint not found.")

    _ensure_is_active_assignee(db, complaint.id, staff_user)

    if complaint.status not in ("In Progress", "Resolved"):
        raise BadRequestException(
            "Resolution remarks can only be added while a complaint is In Progress or Resolved."
        )

    cleaned = data.resolution_remarks.strip()
    if not cleaned:
        raise UnprocessableEntityException("Resolution remarks cannot be empty.")

    try:
        complaint.resolution_remarks = cleaned
        history_repo.add_history(
            db,
            complaint_id=complaint.id,
            changed_by=staff_user.id,
            old_status=complaint.status,
            new_status=complaint.status,
            action_type="REMARKS_UPDATED",
            remarks=cleaned,
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    updated = complaint_repo.get_by_id(db, complaint.id)
    assert updated is not None
    return serialize_complaint(updated)
