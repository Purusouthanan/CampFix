from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models.user import User
from app.schemas.complaint import ComplaintPriority, ComplaintResponse, ComplaintStatus
from app.services import assignment_service

router = APIRouter(prefix="/assignments", tags=["Assignments"])


@router.get("/me", response_model=list[ComplaintResponse])
def list_my_assignments(
    status_filter: ComplaintStatus | None = Query(default=None, alias="status"),
    priority: ComplaintPriority | None = Query(default=None),
    category_id: int | None = Query(default=None, gt=0),
    location_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    staff_user: User = Depends(require_roles("maintenance_staff")),
) -> list[ComplaintResponse]:
    return assignment_service.list_my_assignments(
        db,
        staff_user,
        status=status_filter.value if status_filter else None,
        priority=priority.value if priority else None,
        category_id=category_id,
        location_id=location_id,
    )
