from pydantic import BaseModel


class StudentDashboardStats(BaseModel):
    total: int
    pending: int
    assigned: int
    in_progress: int
    resolved: int


class PriorityBreakdown(BaseModel):
    low: int
    medium: int
    high: int
    critical: int


class AdminDashboardStats(BaseModel):
    total: int
    pending: int
    assigned: int
    in_progress: int
    resolved: int
    by_priority: PriorityBreakdown
    active_staff_count: int


class StaffDashboardStats(BaseModel):
    total_assigned: int
    assigned: int
    in_progress: int
    resolved: int
