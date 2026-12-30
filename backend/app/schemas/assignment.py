from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.user import UserSummary


class AssignStaffRequest(BaseModel):
    staff_id: int = Field(..., gt=0)
    remarks: str | None = Field(default=None, max_length=1000)


class AssignmentHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    complaint_id: int
    staff: UserSummary
    assigned_by: UserSummary
    is_active: bool
    assigned_at: datetime
    unassigned_at: datetime | None = None
