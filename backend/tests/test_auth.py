from tests.conftest import auth_headers


def test_health_check(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_register_forces_student_faculty_role_and_prevents_duplicate(client, db_session):
    payload = {
        "full_name": "New Student",
        "email": "new.student@campus.edu",
        "password": "StrongPassword123",
        "department": "IT",
        "role": "admin",  # Attempted escalation must be ignored
    }
    resp = client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 201
    data = resp.json()
    assert data["role"] == "student_faculty"
    assert "password_hash" not in data

    dup_resp = client.post("/api/v1/auth/register", json=payload)
    assert dup_resp.status_code == 409


def test_login_and_me_flow(client, seed_data):
    bad = client.post(
        "/api/v1/auth/login",
        json={"email": "studenta@campus.edu", "password": "wrong"},
    )
    assert bad.status_code == 401

    assert client.get("/api/v1/auth/me").status_code == 401

    headers = auth_headers(client, "studenta@campus.edu", "StudentPass123")
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "studenta@campus.edu"


def test_admin_staff_management_and_rbac(client, seed_data):
    student_headers = auth_headers(client, "studenta@campus.edu", "StudentPass123")
    admin_headers = auth_headers(client, "admin@campus.edu", "AdminPass123")

    # Student cannot list users
    assert client.get("/api/v1/users", headers=student_headers).status_code == 403

    # Admin creates new staff account
    create_resp = client.post(
        "/api/v1/users/staff",
        headers=admin_headers,
        json={
            "full_name": "Staff Gamma",
            "email": "staffg@campus.edu",
            "password": "StaffPass123",
            "department": "Network",
        },
    )
    assert create_resp.status_code == 201
    staff_id = create_resp.json()["id"]
    assert create_resp.json()["role"] == "maintenance_staff"

    # Admin deactivates staff; staff can no longer log in
    deact = client.patch(
        f"/api/v1/users/{staff_id}/status",
        headers=admin_headers,
        json={"is_active": False},
    )
    assert deact.status_code == 200
    assert deact.json()["is_active"] is False

    login_deact = client.post(
        "/api/v1/auth/login",
        json={"email": "staffg@campus.edu", "password": "StaffPass123"},
    )
    assert login_deact.status_code == 403

    # Admin cannot deactivate self
    self_deact = client.patch(
        f"/api/v1/users/{seed_data['admin'].id}/status",
        headers=admin_headers,
        json={"is_active": False},
    )
    assert self_deact.status_code == 400
