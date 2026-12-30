from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenException, NotFoundException
from app.models.complaint import Complaint
from app.models.complaint_history import ComplaintHistory
from app.models.user import User
from app.repositories import complaint_repo, history_repo, reference_repo
from app.schemas.complaint import (
    CategorySummary,
    ComplaintCreate,
    ComplaintPriorityUpdate,
    ComplaintResponse,
    LocationSummary,
)
from app.schemas.history import ComplaintHistoryResponse
from app.schemas.user import UserSummary


def serialize_complaint(complaint: Complaint) -> ComplaintResponse:
    active = complaint.active_assignment
    assigned_staff = UserSummary.model_validate(active.staff) if active and active.staff else None

    return ComplaintResponse(
        id=complaint.id,
        title=complaint.title,
        description=complaint.description,
        status=complaint.status,
        priority=complaint.priority,
        resolution_remarks=complaint.resolution_remarks,
        created_by=UserSummary.model_validate(complaint.creator),
        category=CategorySummary.model_validate(complaint.category),
        location=LocationSummary.model_validate(complaint.location),
        assigned_staff=assigned_staff,
        resolved_at=complaint.resolved_at,
        created_at=complaint.created_at,
        updated_at=complaint.updated_at,
    )


def serialize_history(entry: ComplaintHistory) -> ComplaintHistoryResponse:
    return ComplaintHistoryResponse(
        id=entry.id,
        complaint_id=entry.complaint_id,
        changed_by=UserSummary.model_validate(entry.actor),
        old_status=entry.old_status,
        new_status=entry.new_status,
        action_type=entry.action_type,
        remarks=entry.remarks,
        created_at=entry.created_at,
    )


def ensure_can_view_complaint(complaint: Complaint, user: User) -> None:
    if user.role == "admin":
        return
    if user.role == "student_faculty" and complaint.created_by == user.id:
        return
    if user.role == "maintenance_staff":
        active = complaint.active_assignment
        if active and active.staff_id == user.id:
            return
    raise ForbiddenException("You do not have permission to view this complaint.")


def create_complaint(db: Session, data: ComplaintCreate, current_user: User) -> ComplaintResponse:
    category = reference_repo.get_active_category(db, data.category_id)
    if not category:
        raise NotFoundException("Selected category does not exist or is inactive.")

    location = reference_repo.get_active_location(db, data.location_id)
    if not location:
        raise NotFoundException("Selected location does not exist or is inactive.")

    try:
        complaint = complaint_repo.create_complaint(
            db,
            title=data.title,
            description=data.description,
            created_by=current_user.id,
            category_id=data.category_id,
            location_id=data.location_id,
            status="Pending",
            priority="Medium",
        )
        history_repo.add_history(
            db,
            complaint_id=complaint.id,
            changed_by=current_user.id,
            old_status=None,
            new_status="Pending",
            action_type="CREATED",
            remarks="Complaint submitted.",
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    saved = complaint_repo.get_by_id(db, complaint.id)
    assert saved is not None
    return serialize_complaint(saved)


def get_complaint_detail(db: Session, complaint_id: int, current_user: User) -> ComplaintResponse:
    complaint = complaint_repo.get_by_id(db, complaint_id)
    if not complaint:
        raise NotFoundException("Complaint not found.")
    ensure_can_view_complaint(complaint, current_user)
    return serialize_complaint(complaint)


def list_my_complaints(
    db: Session,
    current_user: User,
    *,
    status: str | None = None,
    priority: str | None = None,
    category_id: int | None = None,
    location_id: int | None = None,
    search: str | None = None,
) -> list[ComplaintResponse]:
    complaints = complaint_repo.list_complaints(
        db,
        created_by=current_user.id,
        status=status,
        priority=priority,
        category_id=category_id,
        location_id=location_id,
        search=search,
    )
    return [serialize_complaint(c) for c in complaints]


def list_all_complaints(
    db: Session,
    *,
    status: str | None = None,
    priority: str | None = None,
    category_id: int | None = None,
    location_id: int | None = None,
    search: str | None = None,
) -> list[ComplaintResponse]:
    complaints = complaint_repo.list_complaints(
        db,
        status=status,
        priority=priority,
        category_id=category_id,
        location_id=location_id,
        search=search,
    )
    return [serialize_complaint(c) for c in complaints]


def update_priority(
    db: Session,
    complaint_id: int,
    data: ComplaintPriorityUpdate,
    admin_user: User,
) -> ComplaintResponse:
    complaint = complaint_repo.get_by_id(db, complaint_id)
    if not complaint:
        raise NotFoundException("Complaint not found.")

    old_priority = complaint.priority
    new_priority = data.priority.value

    try:
        complaint.priority = new_priority
        note = f"Priority changed from {old_priority} to {new_priority}."
        if data.remarks and data.remarks.strip():
            note = f"{note} Note: {data.remarks.strip()}"
        history_repo.add_history(
            db,
            complaint_id=complaint.id,
            changed_by=admin_user.id,
            old_status=complaint.status,
            new_status=complaint.status,
            action_type="PRIORITY_CHANGE",
            remarks=note,
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    updated = complaint_repo.get_by_id(db, complaint.id)
    assert updated is not None
    return serialize_complaint(updated)


def get_complaint_history(
    db: Session, complaint_id: int, current_user: User
) -> list[ComplaintHistoryResponse]:
    complaint = complaint_repo.get_by_id(db, complaint_id)
    if not complaint:
        raise NotFoundException("Complaint not found.")
    ensure_can_view_complaint(complaint, current_user)
    entries = history_repo.list_by_complaint(db, complaint_id)
    return [serialize_history(e) for e in entries]
