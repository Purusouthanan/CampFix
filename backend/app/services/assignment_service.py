from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestException, ConflictException, NotFoundException
from app.models.user import User
from app.repositories import assignment_repo, complaint_repo, history_repo, user_repo
from app.schemas.assignment import AssignStaffRequest, AssignmentHistoryResponse
from app.schemas.complaint import ComplaintResponse
from app.schemas.user import UserSummary
from app.services.complaint_service import serialize_complaint


def assign_staff(
    db: Session,
    complaint_id: int,
    data: AssignStaffRequest,
    admin_user: User,
) -> ComplaintResponse:
    complaint = complaint_repo.get_by_id(db, complaint_id)
    if not complaint:
        raise NotFoundException("Complaint not found.")
    if complaint.status == "Resolved":
        raise ConflictException("Resolved complaints cannot be assigned or reassigned.")

    staff = user_repo.get_by_id(db, data.staff_id)
    if not staff:
        raise NotFoundException("Maintenance staff user not found.")
    if staff.role != "maintenance_staff":
        raise BadRequestException("Selected user is not a maintenance staff member.")
    if not staff.is_active:
        raise BadRequestException("Cannot assign a complaint to a deactivated staff account.")

    active = assignment_repo.get_active_by_complaint(db, complaint.id)
    if active and active.staff_id == staff.id:
        raise ConflictException("This staff member is already actively assigned to the complaint.")

    old_status = complaint.status

    try:
        if active:
            assignment_repo.deactivate_assignment(db, active)
            action_type = "REASSIGNED"
            new_status = old_status
            note = f"Reassigned to {staff.full_name}."
        else:
            action_type = "ASSIGNED"
            new_status = "Assigned" if old_status == "Pending" else old_status
            complaint.status = new_status
            note = f"Assigned to {staff.full_name}."

        if data.remarks and data.remarks.strip():
            note = f"{note} Note: {data.remarks.strip()}"

        assignment_repo.create_assignment(
            db,
            complaint_id=complaint.id,
            staff_id=staff.id,
            assigned_by=admin_user.id,
        )
        history_repo.add_history(
            db,
            complaint_id=complaint.id,
            changed_by=admin_user.id,
            old_status=old_status,
            new_status=new_status,
            action_type=action_type,
            remarks=note,
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    updated = complaint_repo.get_by_id(db, complaint.id)
    assert updated is not None
    return serialize_complaint(updated)


def list_my_assignments(
    db: Session,
    staff_user: User,
    *,
    status: str | None = None,
    priority: str | None = None,
    category_id: int | None = None,
    location_id: int | None = None,
) -> list[ComplaintResponse]:
    complaints = assignment_repo.list_active_complaints_for_staff(
        db,
        staff_user.id,
        status=status,
        priority=priority,
        category_id=category_id,
        location_id=location_id,
    )
    return [serialize_complaint(c) for c in complaints]


def get_assignment_history(
    db: Session, complaint_id: int
) -> list[AssignmentHistoryResponse]:
    complaint = complaint_repo.get_by_id(db, complaint_id)
    if not complaint:
        raise NotFoundException("Complaint not found.")

    assignments = assignment_repo.list_by_complaint(db, complaint_id)
    return [
        AssignmentHistoryResponse(
            id=a.id,
            complaint_id=a.complaint_id,
            staff=UserSummary.model_validate(a.staff),
            assigned_by=UserSummary.model_validate(a.assigned_by_user),
            is_active=a.is_active,
            assigned_at=a.assigned_at,
            unassigned_at=a.unassigned_at,
        )
        for a in assignments
    ]
