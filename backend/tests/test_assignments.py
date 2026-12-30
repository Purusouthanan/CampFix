from tests.conftest import auth_headers


def test_assign_and_reassign_preserves_history(client, seed_data):
    student_headers = auth_headers(client, "studenta@campus.edu", "StudentPass123")
    admin_headers = auth_headers(client, "admin@campus.edu", "AdminPass123")
    staff_a_headers = auth_headers(client, "staffa@campus.edu", "StaffPass123")
    staff_b_headers = auth_headers(client, "staffb@campus.edu", "StaffPass123")

    complaint_id = client.post(
        "/api/v1/complaints",
        headers=student_headers,
        json={
            "title": "Faulty switchboard",
            "description": "Main board is unresponsive.",
            "category_id": seed_data["category"].id,
            "location_id": seed_data["location"].id,
        },
    ).json()["id"]

    # Non-staff user cannot be assigned
    bad_role = client.post(
        f"/api/v1/complaints/{complaint_id}/assign",
        headers=admin_headers,
        json={"staff_id": seed_data["student_b"].id},
    )
    assert bad_role.status_code == 400

    # Assign to Staff A -> Pending becomes Assigned
    assign_a = client.post(
        f"/api/v1/complaints/{complaint_id}/assign",
        headers=admin_headers,
        json={"staff_id": seed_data["staff_a"].id, "remarks": "Initial assignment"},
    )
    assert assign_a.status_code == 200
    assert assign_a.json()["status"] == "Assigned"
    assert assign_a.json()["assigned_staff"]["id"] == seed_data["staff_a"].id

    # Duplicate assignment to same active staff rejected
    dup = client.post(
        f"/api/v1/complaints/{complaint_id}/assign",
        headers=admin_headers,
        json={"staff_id": seed_data["staff_a"].id},
    )
    assert dup.status_code == 409

    # Reassign to Staff B -> preserves Staff A history row
    reassign = client.post(
        f"/api/v1/complaints/{complaint_id}/assign",
        headers=admin_headers,
        json={"staff_id": seed_data["staff_b"].id, "remarks": "Handover"},
    )
    assert reassign.status_code == 200
    assert reassign.json()["assigned_staff"]["id"] == seed_data["staff_b"].id

    # Staff A no longer sees active assignment; Staff B does
    assert client.get("/api/v1/assignments/me", headers=staff_a_headers).json() == []
    staff_b_list = client.get("/api/v1/assignments/me", headers=staff_b_headers).json()
    assert len(staff_b_list) == 1 and staff_b_list[0]["id"] == complaint_id

    # Assignment history has 2 records (1 inactive, 1 active)
    a_history = client.get(
        f"/api/v1/complaints/{complaint_id}/assignments", headers=admin_headers
    ).json()
    assert len(a_history) == 2
    assert sum(1 for row in a_history if row["is_active"]) == 1
