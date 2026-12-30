from datetime import datetime, timezone

from sqlalchemy import Boolean, CheckConstraint, DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

VALID_ROLES = ("student_faculty", "admin", "maintenance_staff")


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(
            "role IN ('student_faculty', 'admin', 'maintenance_staff')",
            name="ck_users_role",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(30), nullable=False)
    department: Mapped[str | None] = mapped_column(String(100), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    submitted_complaints = relationship(
        "Complaint",
        back_populates="creator",
        foreign_keys="Complaint.created_by",
    )
    staff_assignments = relationship(
        "Assignment",
        back_populates="staff",
        foreign_keys="Assignment.staff_id",
    )
    created_assignments = relationship(
        "Assignment",
        back_populates="assigned_by_user",
        foreign_keys="Assignment.assigned_by",
    )
    history_entries = relationship(
        "ComplaintHistory",
        back_populates="actor",
        foreign_keys="ComplaintHistory.changed_by",
    )
