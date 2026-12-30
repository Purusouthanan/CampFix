import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

# Provide deterministic test env vars before importing app modules.
os.environ.setdefault("DATABASE_URL", "sqlite:///./test_campusfix.db")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-at-least-32-characters-long")
os.environ.setdefault("JWT_ALGORITHM", "HS256")
os.environ.setdefault("ACCESS_TOKEN_EXPIRE_MINUTES", "60")

from app.core.security import hash_password  # noqa: E402
from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Category, Location, User  # noqa: E402

TEST_DB_URL = os.environ.get("TEST_DATABASE_URL", "sqlite:///./test_campusfix.db")
connect_args = {"check_same_thread": False} if TEST_DB_URL.startswith("sqlite") else {}

engine = create_engine(TEST_DB_URL, connect_args=connect_args)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def _override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def seed_data(db_session: Session) -> dict:
    admin = User(
        full_name="Admin User",
        email="admin@campus.edu",
        password_hash=hash_password("AdminPass123"),
        role="admin",
        department="Administration",
        is_active=True,
    )
    student_a = User(
        full_name="Student A",
        email="studenta@campus.edu",
        password_hash=hash_password("StudentPass123"),
        role="student_faculty",
        department="CS",
        is_active=True,
    )
    student_b = User(
        full_name="Student B",
        email="studentb@campus.edu",
        password_hash=hash_password("StudentPass123"),
        role="student_faculty",
        department="ECE",
        is_active=True,
    )
    staff_a = User(
        full_name="Staff Alpha",
        email="staffa@campus.edu",
        password_hash=hash_password("StaffPass123"),
        role="maintenance_staff",
        department="Electrical",
        is_active=True,
    )
    staff_b = User(
        full_name="Staff Beta",
        email="staffb@campus.edu",
        password_hash=hash_password("StaffPass123"),
        role="maintenance_staff",
        department="Plumbing",
        is_active=True,
    )
    category = Category(name="Electrical", description="Electrical issues", is_active=True)
    location = Location(building="Block A", floor="Floor 2", room_number="Room 204", is_active=True)

    db_session.add_all([admin, student_a, student_b, staff_a, staff_b, category, location])
    db_session.commit()
    for obj in [admin, student_a, student_b, staff_a, staff_b, category, location]:
        db_session.refresh(obj)

    return {
        "admin": admin,
        "student_a": student_a,
        "student_b": student_b,
        "staff_a": staff_a,
        "staff_b": staff_b,
        "category": category,
        "location": location,
    }


def auth_headers(client: TestClient, email: str, password: str) -> dict[str, str]:
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
