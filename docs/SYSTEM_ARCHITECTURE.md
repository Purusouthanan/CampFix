# CampusFix – System Architecture Document

| Field | Value |
| --- | --- |
| **Project Name** | CampusFix – Campus Maintenance Management System |
| **Document Purpose** | Define technical architecture, layer responsibilities, database schema, REST API contract, security model, Docker deployment, and CI/CD pipeline for Version 1 (V1). |
| **Version** | 1.0 (Draft) |
| **Status** | Proposed – Implementation Not Started (Documentation Only) |
| **Companion Document** | [PRD.md](./PRD.md) |

---

## 1. Architecture Overview

CampusFix Version 1 uses a **three-tier, containerized architecture** communicating over HTTP/REST:

1. **Presentation Layer (Frontend)**: Plain **HTML, CSS, and JavaScript** (strictly no React or frontend frameworks) served as static files by **Nginx** inside Docker.
2. **Application Layer (Backend)**: **Python / FastAPI** REST API structured with a **layered architecture** (`routes` → `services` → `repositories` → `models`), using **Pydantic** for validation/serialization and **SQLAlchemy ORM** for database access.
3. **Data Layer (Database)**: **PostgreSQL** relational database persisted via a Docker volume.

### Why a Layered Backend Architecture?
- **Separation of Concerns**: HTTP routing, business rules, and SQL queries remain cleanly separated.
- **Maintainability**: Changes to lifecycle rules or DB queries stay localized to `services/` or `repositories/`.
- **Testability**: Services and repositories can be unit- and integration-tested independently with minimal boilerplate.
- **Student-Team Friendly**: Easy for three developers to read, reason about, and work on without enterprise overhead (no CQRS, event buses, or microservices).

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart LR
    subgraph Users["CampusFix Users"]
        SF["Student / Faculty"]
        AD["Administrator"]
        MS["Maintenance Staff"]
    end

    subgraph Frontend["Frontend Tier (Nginx)"]
        UI["HTML / CSS / Vanilla JS<br/>(Role-Based Views & Forms)"]
    end

    subgraph Backend["Backend Tier (FastAPI)"]
        API["REST API Layer<br/>(Routes + Pydantic + RBAC)"]
        SVC["Service Layer<br/>(Business Logic & Lifecycle)"]
        REPO["Repository Layer<br/>(SQLAlchemy ORM)"]
    end

    subgraph Data["Data Tier"]
        DB[("PostgreSQL<br/>Database")]
    end

    SF -->|Browser| UI
    AD -->|Browser| UI
    MS -->|Browser| UI

    UI <-->|"HTTP / REST (JSON + JWT)"| API
    API --> SVC
    SVC --> REPO
    REPO <-->|"SQLAlchemy ORM<br/>(Parameterized SQL)"| DB
```

---

## 3. Deployment Architecture

CampusFix deploys as **two Docker application containers** (`frontend`, `backend`) on a shared Docker Compose bridge network, connecting to **PostgreSQL installed directly on the Windows host** (no PostgreSQL container, image, or Docker volume).

```mermaid
flowchart TB
    Browser["External User Browser<br/>(http://localhost:80)"]

    subgraph WindowsHost["Windows Host Machine"]
        HostDB[("Local PostgreSQL<br/>Port 5432<br/>(Host Service)")]

        subgraph DockerHost["Docker Desktop (Docker Compose)"]
            subgraph Network["Docker Bridge Network (campusfix-net)"]
                FE["frontend container<br/>campfix-frontend (Nginx)<br/>Port 80:80"]
                BE["backend container<br/>campfix-backend (FastAPI)<br/>Port 8000:8000"]
            end
        end
    end

    subgraph CICD["CI/CD Pipeline"]
        GH["GitHub Repository"] --> GHA["GitHub Actions<br/>(SQLite Tests + Build + Push)"]
        GHA --> DH["Docker Hub<br/>campfix-frontend<br/>campfix-backend"]
    end

    Browser -->|"HTTP :80"| FE
    FE -->|"Proxy /api/* or Browser :8000"| BE
    BE -->|"postgresql://...@host.docker.internal:5432/campusfix"| HostDB
    DH -.->|"manual docker compose pull"| FE
    DH -.->|"manual docker compose pull"| BE
```

### Container Purposes
| Container / Service | Image | Responsibility |
| --- | --- | --- |
| `frontend` | `DOCKERHUB_USERNAME/campfix-frontend` (`nginx:alpine`) | Serves static HTML, CSS, and JavaScript assets. Reverse-proxies `/api/` requests to `http://backend:8000/api/`. |
| `backend` | `DOCKERHUB_USERNAME/campfix-backend` (`python:3.12-slim`) | Runs FastAPI via Uvicorn, enforces JWT/RBAC, executes business rules, and connects to Windows host PostgreSQL via `host.docker.internal:5432`. |

> **Database Placement**: PostgreSQL runs **directly on the Windows host** (no `db` service, no PostgreSQL Dockerfile/image, and no PostgreSQL Docker volume).

---

## 4. Backend Layered Architecture

### 4.1 Proposed Backend Directory Structure

```text
backend/
    app/
        main.py
        database.py
        models/
        schemas/
        routes/
        services/
        repositories/
        core/
    requirements.txt
    Dockerfile
    .env.example
```

### 4.2 Layer Responsibilities

| Path | Responsibility |
| --- | --- |
| `app/main.py` | Creates the FastAPI app instance, registers CORS middleware, mounts route routers (`/api/v1`), and exposes `/health`. |
| `app/database.py` | Configures the SQLAlchemy engine, `SessionLocal`, declarative `Base`, and `get_db()` dependency generator. |
| `app/models/` | SQLAlchemy ORM table definitions (`User`, `Complaint`, `Category`, `Location`, `Assignment`, `ComplaintHistory`). |
| `app/schemas/` | Pydantic request/response DTOs for validation, serialization, enums, and hiding sensitive fields like `password_hash`. |
| `app/routes/` | FastAPI endpoint handlers. Extracts request data, invokes auth/role dependencies, calls services, and returns HTTP responses. Contains **no** direct SQL queries or complex business logic. |
| `app/services/` | Core business logic: registration, login, complaint lifecycle transition checks, reassignment orchestration, history recording, and transaction commit/rollback boundaries. |
| `app/repositories/` | Data-access layer encapsulating SQLAlchemy CRUD and filter queries. Returns ORM objects to services. |
| `app/core/` | Shared infrastructure: environment configuration (`settings`), password hashing, JWT creation/verification, FastAPI auth/RBAC dependencies, and custom exception classes. |

### 4.3 Request Flow Example: Complaint Creation (`POST /api/v1/complaints`)

```mermaid
sequenceDiagram
    participant C as Browser (JS Fetch)
    participant R as routes/complaints.py
    participant A as core/security.py
    participant S as services/complaint_service.py
    participant Rep as repositories/complaint_repo.py
    participant DB as PostgreSQL

    C->>R: POST /api/v1/complaints (Bearer JWT + JSON body)
    R->>A: Validate JWT & require role student_faculty
    A-->>R: CurrentUser
    R->>R: Validate JSON via Pydantic ComplaintCreate schema
    R->>S: create_complaint(db, data, current_user)
    S->>Rep: Verify category_id & location_id exist
    Rep->>DB: SELECT categories / locations
    DB-->>Rep: Found
    S->>Rep: Insert Complaint (status='Pending', priority='Medium')
    S->>Rep: Insert ComplaintHistory (old=NULL, new='Pending')
    S->>DB: COMMIT transaction (atomic)
    DB-->>S: Saved Complaint + History
    S-->>R: Complaint ORM object
    R-->>C: 201 Created (ComplaintResponse JSON)
```

---

## 5. Database Architecture

### 5.1 Entity Specifications

#### `users`
| Column | Data Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` (or `SERIAL`) | `PK`, `NOT NULL` | Auto-increment user ID |
| `full_name` | `VARCHAR(120)` | `NOT NULL` | Display name |
| `email` | `VARCHAR(255)` | `UNIQUE`, `NOT NULL`, `INDEX` | Login identifier |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | `bcrypt` hash (never returned) |
| `role` | `VARCHAR(30)` | `NOT NULL`, `CHECK` | `'student_faculty'`, `'admin'`, `'maintenance_staff'` |
| `department` | `VARCHAR(100)` | `NULL` | Optional academic/staff department |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Supports deactivation without breaking history |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Record creation time |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Last update time |

#### `categories`
| Column | Data Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PK`, `NOT NULL` | Auto-increment ID |
| `name` | `VARCHAR(80)` | `UNIQUE`, `NOT NULL` | e.g., Electrical, Plumbing, Furniture, Equipment, Network |
| `description` | `VARCHAR(255)` | `NULL` | Optional helper text |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Controls visibility in dropdowns |

#### `locations`
| Column | Data Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PK`, `NOT NULL` | Auto-increment ID |
| `building` | `VARCHAR(100)` | `NOT NULL` | e.g., Block A, Science Wing |
| `floor` | `VARCHAR(40)` | `NOT NULL` | e.g., Ground, Floor 2 |
| `room_number` | `VARCHAR(40)` | `NOT NULL` | e.g., Room 204, Lab 1 |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Controls visibility in dropdowns |
| *(Composite)* | — | `UNIQUE (building, floor, room_number)` | Prevents duplicate locations |

#### `complaints`
| Column | Data Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PK`, `NOT NULL` | Auto-increment complaint ID |
| `title` | `VARCHAR(150)` | `NOT NULL` | Short summary of issue |
| `description` | `TEXT` | `NOT NULL` | Detailed problem description |
| `status` | `VARCHAR(30)` | `NOT NULL`, `DEFAULT 'Pending'`, `CHECK`, `INDEX` | `'Pending'`, `'Assigned'`, `'In Progress'`, `'Resolved'` |
| `priority` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'Medium'`, `CHECK`, `INDEX` | `'Low'`, `'Medium'`, `'High'`, `'Critical'` |
| `resolution_remarks` | `TEXT` | `NULL` | Added by assigned staff on resolution |
| `created_by` | `INTEGER` | `FK -> users.id`, `NOT NULL`, `INDEX` | Submitting Student/Faculty |
| `category_id` | `INTEGER` | `FK -> categories.id`, `NOT NULL`, `INDEX` | Maintenance category |
| `location_id` | `INTEGER` | `FK -> locations.id`, `NOT NULL`, `INDEX` | Campus location |
| `resolved_at` | `TIMESTAMPTZ` | `NULL` | Set when status becomes `Resolved` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Submission time |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Last modified time |

#### `assignments`
> Supports **reassignment history**: a complaint can have multiple `assignments` rows over time, with **at most one** active row (`is_active = TRUE`), enforced via a PostgreSQL partial unique index: `CREATE UNIQUE INDEX uq_active_assignment_per_complaint ON assignments (complaint_id) WHERE is_active = TRUE;`.

| Column | Data Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PK`, `NOT NULL` | Auto-increment ID |
| `complaint_id` | `INTEGER` | `FK -> complaints.id`, `NOT NULL`, `INDEX` | Target complaint |
| `staff_id` | `INTEGER` | `FK -> users.id`, `NOT NULL`, `INDEX` | Assigned Maintenance Staff |
| `assigned_by` | `INTEGER` | `FK -> users.id`, `NOT NULL` | Administrator who assigned |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | `FALSE` once reassigned |
| `assigned_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Assignment timestamp |
| `unassigned_at` | `TIMESTAMPTZ` | `NULL` | Set when deactivated on reassignment |

#### `complaint_history`
| Column | Data Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PK`, `NOT NULL` | Auto-increment ID |
| `complaint_id` | `INTEGER` | `FK -> complaints.id`, `NOT NULL`, `INDEX` | Target complaint |
| `changed_by` | `INTEGER` | `FK -> users.id`, `NOT NULL` | User performing action |
| `old_status` | `VARCHAR(30)` | `NULL` | `NULL` on initial creation |
| `new_status` | `VARCHAR(30)` | `NOT NULL` | Resulting status |
| `action_type` | `VARCHAR(40)` | `NOT NULL` | e.g., `CREATED`, `STATUS_CHANGE`, `ASSIGNED`, `REASSIGNED`, `PRIORITY_CHANGE` |
| `remarks` | `TEXT` | `NULL` | Resolution remark, priority change note, or reassignment note |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Immutable audit timestamp |

### 5.2 Relationships and Cardinalities
- `users (1)` ── submits ── `(N) complaints` (`complaints.created_by`)
- `categories (1)` ── classifies ── `(N) complaints` (`complaints.category_id`)
- `locations (1)` ── locates ── `(N) complaints` (`complaints.location_id`)
- `complaints (1)` ── tracks ── `(N) assignments` (`assignments.complaint_id`) — allows reassignment history
- `users (1)` (staff) ── receives ── `(N) assignments` (`assignments.staff_id`)
- `users (1)` (admin) ── creates ── `(N) assignments` (`assignments.assigned_by`)
- `complaints (1)` ── logs ── `(N) complaint_history` (`complaint_history.complaint_id`)
- `users (1)` ── records ── `(N) complaint_history` (`complaint_history.changed_by`)

### 5.3 Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ COMPLAINTS : "submits (created_by)"
    CATEGORIES ||--o{ COMPLAINTS : "classifies"
    LOCATIONS ||--o{ COMPLAINTS : "locates"
    COMPLAINTS ||--o{ ASSIGNMENTS : "has history of"
    USERS ||--o{ ASSIGNMENTS : "assigned to (staff_id)"
    USERS ||--o{ ASSIGNMENTS : "assigned by (admin)"
    COMPLAINTS ||--o{ COMPLAINT_HISTORY : "audit trail"
    USERS ||--o{ COMPLAINT_HISTORY : "performed by"

    USERS {
        int id PK
        varchar full_name
        varchar email UK
        varchar password_hash
        varchar role
        varchar department
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    CATEGORIES {
        int id PK
        varchar name UK
        varchar description
        boolean is_active
    }

    LOCATIONS {
        int id PK
        varchar building
        varchar floor
        varchar room_number
        boolean is_active
    }

    COMPLAINTS {
        int id PK
        varchar title
        text description
        varchar status
        varchar priority
        text resolution_remarks
        int created_by FK
        int category_id FK
        int location_id FK
        timestamptz resolved_at
        timestamptz created_at
        timestamptz updated_at
    }

    ASSIGNMENTS {
        int id PK
        int complaint_id FK
        int staff_id FK
        int assigned_by FK
        boolean is_active
        timestamptz assigned_at
        timestamptz unassigned_at
    }

    COMPLAINT_HISTORY {
        int id PK
        int complaint_id FK
        int changed_by FK
        varchar old_status
        varchar new_status
        varchar action_type
        text remarks
        timestamptz created_at
    }
```

---

## 6. API Architecture

Base prefix: `/api/v1`. All responses are JSON. Protected endpoints require `Authorization: Bearer <access_token>`.

### 6.1 Authentication Endpoints

| Method | URL | Purpose | Required Role | Validation / Response |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Register Student/Faculty account | Public | Validates unique email, password min length (8). Forces role `student_faculty`. Returns `201`. |
| `POST` | `/api/v1/auth/login` | Authenticate & issue JWT | Public | Verifies email, password, and `is_active`. Returns `200` with `access_token`, `token_type`, and `user`. |
| `GET` | `/api/v1/auth/me` | Get current authenticated user | Any Authenticated | Returns `200` user profile (no `password_hash`). |

Example `POST /api/v1/auth/register` body:
```json
{
  "full_name": "Ananya Sharma",
  "email": "ananya.sharma@college.edu",
  "password": "StrongPassword123",
  "department": "Computer Science"
}
```

Example `POST /api/v1/auth/login` response (`200 OK`):
```json
{
  "access_token": "<jwt-token>",
  "token_type": "bearer",
  "user": {
    "id": 12,
    "full_name": "Ananya Sharma",
    "email": "ananya.sharma@college.edu",
    "role": "student_faculty",
    "department": "Computer Science",
    "is_active": true
  }
}
```

### 6.2 Complaint & Reference Data Endpoints

| Method | URL | Purpose | Required Role | Validation / Response |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/categories` | List active categories | Any Authenticated | Returns `200` array of categories. |
| `GET` | `/api/v1/locations` | List active campus locations | Any Authenticated | Returns `200` array of locations. |
| `POST` | `/api/v1/complaints` | Create a new complaint | `student_faculty` | Requires `title`, `description`, `category_id`, `location_id`. Sets `Pending` + `Medium`. Returns `201`. |
| `GET` | `/api/v1/complaints/me` | Get current user's complaints | `student_faculty` | Supports query filters (`status`, `priority`, `category_id`, `location_id`, `search`). Returns `200`. |
| `GET` | `/api/v1/complaints` | Get & filter all complaints | `admin` | Supports query filters (`status`, `priority`, `category_id`, `location_id`, `search`). Returns `200`. |
| `GET` | `/api/v1/complaints/{id}` | Get complaint details | Owner, Assigned Staff, or `admin` | Enforces record-level ownership (`403` otherwise). Returns `200`. |
| `PATCH` | `/api/v1/complaints/{id}/priority` | Update complaint priority | `admin` | Body: `{"priority": "High", "remarks": "..."}`. Validates enum. Logs history. Returns `200`. |

Example `POST /api/v1/complaints` body:
```json
{
  "title": "Projector not turning on",
  "description": "The ceiling projector in Room 204 shows no power light.",
  "category_id": 1,
  "location_id": 5
}
```

### 6.3 Assignment Endpoints

| Method | URL | Purpose | Required Role | Validation / Response |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/complaints/{id}/assign` | Assign or reassign staff | `admin` | Body: `{"staff_id": 7, "remarks": "Electrical specialist"}`. Rejects resolved complaints & inactive/non-staff users. Returns `200`. |
| `GET` | `/api/v1/assignments/me` | View active complaints assigned to current staff | `maintenance_staff` | Supports filters (`status`, `priority`, `category_id`, `location_id`). Returns `200`. |
| `GET` | `/api/v1/complaints/{id}/assignments` | View assignment history of a complaint | `admin` | Returns chronological list of current and past assignments. Returns `200`. |

### 6.4 Status, Resolution Remarks & History Endpoints

| Method | URL | Purpose | Required Role | Validation / Response |
| --- | --- | --- | --- | --- |
| `PATCH` | `/api/v1/complaints/{id}/status` | Transition status (`In Progress` / `Resolved`) | Assigned `maintenance_staff` | Validates transition matrix & ownership. Requires `resolution_remarks` when setting `Resolved`. Logs history. Returns `200`. |
| `PATCH` | `/api/v1/complaints/{id}/remarks` | Save/update resolution remarks | Assigned `maintenance_staff` | Body: `{"resolution_remarks": "..."}`. Allowed on `In Progress`/`Resolved` assigned complaints. Returns `200`. |
| `GET` | `/api/v1/complaints/{id}/history` | View complaint history log | Owner, Assigned Staff, or `admin` | Returns chronological `complaint_history` records with actor name. Returns `200`. |

Example `PATCH /api/v1/complaints/{id}/status` body (resolving):
```json
{
  "status": "Resolved",
  "resolution_remarks": "Replaced faulty power cable and tested HDMI output."
}
```

### 6.5 User & Staff Management Endpoints

| Method | URL | Purpose | Required Role | Validation / Response |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/users` | List all users (optional `?role=`) | `admin` | Returns `200` user list without `password_hash`. |
| `GET` | `/api/v1/users/staff` | List maintenance staff (optional `?is_active=true`) | `admin` | Used to populate assignment dropdown. Returns `200`. |
| `POST` | `/api/v1/users/staff` | Create a new Maintenance Staff account | `admin` | Forces role `maintenance_staff`, validates unique email, hashes password. Returns `201`. |
| `PATCH` | `/api/v1/users/{id}/status` | Activate/deactivate a user (primarily staff) | `admin` | Body: `{"is_active": false}`. Prevents admin from deactivating self. Returns `200`. |

### 6.6 Dashboard Statistics Endpoints

| Method | URL | Purpose | Required Role | Expected Response (`200 OK`) |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/dashboard/student` | Own complaint counts by status | `student_faculty` | `{"total": 5, "pending": 2, "assigned": 1, "in_progress": 1, "resolved": 1}` |
| `GET` | `/api/v1/dashboard/admin` | Campus counts by status & priority | `admin` | Totals by status, by priority, and `active_staff_count`. |
| `GET` | `/api/v1/dashboard/staff` | Assigned counts by status | `maintenance_staff` | `{"total_assigned": 4, "assigned": 2, "in_progress": 1, "resolved": 1}` |

*(Note: System health endpoint `GET /health` is public and returns `{"status": "ok"}` for Docker health checks.)*

---

## 7. Authentication and Authorization

1. **Password Hashing**: Plain-text passwords are hashed using `bcrypt` (via `passlib` or `bcrypt` directly) before insertion into PostgreSQL. Verification uses constant-time hash comparison.
2. **JWT Authentication**: On login, the backend issues a signed HS256 JWT containing `sub` (user ID), `role`, and `exp` (expiration, e.g., 60 minutes). The secret key is loaded from `JWT_SECRET_KEY` env var.
3. **Access Token Validation**: A FastAPI dependency `get_current_user` extracts the `Authorization: Bearer <token>` header, verifies signature and expiry, loads the user from PostgreSQL, and confirms `is_active == True`.
4. **Role-Based Authorization**: A dependency factory `require_roles(...)` enforces role checks on endpoints. Complaint detail, history, and status endpoints additionally enforce **record-level ownership** (e.g., complaint reporter ID or active assignment `staff_id`).
5. **Protected Routes**: Every endpoint except `/health`, `/api/v1/auth/register`, and `/api/v1/auth/login` requires a valid Bearer token.
6. **Why Frontend-Only Role Checking Is Insufficient**: Frontend HTML/CSS/JS runs inside the user's browser and can be freely inspected or bypassed via DevTools or `curl`. True security requires the backend to validate the JWT, role, and record ownership on every API request.

---

## 8. Important Backend Business Logic

- **Complaint Creation**: Verifies `category_id` and `location_id` exist and are active; forces `status = "Pending"`, `priority = "Medium"`, and `created_by = current_user.id`; inserts complaint + initial `CREATED` history entry in **one transaction**.
- **Priority Assignment**: Admin-only; validates new priority enum; updates `complaints.priority` and appends a `PRIORITY_CHANGE` entry to `complaint_history`.
- **Staff Assignment & Reassignment**:
  1. Checks complaint exists and `status != "Resolved"`.
  2. Checks target user exists, has `role == "maintenance_staff"`, and `is_active == True`.
  3. Checks if an active `Assignment` row already exists for the complaint.
     - If same staff is already active, return `409 Conflict` (no duplicate assignment).
     - If another staff is active, mark old row `is_active = False`, `unassigned_at = now()`, and insert a new active row (`action_type = "REASSIGNED"`).
     - If none exists and status is `Pending`, insert new active row and update complaint status to `Assigned` (`action_type = "ASSIGNED"`).
  4. Commits all changes atomically.
- **Status Transitions**: Backend checks an explicit allowed-transition dictionary (`ASSIGNED -> IN_PROGRESS`, `IN_PROGRESS -> RESOLVED`). Confirms caller is the active `Assignment.staff_id`. Requires non-empty `resolution_remarks` when moving to `Resolved` and sets `resolved_at = now()`.
- **Complaint History**: Never updated or deleted (`append-only`). Every state-changing service method writes a history record inside the same DB transaction.
- **Transaction Handling**: Services wrap multi-step writes in `try ... db.commit() ... except: db.rollback(); raise`, preventing partial updates (e.g., complaint marked `Assigned` without an `Assignment` row).

---

## 9. Error Handling

| HTTP Code | Meaning | When Used in CampusFix |
| --- | --- | --- |
| `200 OK` | Success | Successful GET, PATCH, login, assignment, or status update. |
| `201 Created` | Resource Created | User registration, complaint creation, or admin staff creation. |
| `400 Bad Request` | Business Rule Violation | Invalid status transition (e.g., `Pending` → `Resolved`), assigning inactive/non-staff user. |
| `401 Unauthorized` | Authentication Failure | Missing, malformed, or expired JWT; wrong email/password. |
| `403 Forbidden` | Authorization Failure | Wrong role, deactivated account, viewing another user's complaint, or non-assigned staff updating status. |
| `404 Not Found` | Missing Resource | Complaint, user, category, or location ID does not exist. |
| `409 Conflict` | State / Uniqueness Conflict | Duplicate email on registration/staff creation, reassigning a `Resolved` complaint, or assigning the same already-active staff. |
| `422 Unprocessable Entity` | Validation Error | Pydantic schema failure (missing fields, invalid email format, invalid enum value, missing resolution remarks on resolve). |
| `500 Internal Server Error` | Unexpected Failure | Unhandled server exception or DB connectivity issue (generic message returned; no stack traces leaked). |

---

## 10. Security Architecture

- **Password Hashing**: `bcrypt` with per-user salt; plaintext passwords discarded immediately after hashing.
- **JWT Security**: Signed with strong random `JWT_SECRET_KEY` (at least 32 chars) from env vars; short/reasonable token expiry; no sensitive data (like passwords) inside JWT payload.
- **Input Validation**: Strict Pydantic models enforce types, lengths, email format, and allowed enum values.
- **SQL Injection Prevention**: Exclusive use of SQLAlchemy ORM queries with bound parameters—no raw string-concatenated SQL.
- **Environment Variables & Secrets**: Database URL, credentials, and JWT secret loaded via `.env` locally (git-ignored) and environment injection in Docker / GitHub Secrets. `.env.example` contains placeholders only.
- **Role-Based Access Control**: Server-side enforcement on every route and record ownership check.
- **CORS Configuration**: FastAPI `CORSMiddleware` configured via an explicit allowed-origins environment variable (not blind `*` in production).

---

## 11. Docker Architecture

- **Frontend `Dockerfile`**: Copies static HTML, CSS, and JS files into `nginx:alpine` with a custom `nginx.conf` serving the SPA/multi-page static files on port `80` (and optionally proxying `/api/` to `http://backend:8000`).
- **Backend `Dockerfile`**: Uses `python:3.12-slim`, installs `requirements.txt`, copies `app/`, runs `uvicorn app.main:app --host 0.0.0.0 --port 8000`.
- **Two-Service Docker Compose**: Defines **only** `frontend` and `backend` using the published Docker Hub images (`DOCKERHUB_USERNAME/campfix-frontend`, `DOCKERHUB_USERNAME/campfix-backend`) on shared bridge network `campusfix-net`. **No `db` service, no PostgreSQL image, and no PostgreSQL Docker volume.**
- **Host PostgreSQL Rule**: PostgreSQL runs directly on the Windows host. Inside the `backend` container, PostgreSQL **must** be accessed via **`host.docker.internal:5432`** (e.g., `DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@host.docker.internal:5432/campusfix`), **never** `localhost` or `127.0.0.1`.
- **Windows Host Requirements**: Host PostgreSQL must already be running, configured to accept connections from Docker Desktop (`listen_addresses` / `pg_hba.conf`), and permitted through Windows Firewall on port `5432` if needed.
- **Health Checks**:
  - `backend`: HTTP check against `http://localhost:8000/health`.
  - `frontend`: `depends_on: backend: condition: service_healthy`.
- **Startup & Manual Updates**: Pull and run published images manually with `docker compose pull` and `docker compose up -d`. Inspect services and logs with `docker compose ps` and `docker compose logs -f`.
- **Port Mapping**: `frontend` maps `80:80` (or `3000:80` if port 80 is busy), `backend` maps `8000:8000` for easy API/Swagger inspection during development, and `db` stays internal (or optionally mapped only in local dev overrides).

---

## 12. CI/CD Architecture

GitHub Actions automates verification and Docker image publishing on pushes/pull requests to `main`:

```mermaid
flowchart LR
    A["Developer pushes<br/>to GitHub (main)"] --> B["GitHub Actions<br/>Workflow Starts"]
    B --> C["Run Backend Checks<br/>(Install deps + pytest)"]
    C --> D["Build Docker Images<br/>(backend & frontend)"]
    D --> E["Login to Docker Hub<br/>(GitHub Secrets)"]
    E --> F["Push Images:<br/>DOCKERHUB_USERNAME/campfix-backend<br/>DOCKERHUB_USERNAME/campfix-frontend"]
```

- **Image Names**:
  - `DOCKERHUB_USERNAME/campfix-backend` (tagged `:latest` and `:${github.sha}`)
  - `DOCKERHUB_USERNAME/campfix-frontend` (tagged `:latest` and `:${github.sha}`)
- **PostgreSQL Image Policy**: Do **not** run a PostgreSQL service container in CI and do **not** publish a PostgreSQL image to Docker Hub. Automated unit/API tests in CI run against **SQLite** (configured in `backend/tests/conftest.py`); PostgreSQL-specific checks (Alembic migrations and Postgres `CHECK`/partial-index behavior) are verified against local Windows PostgreSQL.
- **Secrets Management**: Credentials stored exclusively in GitHub Repository Secrets (`DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`). Never hardcoded in YAML or source files.
- **PR Safety**: Pull requests run checks and image builds **without** pushing to Docker Hub; pushes occur only on merges/pushes to `main`.
- **No Automatic Deployment**: GitHub Actions stops after publishing images to Docker Hub. SSH deployment, Watchtower, automatic image pulling, automatic container restarts, and remote deployment are **not** implemented; updated images are pulled manually (`docker compose pull && docker compose up -d`).

---

## 13. Development and Repository Structure

### 13.1 Monorepo Layout

```text
CampusFix/
    frontend/
    backend/
    docs/
        PRD.md
        SYSTEM_ARCHITECTURE.md
    .github/
        workflows/
    docker-compose.yml
    README.md
    .gitignore
```

### 13.2 Git Branching & Pull Request Workflow (3-Member Team)
- `main`: Protected integration branch; always buildable and demo-ready.
- Feature branches named clearly: `feat/auth-api`, `feat/frontend-dashboards`, `chore/docker-compose`, `ci/github-actions`.
- Developers open Pull Requests into `main`; at least **one teammate** reviews before merging.
- Commit messages follow concise conventional style (`feat:`, `fix:`, `docs:`, `chore:`, `ci:`).

---

## 14. Three-Member Responsibility Distribution

| Member | Primary Role | Core Responsibilities |
| --- | --- | --- |
| **Member 1** | Repository Owner & Backend Developer | Git repo setup/branch protection, layered FastAPI architecture, PostgreSQL schema & models, JWT auth & RBAC, complaint/assignment/history APIs, business logic, unit/API tests, backend integration. |
| **Member 2** | Frontend Developer | UI/UX wireframes, plain HTML/CSS/JavaScript pages (no frameworks), responsive styling, login/register pages, role-based dashboards (Student/Faculty, Admin, Staff), Fetch API integration & client-side feedback. |
| **Member 3** | DevOps & Integration Engineer | Frontend/Backend `Dockerfile`s, Nginx config, `docker-compose.yml`, persistent volume & health checks, GitHub Actions workflow, Docker Hub publishing, end-to-end container testing & integration verification. |

*All three members should understand the overall API contract, complaint lifecycle, and database schema to support integration and final viva/demonstration.*

---

## 15. Implementation Roadmap

| Phase | Name | Key Deliverables |
| --- | --- | --- |
| **1** | Requirements & Architecture | Approved `docs/PRD.md` and `docs/SYSTEM_ARCHITECTURE.md`. *(Current Phase)* |
| **2** | Database Design & Project Setup | Repo skeleton, `.gitignore`, `.env.example`, SQLAlchemy models, PostgreSQL setup, seed script (admin, categories, locations). |
| **3** | Authentication & Authorization | Password hashing, JWT creation/validation, register/login/`/me` endpoints, RBAC dependencies, auth tests. |
| **4** | Complaint Management | Categories/locations endpoints, create/list/filter/detail complaint APIs, initial history creation, priority update. |
| **5** | Assignment & Status Workflow | Staff management endpoints, assignment/reassignment logic, status transition validation, remarks, history, dashboard stats, tests. |
| **6** | Frontend Integration | Plain HTML/CSS/JS pages for auth and all three dashboards connected to REST API via `fetch()`. |
| **7** | Testing | Automated backend `pytest` suite + manual end-to-end role workflow testing across UI and API. |
| **8** | Dockerization | `backend/Dockerfile`, `frontend/Dockerfile`, `nginx.conf`, `docker-compose.yml` with persistent volume and health checks. |
| **9** | CI/CD | GitHub Actions workflow running tests, building images, and pushing to Docker Hub using secrets. |
| **10** | Final Demonstration | Complete `README.md`, clean demo data, end-to-end walkthrough of Student → Admin → Staff → Student resolution. |

---

## 16. Architecture Decisions and Trade-offs

| Decision | Choice Made | Why Chosen Over Alternatives | Trade-off |
| --- | --- | --- | --- |
| **Frontend** | Plain HTML, CSS, JavaScript | Zero build step, matches team constraint, lightweight Nginx serving, easy debugging. | Manual DOM updates and state handling take more care than component frameworks. |
| **Backend Framework** | FastAPI | Automatic OpenAPI/Swagger docs, native Pydantic validation, fast development, clean Python typing. | Smaller ecosystem than Django out-of-the-box (no built-in admin panel—we build our own). |
| **Database** | PostgreSQL (Windows Host) | True relational integrity, partial unique indexes (one active assignment per complaint), production-like behavior. | Requires local PostgreSQL to be running and reachable via `host.docker.internal:5432` from Docker. |
| **ORM** | SQLAlchemy | Mature Python ORM, parameterized queries (SQLi protection), clean transaction management. | Slightly steeper learning curve for complex joins compared to raw SQL. |
| **Backend Pattern** | Layered (`routes`/`services`/`repositories`) | Clean separation for a 3-person team without microservice or DDD overhead. | Minor boilerplate for very simple CRUD endpoints. |
| **Deployment** | Two Docker Containers (`frontend`, `backend`) | Matches Expense Tracker workflow; keeps host DB simple and avoids managing DB volumes in Docker. | Developers must ensure Windows PostgreSQL is installed, running, and reachable from Docker Desktop. |
| **CI/CD** | GitHub Actions → Docker Hub | Native to GitHub, free tier sufficient for academic project, industry-standard image workflow. | Requires configuring repository secrets accurately. |

### Open Technical Decisions for Team Approval
1. **Frontend API Access**: Should Nginx **reverse-proxy** `/api/*` to `http://backend:8000` (eliminating CORS headaches in the browser), or should JS call `http://localhost:8000/api/v1/*` directly? *(Recommended: Nginx reverse proxy.)*
2. **Database Schema Creation / Migrations**: Use Alembic migrations from Phase 2, or SQLAlchemy `Base.metadata.create_all()` + seed script for simplicity in V1?
3. **JWT Storage in Browser**: `localStorage` (simpler for static JS + separate ports) vs. `HttpOnly` cookie (stronger against XSS, pairs well with Nginx proxy).
4. **Reassignment Status Rule**: Confirm whether reassigning an `In Progress` complaint keeps status `In Progress` or resets it to `Assigned`.
