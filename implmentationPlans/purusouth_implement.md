# Member 1 Implementation Plan – Purusouthanan

| Field | Value |
| --- | --- |
| **Team Member** | **Purusouthanan** |
| **Role** | Backend Developer + Database Engineer + GitHub Repository Owner |
| **Branch** | `feature/backend` |
| **Owned Paths** | `backend/**` *(excluding `backend/Dockerfile` and `backend/.dockerignore`)*, GitHub repo settings & secrets |
| **Do NOT Modify Directly** | `frontend/**`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml`, `.github/workflows/**` |
| **Source of Truth** | [PRD.md](../docs/PRD.md) · [SYSTEM_ARCHITECTURE.md](../docs/SYSTEM_ARCHITECTURE.md) · [TEAM_INTEGRATION_PLAN.md](./TEAM_INTEGRATION_PLAN.md) |

> **Documentation Note**: This is a step-by-step execution guide. **Do not skip layering**: routes handle HTTP only, services hold business rules/transactions, repositories hold SQLAlchemy queries, models define tables, and schemas validate I/O.

---

## Pre-Work Setup (Repository Owner Duties)
1. Initialize the GitHub repository `CampusFix` and commit `docs/`.
2. Enable branch protection on `main` (require PR review, block force pushes).
3. Invite **Krithi** and **Mukundhan** as collaborators and share branch assignments.
4. Confirm Sections E & F of [TEAM_INTEGRATION_PLAN.md](./TEAM_INTEGRATION_PLAN.md) with both teammates before starting Phase 2.
5. *(Before Mukundhan's CI/CD phase)* Create a Docker Hub Access Token (read/write) and add GitHub Repository Secrets: `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN`. **Never share or commit your password or token.**

---

## Target Backend Directory Structure

```text
backend/
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── database.py
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py
│   │   ├── security.py
│   │   ├── dependencies.py
│   │   └── exceptions.py
│   ├── models/
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── category.py
│   │   ├── location.py
│   │   ├── complaint.py
│   │   ├── assignment.py
│   │   └── complaint_history.py
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── auth.py
│   │   ├── user.py
│   │   ├── reference.py
│   │   ├── complaint.py
│   │   ├── assignment.py
│   │   ├── history.py
│   │   └── dashboard.py
│   ├── repositories/
│   │   ├── __init__.py
│   │   ├── user_repo.py
│   │   ├── reference_repo.py
│   │   ├── complaint_repo.py
│   │   ├── assignment_repo.py
│   │   ├── history_repo.py
│   │   └── dashboard_repo.py
│   ├── services/
│   │   ├── __init__.py
│   │   ├── auth_service.py
│   │   ├── user_service.py
│   │   ├── reference_service.py
│   │   ├── complaint_service.py
│   │   ├── assignment_service.py
│   │   ├── status_service.py
│   │   └── dashboard_service.py
│   └── routes/
│       ├── __init__.py
│       ├── auth.py
│       ├── users.py
│       ├── reference.py
│       ├── complaints.py
│       ├── assignments.py
│       └── dashboard.py
├── alembic/
│   ├── env.py
│   └── versions/
├── tests/
│   ├── conftest.py
│   ├── test_auth.py
│   ├── test_complaints.py
│   ├── test_assignments.py
│   └── test_status_transitions.py
├── scripts/
│   └── seed.py
├── alembic.ini
├── requirements.txt
└── .env.example
```

---

## Phase 1: Backend Project Setup

1. **Objective**: Create a clean FastAPI skeleton with environment configuration, PostgreSQL connectivity, CORS middleware, and a `/health` endpoint.
2. **Exact Implementation Tasks**:
   - Create `feature/backend` branch from `main`.
   - Create the folder structure under `backend/app/`.
   - Create a Python virtual environment (`python -m venv backend/.venv`) and activate it.
   - Define core dependencies in `requirements.txt`: `fastapi`, `uvicorn[standard]`, `sqlalchemy`, `psycopg2-binary`, `alembic`, `pydantic`, `pydantic-settings`, `email-validator`, `python-jose[cryptography]` (or `pyjwt`), `bcrypt` (or `passlib[bcrypt]`), `pytest`, `httpx`.
   - Implement `app/core/config.py` using Pydantic `BaseSettings` reading `DATABASE_URL`, `JWT_SECRET_KEY`, `JWT_ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `CORS_ORIGINS`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`.
   - Implement `app/database.py` with SQLAlchemy `engine`, `SessionLocal`, `Base`, and `get_db()` yielding and closing a session cleanly.
   - Implement `app/main.py` initializing FastAPI (`title="CampusFix API"`, `version="1.0.0"`), registering `CORSMiddleware`, and defining `GET /health` returning `{"status": "ok"}`.
   - Create `backend/.env.example` with placeholder values (no real secrets).
3. **Files to Create**: `backend/app/main.py`, `backend/app/database.py`, `backend/app/core/config.py`, `backend/app/core/exceptions.py`, `backend/requirements.txt`, `backend/.env.example`, `__init__.py` files.
4. **Dependencies**: Local Python 3.11+ and a running local PostgreSQL instance (or Mukundhan's `db` container once available).
5. **Expected Output**: Starting `uvicorn app.main:app --reload` serves `GET /health` (`200 OK`) and Swagger UI at `/docs`.
6. **Testing Procedure**: Run `curl http://localhost:8000/health` and open `http://localhost:8000/docs` in a browser. Verify missing `.env` variables raise a clear config error.
7. **Definition of Done**:
   - Clean layered folders exist.
   - App boots without errors and connects to PostgreSQL.
   - `backend/.env.example` committed; `.env` is ignored by `.gitignore`.
8. **Git Commit Milestone**: `feat(backend): scaffold layered FastAPI project and config`

---

## Phase 2: Database Design & Migrations

1. **Objective**: Implement all six PostgreSQL entities in SQLAlchemy, enforce constraints/indexes, configure Alembic migrations, and create an idempotent seed script.
2. **Exact Implementation Tasks**:
   - Create ORM models matching [SYSTEM_ARCHITECTURE.md](../docs/SYSTEM_ARCHITECTURE.md) Section 5:
     - `User` (`users`): PK `id`, unique indexed `email`, `password_hash`, `role` CHECK (`student_faculty`, `admin`, `maintenance_staff`), `department`, `is_active`, timestamps.
     - `Category` (`categories`): PK `id`, unique `name`, `description`, `is_active`.
     - `Location` (`locations`): PK `id`, `building`, `floor`, `room_number`, `is_active`, unique composite `(building, floor, room_number)`.
     - `Complaint` (`complaints`): PK `id`, `title`, `description`, `status` CHECK (`Pending`, `Assigned`, `In Progress`, `Resolved`), `priority` CHECK (`Low`, `Medium`, `High`, `Critical`), `resolution_remarks`, FKs `created_by`, `category_id`, `location_id`, `resolved_at`, timestamps, indexes on `status`, `priority`, `created_by`.
     - `Assignment` (`assignments`): PK `id`, FKs `complaint_id`, `staff_id`, `assigned_by`, `is_active`, `assigned_at`, `unassigned_at`, **partial unique index** `WHERE is_active = true` on `complaint_id` (enforces max one active assignment while preserving reassignment history).
     - `ComplaintHistory` (`complaint_history`): PK `id`, FKs `complaint_id`, `changed_by`, `old_status`, `new_status`, `action_type`, `remarks`, `created_at`.
   - Import all models in `app/models/__init__.py` so Alembic detects them automatically.
   - Initialize Alembic (`alembic init alembic`), point `alembic/env.py` to `settings.DATABASE_URL` and `Base.metadata`.
   - Generate and inspect the initial migration (`alembic revision --autogenerate -m "initial schema"`). Verify partial unique index and CHECK constraints are included.
   - Apply migration (`alembic upgrade head`).
   - Create `scripts/seed.py` (idempotent) to insert:
     - Initial Admin account from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
     - Default categories (`Electrical`, `Plumbing`, `Furniture`, `Equipment`, `Network`).
     - Sample campus locations (e.g., Block A / Floor 1 / Room 101, Lab 1, etc.).
3. **Files to Create**: `app/models/*.py`, `alembic.ini`, `alembic/env.py`, `alembic/versions/*_initial_schema.py`, `scripts/seed.py`.
4. **Dependencies**: Phase 1 + running PostgreSQL database.
5. **Expected Output**: All 6 tables, FKs, CHECK constraints, and indexes exist in PostgreSQL; running `seed.py` twice produces no duplicate rows.
6. **Testing Procedure**: Run `alembic upgrade head`, inspect tables via `psql \dt` and `\d assignments`, run `python -m scripts.seed` twice and confirm row counts are unchanged.
7. **Definition of Done**:
   - Fresh database migrates cleanly with `alembic upgrade head`.
   - Reassignment history is supported by schema without overwriting old rows.
   - Seed script creates Admin + categories + locations idempotently.
   - **Checkpoint CP-1 ready.**
8. **Git Commit Milestone**: `feat(db): add SQLAlchemy models, Alembic migration, and seed script`

---

## Phase 3: Authentication & Authorization

1. **Objective**: Implement secure password hashing, registration, login with JWT tokens, current user resolution, and reusable RBAC dependencies.
2. **Exact Implementation Tasks**:
   - Implement `app/core/security.py`: `hash_password()`, `verify_password()`, `create_access_token()`, `decode_access_token()` (HS256, `exp` claim, `sub` user ID, `role`).
   - Implement `app/core/dependencies.py`:
     - `get_current_user(token, db)`: parses Bearer token, validates signature/expiry, fetches user, rejects missing/expired (`401`) or deactivated (`403`) users.
     - `require_roles(*roles)`: returns a dependency checking `current_user.role in roles`, otherwise raising `403 Forbidden`.
   - Implement Pydantic schemas in `app/schemas/auth.py` and `app/schemas/user.py` (never expose `password_hash`).
   - Implement `app/repositories/user_repo.py` (`get_by_id`, `get_by_email`, `create_user`, `list_users`, `update_active_status`).
   - Implement `app/services/auth_service.py`:
     - `register_student_faculty`: rejects duplicate email (`409`), hashes password, **forces** role `student_faculty`.
     - `authenticate_user`: checks email + password hash (`401` on mismatch), rejects inactive user (`403`), returns JWT + user object.
   - Implement `app/routes/auth.py`: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`.
   - Also implement Admin user/staff management endpoints in `user_service.py` & `routes/users.py`: `GET /api/v1/users`, `GET /api/v1/users/staff`, `POST /api/v1/users/staff` (forces role `maintenance_staff`), `PATCH /api/v1/users/{id}/status` (prevents admin self-deactivation).
   - Register routers in `app/main.py`.
3. **Files to Create**: `core/security.py`, `core/dependencies.py`, `schemas/auth.py`, `schemas/user.py`, `repositories/user_repo.py`, `services/auth_service.py`, `services/user_service.py`, `routes/auth.py`, `routes/users.py`.
4. **Dependencies**: Phase 2 (`users` table and seeded Admin).
5. **Expected Output**: Users can register/login via Swagger; Authorize button accepts Bearer token; admin can create/deactivate staff accounts.
6. **Testing Procedure**:
   - Register a new student (`201`), try same email again (`409`), verify role forced to `student_faculty` even if payload sends `"role": "admin"`.
   - Login with valid/invalid password (`200` / `401`).
   - Call `/auth/me` with and without token (`200` / `401`).
   - Try calling `/api/v1/users` as student (`403`) vs admin (`200`).
7. **Definition of Done**:
   - Passwords stored as `bcrypt` hashes only.
   - JWT expiration, invalid token, and inactive user cases handled.
   - Admin staff management endpoints work end-to-end.
   - **Checkpoint CP-2 ready.**
8. **Git Commit Milestone**: `feat(auth): implement JWT authentication, RBAC, and staff management`

---

## Phase 4: Complaint Management & Reference Data

1. **Objective**: Implement category/location lookups, complaint creation, scoped listing, combined filtering, detail retrieval, and admin priority management.
2. **Exact Implementation Tasks**:
   - Create `schemas/reference.py`, `repositories/reference_repo.py`, `services/reference_service.py`, `routes/reference.py` for `GET /api/v1/categories` and `GET /api/v1/locations`.
   - Create `schemas/complaint.py` with enums matching the contract (`Pending`, `Assigned`, `In Progress`, `Resolved`; `Low`, `Medium`, `High`, `Critical`), `ComplaintCreate`, `ComplaintPriorityUpdate`, `ComplaintResponse`, and `ComplaintDetailResponse`.
   - Create `repositories/complaint_repo.py` with eager loading (`joinedload`) for reporter, category, location, and active assignment staff; implement dynamic `AND` filtering for `status`, `priority`, `category_id`, `location_id`, and `search` (case-insensitive title/description match).
   - Create `repositories/history_repo.py` for appending and listing `ComplaintHistory` records ordered chronologically.
   - Create `services/complaint_service.py`:
     - `create_complaint`: verifies active `category_id` & `location_id` (`404` if missing), sets `status="Pending"`, `priority="Medium"`, `created_by=current_user.id`, inserts initial `ComplaintHistory` row (`action_type="CREATED"`, `old_status=None`, `new_status="Pending"`) inside **one DB transaction**.
     - `get_complaint_detail`: enforces record-level access (Admin = any, Student = `created_by == user.id`, Staff = active `assignment.staff_id == user.id`; else `403`).
     - `update_priority`: Admin-only, updates priority and logs `PRIORITY_CHANGE` in history atomically.
   - Create `routes/complaints.py`: `POST /api/v1/complaints`, `GET /api/v1/complaints/me`, `GET /api/v1/complaints`, `GET /api/v1/complaints/{id}`, `PATCH /api/v1/complaints/{id}/priority`.
3. **Files to Create**: `schemas/reference.py`, `schemas/complaint.py`, `schemas/history.py`, `repositories/reference_repo.py`, `repositories/complaint_repo.py`, `repositories/history_repo.py`, `services/reference_service.py`, `services/complaint_service.py`, `routes/reference.py`, `routes/complaints.py`.
4. **Dependencies**: Phase 3 (Auth + RBAC).
5. **Expected Output**: Students create and filter their own complaints; Admins view/filter all and adjust priority.
6. **Testing Procedure**: Test complaint creation (`201`), invalid category (`404`), Student A trying to view Student B's complaint (`403`), combined query filters, and history row creation.
7. **Definition of Done**:
   - All complaint endpoints match [TEAM_INTEGRATION_PLAN.md](./TEAM_INTEGRATION_PLAN.md) Section E.
   - Atomic transaction ensures every complaint has a `CREATED` history entry.
8. **Git Commit Milestone**: `feat(complaints): add reference data, complaint CRUD, filters, and priority API`

---

## Phase 5: Assignment & Reassignment Management

1. **Objective**: Implement Admin staff assignment, reassignment with full preserved history, and Staff active task listing.
2. **Exact Implementation Tasks**:
   - Create `schemas/assignment.py` (`AssignStaffRequest`, `AssignmentHistoryResponse`).
   - Create `repositories/assignment_repo.py` (`get_active_by_complaint`, `create_assignment`, `deactivate_assignment`, `list_by_complaint`, `list_active_complaints_for_staff`).
   - Create `services/assignment_service.py`:
     - Verify complaint exists (`404`) and is not `Resolved` (`409`).
     - Verify target `staff_id` exists (`404`), has `role == "maintenance_staff"` and `is_active == True` (`400`).
     - Check existing active assignment:
       - If same `staff_id` is already active → raise `409 Conflict`.
       - If different `staff_id` is active → set `is_active=False`, `unassigned_at=now()`, insert new active row, log `REASSIGNED` in `complaint_history` *(keep complaint status unchanged or follow team's approved rule)*.
       - If no active assignment (`Pending`) → insert active row, transition `status` to `Assigned`, log `ASSIGNED` in `complaint_history`.
     - Commit atomically with rollback on error.
   - Create `routes/assignments.py`: `POST /api/v1/complaints/{id}/assign` (`admin`), `GET /api/v1/assignments/me` (`maintenance_staff`), `GET /api/v1/complaints/{id}/assignments` (`admin`).
3. **Files to Create**: `schemas/assignment.py`, `repositories/assignment_repo.py`, `services/assignment_service.py`, `routes/assignments.py`.
4. **Dependencies**: Phase 3 & Phase 4.
5. **Expected Output**: Admin assigns/reassigns staff; Staff sees only their **currently active** complaints.
6. **Testing Procedure**: Assign `Pending` complaint (status → `Assigned`), reassign to Staff B (verify Staff A's row is `is_active=false`, Staff A no longer sees it under `/assignments/me`, Staff B does), try assigning resolved complaint (`409`), try assigning student user (`400`).
7. **Definition of Done**:
   - Partial unique index never violated.
   - Previous assignment rows are never deleted or overwritten.
8. **Git Commit Milestone**: `feat(assignments): implement staff assignment and reassignment history`

---

## Phase 6: Status Lifecycle & History Management

1. **Objective**: Enforce allowed complaint status transitions, require resolution remarks on resolve, and expose chronological audit history.
2. **Exact Implementation Tasks**:
   - Create `services/status_service.py` with explicit transition map:
     - `"Assigned": ["In Progress"]`
     - `"In Progress": ["Resolved"]`
     - All other transitions (including any change from `"Pending"` or `"Resolved"`) → reject with `400 Bad Request`.
   - Verify caller is the **currently active** assigned staff member (`403` otherwise).
   - When transitioning to `"Resolved"`: require non-empty `resolution_remarks` (`422` if blank), save remarks, set `resolved_at = utcnow()`.
   - Append `STATUS_CHANGE` entry to `complaint_history` inside the same transaction.
   - Add `update_remarks` method for assigned staff to update remarks while `In Progress` or `Resolved` (logs `REMARKS_UPDATED`).
   - Add routes in `routes/complaints.py`: `PATCH /api/v1/complaints/{id}/status`, `PATCH /api/v1/complaints/{id}/remarks`, `GET /api/v1/complaints/{id}/history` (owner, active assigned staff, or admin).
3. **Files to Create / Update**: `services/status_service.py`, updates to `routes/complaints.py` and `schemas/complaint.py`.
4. **Dependencies**: Phase 4 & Phase 5.
5. **Expected Output**: Full lifecycle `Pending` → `Assigned` → `In Progress` → `Resolved` works with strict enforcement and complete history log.
6. **Testing Procedure**: Verify every invalid jump (`Pending→In Progress`, `Pending→Resolved`, `Assigned→Resolved`, `Resolved→In Progress`), missing remarks on resolve (`422`), and wrong staff (`403`).
7. **Definition of Done**:
   - Backend strictly enforces PRD Section 9 transition rules.
   - Every transition appears in `/history` with actor name and timestamp.
8. **Git Commit Milestone**: `feat(status): enforce complaint lifecycle transitions and audit history`

---

## Phase 7: Dashboard Statistics APIs

1. **Objective**: Provide fast aggregated count endpoints for Student, Admin, and Staff dashboards.
2. **Exact Implementation Tasks**:
   - Create `schemas/dashboard.py` (`StudentDashboardStats`, `AdminDashboardStats`, `StaffDashboardStats`).
   - Create `repositories/dashboard_repo.py` using SQL `COUNT` / `GROUP BY` queries (avoid loading all rows into Python).
   - Create `services/dashboard_service.py` ensuring zero counts (`0`) are explicitly returned for statuses/priorities with no rows.
   - Create `routes/dashboard.py`:
     - `GET /api/v1/dashboard/student` (`student_faculty`)
     - `GET /api/v1/dashboard/admin` (`admin`)
     - `GET /api/v1/dashboard/staff` (`maintenance_staff`)
3. **Files to Create**: `schemas/dashboard.py`, `repositories/dashboard_repo.py`, `services/dashboard_service.py`, `routes/dashboard.py`.
4. **Dependencies**: Phases 4–6.
5. **Expected Output**: Accurate JSON statistics matching live PostgreSQL records.
6. **Testing Procedure**: Submit, assign, progress, and resolve complaints; confirm each role's dashboard numbers update accurately.
7. **Definition of Done**:
   - All three dashboard endpoints match [TEAM_INTEGRATION_PLAN.md](./TEAM_INTEGRATION_PLAN.md) Section E.4.
   - **Checkpoint CP-3 ready** (backend feature-complete for frontend integration!).
8. **Git Commit Milestone**: `feat(dashboard): add role-based aggregated statistics endpoints`

---

## Phase 8: Backend Automated Testing

1. **Objective**: Build a reliable `pytest` suite covering auth, RBAC, complaints, assignments, status transitions, and DB persistence so GitHub Actions can verify the backend automatically.
2. **Exact Implementation Tasks**:
   - Create `tests/conftest.py` with isolated test DB session (using test PostgreSQL DB or transaction rollback per test) and FastAPI `TestClient`.
   - `tests/test_auth.py`: registration, duplicate email (`409`), role escalation prevention, login (`200`/`401`), `/me` (`200`/`401`), inactive user login (`403`).
   - `tests/test_complaints.py`: creation (`201`), invalid category/location (`404`), owner-only visibility (`403`), filters, admin priority update.
   - `tests/test_assignments.py`: admin assign (`Pending`→`Assigned`), reassign preserves old row, same staff (`409`), resolved complaint (`409`), non-staff target (`400`), staff `/assignments/me` isolation.
   - `tests/test_status_transitions.py`: valid transitions (`Assigned`→`In Progress`→`Resolved`), missing remarks (`422`), invalid jumps (`400`), wrong staff (`403`), history completeness.
3. **Files to Create**: `tests/conftest.py`, `tests/test_auth.py`, `tests/test_complaints.py`, `tests/test_assignments.py`, `tests/test_status_transitions.py`.
4. **Dependencies**: Phases 1–7.
5. **Expected Output**: `pytest -v` passes 100% locally.
6. **Testing Procedure**: Run `pytest -v` inside `backend/` with activated virtual environment.
7. **Definition of Done**:
   - All critical PRD business rules and error codes covered by automated tests.
   - Tests run cleanly without manual intervention (ready for Mukundhan's GitHub Actions step).
8. **Git Commit Milestone**: `test(backend): add pytest suite for auth, RBAC, complaints, and lifecycle`

---

## Phase 9: Backend Delivery & Integration Handoff

1. **Objective**: Finalize documentation, verify clean configuration files, merge `feature/backend` into `main`, and support Krithi & Mukundhan.
2. **Exact Implementation Tasks**:
   - Verify `backend/requirements.txt` contains exact needed packages (no stray dev packages).
   - Verify `backend/.env.example` lists every env var read by `app/core/config.py` (with placeholder values only).
   - Verify OpenAPI/Swagger (`/docs`) shows accurate descriptions, tags, and status codes.
   - Add concise backend setup/migration/seed/test instructions to `backend/README.md` (or coordinate with root `README.md`).
   - Open PR `feature/backend` → `main`, confirm tests pass, and merge.
   - Notify **Krithi** (API live for Phase 9 integration) and **Mukundhan** (stable startup command & `requirements.txt` for Dockerfile).
3. **Files to Create / Update**: Finalized `backend/requirements.txt`, `backend/.env.example`, `backend/README.md`.
4. **Dependencies**: Phases 1–8.
5. **Expected Output**: Clean `feature/backend` merged into `main`.
6. **Testing Procedure**: Fresh clone test: install `requirements.txt`, run `alembic upgrade head`, run `seed.py`, run `pytest -v`, start `uvicorn app.main:app`.
7. **Definition of Done**:
   - Zero hardcoded secrets in repo.
   - Swagger UI documents every endpoint in the shared API contract.
   - `feature/backend` merged into `main`.
8. **Git Commit Milestone**: `chore(backend): finalize requirements, env template, and backend docs`

---

## Features Required Before Frontend Live Integration
Krithi can build UI screens with mock data anytime, but **live API integration** (Krithi Phase 9) requires Purusouthanan to finish **Phases 1–7** (through Dashboard APIs) and merge them to `main` (or run them locally on `http://localhost:8000`).
