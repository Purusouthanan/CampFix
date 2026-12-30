from tests.conftest import auth_headers


def test_full_status_lifecycle_and_dashboard_stats(client, seed_data):
    student_headers = auth_headers(client, "studenta@campus.edu", "StudentPass123")
    admin_headers = auth_headers(client, "admin@campus.edu", "AdminPass123")
    staff_a_headers = auth_headers(client, "staffa@campus.edu", "StaffPass123")
    staff_b_headers = auth_headers(client, "staffb@campus.edu", "StaffPass123")

    complaint_id = client.post(
        "/api/v1/complaints",
        headers=student_headers,
        json={
            "title": "Projector HDMI dead",
            "description": "No signal detected on HDMI input.",
            "category_id": seed_data["category"].id,
            "location_id": seed_data["location"].id,
        },
    ).json()["id"]

    # Assign to Staff A
    client.post(
        f"/api/v1/complaints/{complaint_id}/assign",
        headers=admin_headers,
        json={"staff_id": seed_data["staff_a"].id},
    )

    # Unassigned staff cannot update status
    assert (
        client.patch(
            f"/api/v1/complaints/{complaint_id}/status",
            headers=staff_b_headers,
            json={"status": "In Progress"},
        ).status_code
        == 403
    )

    # Student cannot change status
    assert (
        client.patch(
            f"/api/v1/complaints/{complaint_id}/status",
            headers=student_headers,
            json={"status": "In Progress"},
        ).status_code
        == 403
    )

    # Cannot skip Assigned -> Resolved directly
    assert (
        client.patch(
            f"/api/v1/complaints/{complaint_id}/status",
            headers=staff_a_headers,
            json={"status": "Resolved", "resolution_remarks": "Skipped step"},
        ).status_code
        == 400
    )

    # Valid transition: Assigned -> In Progress
    prog = client.patch(
        f"/api/v1/complaints/{complaint_id}/status",
        headers=staff_a_headers,
        json={"status": "In Progress"},
    )
    assert prog.status_code == 200
    assert prog.json()["status"] == "In Progress"

    # Missing resolution remarks rejected when resolving
    assert (
        client.patch(
            f"/api/v1/complaints/{complaint_id}/status",
            headers=staff_a_headers,
            json={"status": "Resolved", "resolution_remarks": "   "},
        ).status_code
        == 422
    )

    # Valid transition: In Progress -> Resolved
    res = client.patch(
        f"/api/v1/complaints/{complaint_id}/status",
        headers=staff_a_headers,
        json={"status": "Resolved", "resolution_remarks": "Replaced damaged HDMI cable."},
    )
    assert res.status_code == 200
    assert res.json()["status"] == "Resolved"
    assert res.json()["resolved_at"] is not None
    assert res.json()["resolution_remarks"] == "Replaced damaged HDMI cable."

    # Cannot reassign or revert Resolved complaint
    assert (
        client.post(
            f"/api/v1/complaints/{complaint_id}/assign",
            headers=admin_headers,
            json={"staff_id": seed_data["staff_b"].id},
        ).status_code
        == 409
    )
    assert (
        client.patch(
            f"/api/v1/complaints/{complaint_id}/status",
            headers=staff_a_headers,
            json={"status": "In Progress"},
        ).status_code
        == 400
    )

    # Verify dashboard stats across all 3 roles
    assert client.get("/api/v1/dashboard/student", headers=student_headers).json() == {
        "total": 1,
        "pending": 0,
        "assigned": 0,
        "in_progress": 0,
        "resolved": 1,
    }
    assert client.get("/api/v1/dashboard/staff", headers=staff_a_headers).json() == {
        "total_assigned": 1,
        "assigned": 0,
        "in_progress": 0,
        "resolved": 1,
    }
    admin_stats = client.get("/api/v1/dashboard/admin", headers=admin_headers).json()
    assert admin_stats["total"] == 1
    assert admin_stats["resolved"] == 1
    assert admin_stats["active_staff_count"] == 2
