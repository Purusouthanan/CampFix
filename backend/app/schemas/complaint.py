from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.user import UserSummary


class ComplaintStatus(str, Enum):
    pending = "Pending"
    assigned = "Assigned"
    in_progress = "In Progress"
    resolved = "Resolved"


class ComplaintPriority(str, Enum):
    low = "Low"
    medium = "Medium"
    high = "High"
    critical = "Critical"


class CategorySummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class LocationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    building: str
    floor: str
    room_number: str


class ComplaintCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=150)
    description: str = Field(..., min_length=5, max_length=4000)
    category_id: int = Field(..., gt=0)
    location_id: int = Field(..., gt=0)


class ComplaintPriorityUpdate(BaseModel):
    priority: ComplaintPriority
    remarks: str | None = Field(default=None, max_length=1000)


class ComplaintStatusUpdate(BaseModel):
    status: ComplaintStatus
    resolution_remarks: str | None = Field(default=None, max_length=4000)


class ComplaintRemarksUpdate(BaseModel):
    resolution_remarks: str = Field(..., min_length=1, max_length=4000)


class ComplaintResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    status: ComplaintStatus
    priority: ComplaintPriority
    resolution_remarks: str | None = None
    created_by: UserSummary
    category: CategorySummary
    location: LocationSummary
    assigned_staff: UserSummary | None = None
    resolved_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
