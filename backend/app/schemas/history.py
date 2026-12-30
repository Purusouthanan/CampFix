from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.user import UserSummary


class ComplaintHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    complaint_id: int
    changed_by: UserSummary
    old_status: str | None = None
    new_status: str
    action_type: str
    remarks: str | None = None
    created_at: datetime
