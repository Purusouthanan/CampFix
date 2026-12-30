from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_roles
from app.database import get_db
from app.models.user import User
from app.schemas.assignment import AssignStaffRequest, AssignmentHistoryResponse
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintPriority,
    ComplaintPriorityUpdate,
    ComplaintRemarksUpdate,
    ComplaintResponse,
    ComplaintStatus,
    ComplaintStatusUpdate,
)
from app.schemas.history import ComplaintHistoryResponse
from app.services import assignment_service, complaint_service, status_service

router = APIRouter(prefix="/complaints", tags=["Complaints"])


@router.post("", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
def create_complaint(
    payload: ComplaintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student_faculty")),
) -> ComplaintResponse:
    return complaint_service.create_complaint(db, payload, current_user)


@router.get("/me", response_model=list[ComplaintResponse])
def get_my_complaints(
    status_filter: ComplaintStatus | None = Query(default=None, alias="status"),
    priority: ComplaintPriority | None = Query(default=None),
    category_id: int | None = Query(default=None, gt=0),
    location_id: int | None = Query(default=None, gt=0),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student_faculty")),
) -> list[ComplaintResponse]:
    return complaint_service.list_my_complaints(
        db,
        current_user,
        status=status_filter.value if status_filter else None,
        priority=priority.value if priority else None,
        category_id=category_id,
        location_id=location_id,
        search=search,
    )


@router.get("", response_model=list[ComplaintResponse])
def get_all_complaints(
    status_filter: ComplaintStatus | None = Query(default=None, alias="status"),
    priority: ComplaintPriority | None = Query(default=None),
    category_id: int | None = Query(default=None, gt=0),
    location_id: int | None = Query(default=None, gt=0),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
) -> list[ComplaintResponse]:
    return complaint_service.list_all_complaints(
        db,
        status=status_filter.value if status_filter else None,
        priority=priority.value if priority else None,
        category_id=category_id,
        location_id=location_id,
        search=search,
    )


@router.get("/{complaint_id}", response_model=ComplaintResponse)
def get_complaint_detail(
    complaint_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ComplaintResponse:
    return complaint_service.get_complaint_detail(db, complaint_id, current_user)


@router.patch("/{complaint_id}/priority", response_model=ComplaintResponse)
def update_complaint_priority(
    complaint_id: int,
    payload: ComplaintPriorityUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_roles("admin")),
) -> ComplaintResponse:
    return complaint_service.update_priority(db, complaint_id, payload, admin_user)


@router.post("/{complaint_id}/assign", response_model=ComplaintResponse)
def assign_staff_to_complaint(
    complaint_id: int,
    payload: AssignStaffRequest,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_roles("admin")),
) -> ComplaintResponse:
    return assignment_service.assign_staff(db, complaint_id, payload, admin_user)


@router.get("/{complaint_id}/assignments", response_model=list[AssignmentHistoryResponse])
def get_complaint_assignments(
    complaint_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
) -> list[AssignmentHistoryResponse]:
    return assignment_service.get_assignment_history(db, complaint_id)


@router.patch("/{complaint_id}/status", response_model=ComplaintResponse)
def update_complaint_status(
    complaint_id: int,
    payload: ComplaintStatusUpdate,
    db: Session = Depends(get_db),
    staff_user: User = Depends(require_roles("maintenance_staff")),
) -> ComplaintResponse:
    return status_service.update_status(db, complaint_id, payload, staff_user)


@router.patch("/{complaint_id}/remarks", response_model=ComplaintResponse)
def update_complaint_remarks(
    complaint_id: int,
    payload: ComplaintRemarksUpdate,
    db: Session = Depends(get_db),
    staff_user: User = Depends(require_roles("maintenance_staff")),
) -> ComplaintResponse:
    return status_service.update_remarks(db, complaint_id, payload, staff_user)


@router.get("/{complaint_id}/history", response_model=list[ComplaintHistoryResponse])
def get_complaint_history(
    complaint_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ComplaintHistoryResponse]:
    return complaint_service.get_complaint_history(db, complaint_id, current_user)
