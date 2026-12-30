# CampusFix – Team Integration Plan & Shared Engineering Contract

| Field | Value |
| --- | --- |
| **Project Name** | CampusFix – Campus Maintenance Management System |
| **Document Purpose** | Single shared agreement governing repository layout, file ownership, Git workflow, API contract, Docker contract, integration sequence, and merge conflict prevention. |
| **Status** | Proposed – Pending Approval by All Three Team Members |
| **Team Members** | **Purusouthanan** (Backend, Database, Repo Owner) · **Krithi** (Frontend) · **Mukundhan** (DevOps & Containerization) |
| **Source of Truth** | [PRD.md](../docs/PRD.md) · [SYSTEM_ARCHITECTURE.md](../docs/SYSTEM_ARCHITECTURE.md) |
| **Individual Plans** | [purusouth_implement.md](./purusouth_implement.md) · [krithi_implement.md](./krithi_implement.md) · [mukundhan_implement.md](./mukundhan_implement.md) |

---

## A. Repository Structure

All three members work inside a single monorepo named `CampusFix/`:

```text
CampusFix/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── repositories/
│   │   ├── services/
│   │   └── routes/
│   ├── alembic/
│   ├── tests/
│   ├── alembic.ini
│   ├── requirements.txt
│   ├── .env.example
│   ├── .dockerignore          (owned by Mukundhan)
│   └── Dockerfile             (owned by Mukundhan)
│
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── student-dashboard.html
│   ├── admin-dashboard.html
│   ├── staff-dashboard.html
│   ├── complaint-detail.html
│   ├── css/
│   ├── js/
│   ├── assets/
│   ├── nginx.conf             (owned by Mukundhan)
│   ├── .dockerignore          (owned by Mukundhan)
│   └── Dockerfile             (owned by Mukundhan)
│
├── docs/
│   ├── PRD.md
│   └── SYSTEM_ARCHITECTURE.md
│
├── implmentationPlans/
│   ├── purusouth_implement.md
│   ├── krithi_implement.md
│   ├── mukundhan_implement.md
│   └── TEAM_INTEGRATION_PLAN.md
│
├── .github/
│   └── workflows/
│       └── ci-cd.yml          (owned by Mukundhan)
│
├── .env.example               (shared Compose env template – coordinate changes)
├── docker-compose.yml         (owned by Mukundhan)
├── .gitignore                 (shared – coordinate changes)
└── README.md                  (shared – coordinate changes)
```

> **Dockerfile Placement Note**: Keeping `backend/Dockerfile` and `frontend/Dockerfile` inside their respective service folders makes build contexts clean and small (`./backend` and `./frontend`). `frontend/nginx.conf` and `.dockerignore` files sit next to the Dockerfiles so Mukundhan can configure builds cleanly without touching application source code.

---

## B. File Ownership Matrix

Strict file ownership prevents merge conflicts and accidental breakage.

| Path / Pattern | Primary Owner | May Edit Without Prior Notice? | Notes |
| --- | --- | :---: | --- |
| `backend/**` *(except `Dockerfile`, `.dockerignore`)* | **Purusouthanan** | Purusouthanan only | FastAPI app, ORM models, Alembic migrations, schemas, services, repos, routes, tests, `requirements.txt`, `backend/.env.example`. |
| `frontend/**` *(except `Dockerfile`, `nginx.conf`, `.dockerignore`)* | **Krithi** | Krithi only | HTML pages, CSS styles, vanilla JS modules, UI assets, mock data during development. |
| `backend/Dockerfile`, `backend/.dockerignore` | **Mukundhan** | Mukundhan only | Must match `requirements.txt` and `uvicorn app.main:app` entrypoint agreed with Purusouthanan. |
| `frontend/Dockerfile`, `frontend/nginx.conf`, `frontend/.dockerignore` | **Mukundhan** | Mukundhan only | Must serve Krithi's static HTML/CSS/JS entrypoint (`index.html`) correctly. |
| `docker-compose.yml`, `.github/workflows/**`, deployment docs | **Mukundhan** | Mukundhan only | Uses shared Docker contract values in Section F. |
| `.gitignore`, `README.md`, `.env.example`, `docs/**`, `implmentationPlans/**` | **Shared (Purusouthanan reviews)** | No – PR + notification required | Coordinate before editing to avoid root-level conflicts. |

**Repository Owner & Final Reviewer**: **Purusouthanan** owns the GitHub repository, manages branch protection rules, configures Docker Hub secrets (`DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`), and reviews/merges final integration PRs.

---

## C. Git Branching Strategy

CampusFix uses **one protected integration branch** and **three dedicated member branches**:

| Branch | Owner | Purpose |
| --- | --- | --- |
| `main` | Repository Owner (Purusouthanan) | Protected, always-working integration branch. **No direct pushes.** |
| `feature/backend` | Purusouthanan | All backend, database, migration, and backend test commits. |
| `feature/frontend` | Krithi | All HTML, CSS, JavaScript, and frontend integration commits. |
| `feature/docker-cicd` | Mukundhan | All Dockerfiles, Nginx config, Docker Compose, and GitHub Actions commits. |

### Standard Git Workflow Commands (All Members)

**1. Clone the repository (first time only):**
```bash
git clone https://github.com/<REPO_OWNER>/CampusFix.git
cd CampusFix
```

**2. Create or switch to your assigned branch:**
```bash
# Purusouthanan:
git checkout -b feature/backend   # use `git checkout feature/backend` after first creation

# Krithi:
git checkout -b feature/frontend

# Mukundhan:
git checkout -b feature/docker-cicd
```

**3. Pull latest `main` changes before starting each work session:**
```bash
git checkout main
git pull origin main
git checkout <your-branch>
git merge main
```

**4. Stage, commit, and push logical changes:**
```bash
git status
git add <specific-files>
git commit -m "feat(scope): short clear description"
git push -u origin <your-branch>
```

**5. Create a Pull Request (PR):**
- Open a PR on GitHub: **base:** `main` ← **compare:** `<your-branch>`.
- Add a brief summary of what changed and how you tested it.
- Request review from **at least one teammate** (Purusouthanan gives final approval for integration PRs).
- Wait for any GitHub Actions CI checks to pass before merging.

**6. Synchronize after another member merges to `main`:**
```bash
git checkout main
git pull origin main
git checkout <your-branch>
git merge main
```

**7. Resolving merge conflicts (if Git reports a conflict):**
1. Run `git status` to see conflicted files.
2. Open each conflicted file and inspect `<<<<<<<`, `=======`, `>>>>>>>` markers.
3. Keep the intended combined code (coordinate with the teammate who owns that file before choosing).
4. Re-test locally (backend tests, UI check, or `docker compose config`).
5. Run `git add <resolved-file>` and `git commit -m "chore: resolve merge conflict with main"`.
6. Push your updated branch: `git push origin <your-branch>`.

---

## D. Integration Sequence

```mermaid
flowchart TD
    S1["1. Purusouthanan creates repo & shared structure"] --> S2["2. Team approves PRD, Architecture & Contracts"]
    S2 --> S3["3. Purusouthanan builds DB foundation & API contract"]
    S3 --> S4["4. Krithi builds UI using mock data & API contract"]
    S3 --> S5["5. Mukundhan prepares Dockerfiles & Compose skeleton"]
    S4 --> S6["6. Purusouthanan merges backend into main"]
    S5 --> S6
    S6 --> S7["7. Krithi integrates live APIs & merges frontend"]
    S7 --> S8["8. Mukundhan finalizes Compose, Nginx proxy & CI/CD"]
    S8 --> S9["9. All 3 members run end-to-end testing"]
    S9 --> S10["10. Final release & project demonstration"]
```

> **Parallel Work Rule**: Steps 4 and 5 happen **in parallel** with backend implementation using the frozen contracts below. However, final live container integration (Step 8) waits until backend routes and frontend API calls are merged and stable on `main`.

---

## E. Shared API Contract (Backend ↔ Frontend)

> **Status**: Proposed baseline matching [SYSTEM_ARCHITECTURE.md](../docs/SYSTEM_ARCHITECTURE.md). Must be formally approved by **Purusouthanan** and **Krithi** before Phase 3/Phase 9 coding begins. Neither side may rename fields or invent endpoints independently.

### E.1 Global Conventions
- **API Base Path**: `/api/v1`
  - Standalone local dev (no Docker/Nginx): `http://localhost:8000/api/v1`
  - Docker Compose with Nginx reverse proxy *(recommended)*: `/api/v1` (same origin as `http://localhost:80`, proxied to `http://backend:8000/api/v1`)
  - *Fallback if direct browser-to-backend is chosen*: `http://localhost:8000/api/v1` (requires CORS allow-origin for frontend host)
- **Content-Type**: `application/json` (for all request and response bodies)
- **Authentication Header**: `Authorization: Bearer <access_token>` (on every protected endpoint)
- **Date/Time Format**: ISO-8601 UTC string (e.g., `"2026-12-30T14:30:00Z"`)
- **Naming Convention**: `snake_case` for all JSON keys and query parameters.

### E.2 Canonical Enum Values

| Enum | Exact Allowed String Values (Case-Sensitive) |
| --- | --- |
| **User Roles** | `"student_faculty"`, `"admin"`, `"maintenance_staff"` |
| **Complaint Status** | `"Pending"`, `"Assigned"`, `"In Progress"`, `"Resolved"` |
| **Complaint Priority** | `"Low"`, `"Medium"`, `"High"`, `"Critical"` |
| **History Action Type** | `"CREATED"`, `"ASSIGNED"`, `"REASSIGNED"`, `"STATUS_CHANGE"`, `"PRIORITY_CHANGE"`, `"REMARKS_UPDATED"` |

### E.3 Standard Error Response Format
All `4xx` / `5xx` errors (except FastAPI's built-in `422` validation array, or normalized via exception handler) return JSON with a readable `detail` field:

```json
{
  "detail": "Invalid status transition from Pending to Resolved."
}
```

### E.4 Complete Endpoint Contract Table

| Module | Method | Endpoint Path | Auth / Role | Request Body / Query Params | Success Response |
| --- | --- | --- | --- | --- | --- |
| Health | `GET` | `/health` *(no `/api/v1` prefix)* | Public | — | `200` `{"status": "ok"}` |
| Auth | `POST` | `/api/v1/auth/register` | Public | `{full_name, email, password, department?}` | `201` User object |
| Auth | `POST` | `/api/v1/auth/login` | Public | `{email, password}` | `200` `{access_token, token_type: "bearer", user}` |
| Auth | `GET` | `/api/v1/auth/me` | Any Auth | — | `200` User object |
| Ref Data | `GET` | `/api/v1/categories` | Any Auth | — | `200` `[{id, name, description, is_active}]` |
| Ref Data | `GET` | `/api/v1/locations` | Any Auth | — | `200` `[{id, building, floor, room_number, is_active}]` |
| Complaints | `POST` | `/api/v1/complaints` | `student_faculty` | `{title, description, category_id, location_id}` | `201` Complaint object |
| Complaints | `GET` | `/api/v1/complaints/me` | `student_faculty` | `?status&priority&category_id&location_id&search` | `200` `[Complaint object]` |
| Complaints | `GET` | `/api/v1/complaints` | `admin` | `?status&priority&category_id&location_id&search` | `200` `[Complaint object]` |
| Complaints | `GET` | `/api/v1/complaints/{id}` | Owner, Assigned Staff, `admin` | — | `200` Complaint detail object |
| Priority | `PATCH` | `/api/v1/complaints/{id}/priority` | `admin` | `{priority, remarks?}` | `200` Complaint object |
| Assign | `POST` | `/api/v1/complaints/{id}/assign` | `admin` | `{staff_id, remarks?}` | `200` Complaint detail object |
| Assign | `GET` | `/api/v1/assignments/me` | `maintenance_staff` | `?status&priority&category_id&location_id` | `200` `[Complaint object]` |
| Assign | `GET` | `/api/v1/complaints/{id}/assignments` | `admin` | — | `200` `[Assignment history object]` |
| Status | `PATCH` | `/api/v1/complaints/{id}/status` | Assigned `maintenance_staff` | `{status, resolution_remarks?}` | `200` Complaint detail object |
| Remarks | `PATCH` | `/api/v1/complaints/{id}/remarks` | Assigned `maintenance_staff` | `{resolution_remarks}` | `200` Complaint detail object |
| History | `GET` | `/api/v1/complaints/{id}/history` | Owner, Assigned Staff, `admin` | — | `200` `[History object]` |
| Users | `GET` | `/api/v1/users` | `admin` | `?role` | `200` `[User object]` |
| Users | `GET` | `/api/v1/users/staff` | `admin` | `?is_active` | `200` `[User object]` |
| Users | `POST` | `/api/v1/users/staff` | `admin` | `{full_name, email, password, department?}` | `201` User object |
| Users | `PATCH` | `/api/v1/users/{id}/status` | `admin` | `{is_active: boolean}` | `200` User object |
| Dashboard | `GET` | `/api/v1/dashboard/student` | `student_faculty` | — | `200` `{total, pending, assigned, in_progress, resolved}` |
| Dashboard | `GET` | `/api/v1/dashboard/admin` | `admin` | — | `200` `{total, pending, assigned, in_progress, resolved, by_priority, active_staff_count}` |
| Dashboard | `GET` | `/api/v1/dashboard/staff` | `maintenance_staff` | — | `200` `{total_assigned, assigned, in_progress, resolved}` |

### E.5 Core JSON Response Shapes

**User object (never includes `password_hash`):**
```json
{
  "id": 12,
  "full_name": "Ananya Sharma",
  "email": "ananya.sharma@college.edu",
  "role": "student_faculty",
  "department": "Computer Science",
  "is_active": true,
  "created_at": "2026-12-30T10:00:00Z"
}
```

**Complaint detail object:**
```json
{
  "id": 42,
  "title": "Projector not turning on",
  "description": "The ceiling projector in Room 204 shows no power light.",
  "status": "Assigned",
  "priority": "High",
  "resolution_remarks": null,
  "created_by": { "id": 12, "full_name": "Ananya Sharma", "email": "ananya.sharma@college.edu" },
  "category": { "id": 1, "name": "Equipment" },
  "location": { "id": 5, "building": "Block A", "floor": "Floor 2", "room_number": "Room 204" },
  "assigned_staff": { "id": 7, "full_name": "Ramesh Kumar", "email": "ramesh.k@college.edu" },
  "resolved_at": null,
  "created_at": "2026-12-30T10:15:00Z",
  "updated_at": "2026-12-30T11:00:00Z"
}
```

---

## F. Shared Docker Contract (All Members)

| Parameter | Agreed Value | Notes |
| --- | --- | --- |
| **Compose Services** | `frontend`, `backend` | **Exactly two** application services using published Docker Hub images (no `db` service, no PostgreSQL container/volume) |
| **Docker Network** | `campusfix-net` | Bridge network connecting `frontend` and `backend` |
| **Database Hostname (inside Docker)** | `host.docker.internal` | Connects to PostgreSQL installed on the **Windows host** (`host.docker.internal:5432`). **Never** use `localhost` or `127.0.0.1` inside the container |
| **Database Name** | `campusfix` | Existing PostgreSQL database on Windows host |
| **Internal Ports** | `frontend: 80`, `backend: 8000` | Container-internal listening ports |
| **Host Ports (Default Local)** | `frontend: 80` *(or `3000` if port 80 busy)*, `backend: 8000` | Windows host PostgreSQL already uses `5432` |
| **Backend Health Check** | `GET http://localhost:8000/health` | Must return HTTP `200` `{"status":"ok"}` |
| **Manual Update Commands** | `docker compose pull` && `docker compose up -d` | Pulls latest published images manually |
| **PostgreSQL Policy** | Host Windows PostgreSQL only | **No** PostgreSQL Dockerfile, container, volume, or Docker Hub image |
| **Docker Hub Backend Image** | `${DOCKERHUB_USERNAME}/campfix-backend` | Tags: `latest`, `<git-sha>` |
| **Docker Hub Frontend Image** | `${DOCKERHUB_USERNAME}/campfix-frontend` | Tags: `latest`, `<git-sha>` |
| **Deployment Policy** | Manual `docker compose pull` only | No SSH deploy, Watchtower, auto-pull, auto-restart, or remote deployment in GitHub Actions |

### Required Environment Variable Names

| Variable | Used By | Purpose |
| --- | --- | --- |
| `POSTGRES_USER` | `db`, `backend` | PostgreSQL username |
| `POSTGRES_PASSWORD` | `db`, `backend` | PostgreSQL password (never hardcoded) |
| `POSTGRES_DB` | `db`, `backend` | Database name (`campusfix`) |
| `DATABASE_URL` | `backend` | Full SQLAlchemy URL pointing to Windows host PostgreSQL (`postgresql://postgres:YOUR_PASSWORD@host.docker.internal:5432/campusfix`) |
| `JWT_SECRET_KEY` | `backend` | Secret key for signing HS256 JWT tokens |
| `JWT_ALGORITHM` | `backend` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `backend` | e.g., `60` |
| `CORS_ORIGINS` | `backend` | Comma-separated allowed browser origins (e.g., `http://localhost,http://localhost:3000,http://127.0.0.1:5500`) |
| `SEED_ADMIN_EMAIL` | `backend` (seed script) | Initial seeded Administrator email |
| `SEED_ADMIN_PASSWORD` | `backend` (seed script) | Initial seeded Administrator password (env-only) |

---

## G. Integration Checkpoints

| # | Checkpoint | Owner(s) | Verification Criteria / Demo |
| --- | --- | --- | --- |
| **CP-1** | Database Setup | Purusouthanan | All 6 tables created via Alembic migration; seed script populates Admin, categories, and locations cleanly. |
| **CP-2** | Authentication & RBAC | Purusouthanan | Register, login, `/me` work in Swagger; duplicate email returns `409`; unauthorized role returns `403`. |
| **CP-3** | Complaint, Assignment & Lifecycle APIs | Purusouthanan | Full lifecycle (`Pending` → `Assigned` → `In Progress` → `Resolved`) + reassignment history + invalid transition rejection verified via `pytest` and Swagger. |
| **CP-4** | Frontend Dashboards (Mock Data) | Krithi | All pages and 3 role dashboards render responsively in plain HTML/CSS/JS with realistic mock data. |
| **CP-5** | Frontend ↔ Backend Live Integration | Krithi + Purusouthanan | Mock data removed; browser executes full Student → Admin → Staff → Student flow against FastAPI with real JWTs and error states. |
| **CP-6** | Docker Compose Full-Stack Startup | Mukundhan + All | `docker compose up --build` starts `db`, `backend`, `frontend`; data survives `docker compose down && docker compose up` (volume preserved). |
| **CP-7** | Docker Hub CI/CD Publishing | Mukundhan + Purusouthanan | Push to `main` passes GitHub Actions tests and pushes both `campfix-backend` and `campfix-frontend` images (`:latest` and `:<git-sha>`) to Purusouthanan's Docker Hub. |

---

## H. Merge Conflict Prevention Rules

1. **Never edit another member's owned files** without explicit agreement first.
2. **Avoid simultaneous edits to root-level files** (`.gitignore`, `README.md`, `docker-compose.yml`, `.env.example`). Announce in team chat before editing.
3. **Pull latest `main` before starting work** every session.
4. **Stay on your assigned feature branch** (`feature/backend`, `feature/frontend`, `feature/docker-cicd`).
5. **Commit small, logical changes** rather than giant end-of-week commits.
6. **Always open Pull Requests** instead of pushing directly to `main`.
7. **Never rename shared API fields or enum strings** (`student_faculty`, `In Progress`, etc.) without updating Section E and notifying teammates.
8. **Freeze shared contracts (Sections E & F)** before live integration starts.
9. **Run local checks/tests before opening a PR** (`pytest`, browser console check, `docker compose config`).
10. **Coordinate Docker path changes** (`backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, entrypoints) between Mukundhan and the respective app owner.

**Shared Integration Boundaries** (highest conflict/breakage risk):
- `backend/app/schemas/` ↔ `frontend/js/` (JSON field names and enums)
- `backend/requirements.txt` ↔ `backend/Dockerfile` (Python dependencies & startup command)
- `frontend/index.html` & `frontend/js/config.js` ↔ `frontend/nginx.conf` (static serving & API base URL)
- `backend/app/core/config.py` ↔ `docker-compose.yml` (environment variable names)

---

## I. Definition of Completion (Project V1)

CampusFix Version 1 is **complete** when **every** item below passes during live demo:

- [ ] Student/Faculty can register and log in through the browser UI.
- [ ] Student/Faculty can submit a complaint and track its status, history, and resolution remarks.
- [ ] Administrator can view/filter all complaints, set priority, assign/reassign staff, and manage staff accounts.
- [ ] Maintenance Staff can view only actively assigned complaints.
- [ ] Assigned Staff can transition `Assigned` → `In Progress` → `Resolved` and save resolution remarks.
- [ ] Complete audit trail is recorded in `complaint_history` and reassignment preserves prior `assignments`.
- [ ] Backend enforces JWT authentication and role-based + ownership permissions (verified with `401`/`403` tests).
- [ ] Frontend uses strictly plain HTML, CSS, and JavaScript (no React or JS frameworks).
- [ ] Both application services (`frontend`, `backend`) run via Docker Compose using published images and connect to Windows host PostgreSQL (`host.docker.internal:5432`).
- [ ] PostgreSQL data persists directly on the Windows host (no PostgreSQL container or Docker volume).
- [ ] GitHub Actions automatically runs backend checks, builds both images, and publishes `campfix-backend` and `campfix-frontend` to Docker Hub (manual pull only — no automatic remote deployment).
- [ ] Full end-to-end demo works smoothly in a web browser.
