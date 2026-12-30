from tests.conftest import auth_headers


def test_create_filter_and_isolation(client, seed_data):
    student_a_headers = auth_headers(client, "studenta@campus.edu", "StudentPass123")
    student_b_headers = auth_headers(client, "studentb@campus.edu", "StudentPass123")
    admin_headers = auth_headers(client, "admin@campus.edu", "AdminPass123")

    # Student A creates a complaint
    create_resp = client.post(
        "/api/v1/complaints",
        headers=student_a_headers,
        json={
            "title": "Broken fan in 204",
            "description": "Ceiling fan wobbles loudly and sparks.",
            "category_id": seed_data["category"].id,
            "location_id": seed_data["location"].id,
        },
    )
    assert create_resp.status_code == 201
    complaint = create_resp.json()
    assert complaint["status"] == "Pending"
    assert complaint["priority"] == "Medium"
    complaint_id = complaint["id"]

    # Invalid category rejected
    bad_cat = client.post(
        "/api/v1/complaints",
        headers=student_a_headers,
        json={
            "title": "Bad ref",
            "description": "Category does not exist.",
            "category_id": 9999,
            "location_id": seed_data["location"].id,
        },
    )
    assert bad_cat.status_code == 404

    # Student B cannot view Student A's complaint
    assert (
        client.get(f"/api/v1/complaints/{complaint_id}", headers=student_b_headers).status_code
        == 403
    )
    assert client.get("/api/v1/complaints/me", headers=student_b_headers).json() == []

    # Student cannot list all complaints
    assert client.get("/api/v1/complaints", headers=student_a_headers).status_code == 403

    # Admin updates priority and sees history
    prio_resp = client.patch(
        f"/api/v1/complaints/{complaint_id}/priority",
        headers=admin_headers,
        json={"priority": "Critical", "remarks": "Safety hazard"},
    )
    assert prio_resp.status_code == 200
    assert prio_resp.json()["priority"] == "Critical"

    # Combined filters work
    filtered = client.get(
        "/api/v1/complaints?status=Pending&priority=Critical&search=fan",
        headers=admin_headers,
    )
    assert filtered.status_code == 200
    assert len(filtered.json()) == 1

    # History contains CREATED + PRIORITY_CHANGE
    history = client.get(f"/api/v1/complaints/{complaint_id}/history", headers=student_a_headers)
    assert history.status_code == 200
    assert [h["action_type"] for h in history.json()] == ["CREATED", "PRIORITY_CHANGE"]
