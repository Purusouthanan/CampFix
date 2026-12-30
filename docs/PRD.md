# CampusFix – Product Requirements Document (PRD)

## 1. Document Information

| Field | Value |
| --- | --- |
| **Project Name** | CampusFix – Campus Maintenance Management System |
| **Document Purpose** | Define product scope, functional and non-functional requirements, user roles, workflows, business rules, and acceptance criteria for Version 1 (V1). |
| **Version** | 1.0 (Draft) |
| **Status** | Proposed – Pending Team Approval |
| **Intended Audience** | Project Team (Backend Developer, Frontend Developer, DevOps/Integration Engineer), Academic Project Evaluators/Guides |
| **Repository Status** | Green-field (Repository currently empty; documentation-only phase) |
| **Companion Document** | [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) |

---

## 2. Executive Summary

**CampusFix** is a centralized, web-based Campus Maintenance Management System designed for colleges and universities. It replaces informal reporting channels (verbal communication, phone calls, and messaging apps) with a structured platform where:

- **Students and Faculty** submit maintenance complaints, track their progress, and view resolution remarks.
- **Administrators** review incoming complaints, assign priorities, allocate maintenance staff, monitor resolution progress, and manage staff accounts.
- **Maintenance Staff** view their assigned tasks, inspect issue locations and details, update work progress, and record resolution remarks.

By centralizing the full complaint lifecycle—from submission to verified resolution—CampusFix improves transparency, accountability, and operational tracking across campus facilities. Version 1 focuses on core workflow reliability using a lightweight, maintainable stack (**vanilla HTML/CSS/JavaScript**, **FastAPI**, **SQLAlchemy**, **PostgreSQL**, **Docker**, and **GitHub Actions**) suitable for a three-member student development team.

---

## 3. Problem Statement

Educational campuses routinely experience maintenance issues including:

- Damaged classroom equipment (projectors, boards, audio systems, lighting).
- Electrical faults (power outlets, switches, fans, wiring).
- Water leakage and plumbing issues (taps, washrooms, pipelines).
- Broken furniture (desks, chairs, doors, windows).
- Network connectivity failures (Wi-Fi access points, Ethernet ports).

Currently, reporting relies on ad-hoc methods such as verbal reports, phone calls, or informal group messages. This leads to:

1. **Lost or Forgotten Requests**: No single record exists to track submitted issues.
2. **Unclear Responsibility**: Difficulty confirming which maintenance staff member is handling a given issue.
3. **Lack of Transparency**: Students and faculty have no visibility into whether an issue is acknowledged, in progress, or resolved.
4. **Weak Monitoring & Accountability**: Administrators cannot easily review pending workloads, prioritize urgent faults, or measure resolution history.
5. **Poor Auditability**: No structured history of status transitions, reassignments, or resolution notes exists.

A centralized web application is needed to standardize intake, enforce a clear complaint lifecycle, preserve history, and give every stakeholder role-appropriate visibility.

---

## 4. Project Objectives

| ID | Objective | Measurable V1 Target |
| --- | --- | --- |
| **OBJ-01** | Centralize maintenance reporting | 100% of test complaints submitted via the CampusFix web portal and persisted in PostgreSQL. |
| **OBJ-02** | Establish transparent tracking | Reporters can view real-time complaint status (`Pending`, `Assigned`, `In Progress`, `Resolved`) and full history. |
| **OBJ-03** | Enforce role-based accountability | Unauthorized actions (e.g., students changing status, staff assigning tasks) are rejected by backend RBAC with `403 Forbidden`. |
| **OBJ-04** | Maintain complete auditability | 100% of status changes and reassignments generate timestamped records in complaint history. |
| **OBJ-05** | Deliver clean containerized deployment | Both application services (`frontend`, `backend`) start reliably via Docker Compose and connect to host PostgreSQL. |
| **OBJ-06** | Automate CI/CD image builds | Push to the main branch triggers GitHub Actions to run checks and push Docker images to Docker Hub. |

---

## 5. Scope

### 5.1 In-Scope Features (Version 1)

- User registration (Student/Faculty accounts) and secure login with JWT authentication.
- Role-based access control (RBAC) for **Student / Faculty**, **Administrator**, and **Maintenance Staff**.
- Maintenance complaint creation with title, description, category, and campus location.
- Viewing complaints scoped by user role (own complaints, all complaints, or assigned complaints).
- Complaint filtering by status, priority, category, and location (plus search by keyword/title if straightforward).
- Administrator-controlled complaint priority (`Low`, `Medium`, `High`, `Critical`).
- Administrator staff assignment and reassignment (preserving historical assignment records).
- Lifecycle-enforced status updates (`Pending` → `Assigned` → `In Progress` → `Resolved`).
- Resolution remarks added by assigned Maintenance Staff upon or during resolution.
- Immutable complaint history log recording status transitions, actors, remarks, and timestamps.
- Role-specific dashboard statistics (counts by status/priority).
- Administrator user listing and Maintenance Staff account management (create, view, activate/deactivate).
- Reference data for complaint categories and campus locations (seeded/managed for dropdowns).
- Responsive plain HTML, CSS, and JavaScript frontend (no React or JS frameworks) served by Nginx in Docker.
- Automated Docker image build and push pipeline via GitHub Actions to Docker Hub.

### 5.2 Out-of-Scope Features (Version 1)

The following are explicitly **excluded** from Version 1:

- **AI / Machine Learning**: No automated priority prediction, chatbot triage, or image classification.
- **GPS / Live Location Tracking**: Locations are selected from structured campus building/room metadata, not GPS coordinates.
- **Real-Time Chat / Messaging**: No WebSocket chat between students, admins, and staff.
- **Payments / Billing**: No cost estimation, invoicing, or payment gateways.
- **Native Mobile Applications**: Web browser interface only (responsive CSS for desktop and mobile browsers).
- **Email / SMS / Push Notifications**: In-app status checking replaces external notification gateways in V1.
- **File / Photo Uploads**: Deferred from V1 core to reduce storage and security complexity *(Assumption – see Section 16)*.
- **Third-Party SSO (Google/Microsoft/LDAP)**: Local email + password authentication only.

### 5.3 Possible Future Enhancements (Post-V1)

- Image attachments for reported issues and completed repairs.
- Email notifications on complaint assignment and resolution.
- Reporter feedback/rating or "Reopen Complaint" workflow after resolution.
- SLA (Service Level Agreement) timers and overdue escalation alerts.
- Printable/exportable CSV/PDF monthly maintenance reports for campus management.
- Self-service password reset flow.

---

## 6. Stakeholders and User Roles

CampusFix defines **three primary roles**. *(Assumption: Students and Faculty share the same permission level under a single `student_faculty` role in V1 to avoid redundant role branching; see Section 16.)*

### 6.1 Role Definitions & Responsibilities

#### Student / Faculty
- Register a new account and log in.
- Submit maintenance complaints with category, location, title, and description.
- View a list of **their own** submitted complaints.
- Track the current status, assigned priority, and full status history of their own complaints.
- View resolution remarks added by maintenance staff.

#### Administrator
- Log in using a seeded/managed administrator account.
- View **all** complaints submitted across the campus.
- Filter and review complaints by status, priority, category, and location.
- Set or update complaint priority (`Low`, `Medium`, `High`, `Critical`).
- Assign (or reassign) complaints to active Maintenance Staff.
- Monitor complaint progress and campus-wide dashboard statistics.
- View user accounts and manage Maintenance Staff accounts (create, view, activate/deactivate).
- View complete complaint history and assignment history.

#### Maintenance Staff
- Log in using an account created/managed by an Administrator.
- View complaints **currently assigned to them**.
- Inspect complaint details, category, priority, and campus location.
- Update work status along allowed transitions (`Assigned` → `In Progress` → `Resolved`).
- Add resolution remarks describing the work performed.
- View complaint history for their assigned complaints.

### 6.2 Role Permission Matrix

| Capability | Student / Faculty | Administrator | Maintenance Staff |
| --- | :---: | :---: | :---: |
| Self-register account | Yes | No *(Seeded/Managed)* | No *(Admin-created)* |
| Log in / View own profile | Yes | Yes | Yes |
| Submit new complaint | Yes | No *(Assumption)* | No |
| View own complaints | Yes | N/A | N/A |
| View all complaints | No | Yes | No |
| View assigned complaints | No | Yes *(via All)* | Yes *(Own only)* |
| Filter complaints | Yes *(Own)* | Yes *(All)* | Yes *(Assigned)* |
| Set / update priority | No | Yes | No |
| Assign / reassign staff | No | Yes | No |
| Transition `Pending` → `Assigned` | No | Yes *(via assignment)* | No |
| Transition `Assigned` → `In Progress` | No | No *(or optional? See Open Decisions)* | Yes *(Assigned only)* |
| Transition `In Progress` → `Resolved` | No | No | Yes *(Assigned only)* |
| Add resolution remarks | No | Optional note on override *(No in V1)* | Yes *(Assigned only)* |
| View complaint history | Yes *(Own)* | Yes *(All)* | Yes *(Assigned)* |
| View role dashboard stats | Yes *(Own)* | Yes *(Campus-wide)* | Yes *(Assigned)* |
| List users / Manage staff accounts | No | Yes | No |

---

## 7. Functional Requirements

> **Note**: All requirements below are **Proposed** for Version 1. None are implemented yet.

| ID | Category | Description | Responsible User | Expected System Behaviour | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
| **FR-01** | Authentication | User Registration | Student / Faculty | Allows creating a new account with full name, email, password, and optional department/ID. Always assigns the `student_faculty` role server-side (ignoring any client-supplied role). | Valid unique email creates a user (`201 Created`) with hashed password. Duplicate email returns `409 Conflict`. Weak/invalid input returns `422`. |
| **FR-02** | Authentication | User Login | All Roles | Authenticates user credentials (email + password) and returns a signed JWT access token along with basic user info and role. | Valid credentials return `200 OK` with JWT token. Invalid credentials or deactivated account return `401 Unauthorized` (or `403` for inactive—see Architecture). |
| **FR-03** | Authentication | Session & Current User Profile | All Roles | Protected endpoint returns the authenticated user's profile based on the JWT Bearer token. | Valid token returns `200 OK` with user profile (excluding password hash). Missing/invalid/expired token returns `401 Unauthorized`. |
| **FR-04** | Authorization | Role-Based Access Control (RBAC) | All Roles | Backend verifies the authenticated user's role and resource ownership on every protected endpoint before performing reads or writes. | Users accessing forbidden endpoints or other users' resources receive `403 Forbidden`. Frontend also hides unauthorized controls. |
| **FR-05** | Complaints | Complaint Creation | Student / Faculty | Submits a complaint with title, description, `category_id`, and `location_id`. System sets initial status to `Pending` and default priority to `Medium` *(Assumption – see Section 16)*. Creates initial `ComplaintHistory` entry. | Returns `201 Created` with generated complaint ID, `Pending` status, and timestamp. Invalid category/location returns `404` or `422`. |
| **FR-06** | Complaints | View Own Complaints | Student / Faculty | Lists only complaints where `created_by == current_user.id`, ordered newest first, with status, priority, category, and location. | Student A never sees Student B's complaints. Empty list returns `200 OK` with `[]`. |
| **FR-07** | Complaints | View All Complaints | Administrator | Lists all complaints across the campus with reporter, category, location, priority, status, and currently assigned staff name. | Returns `200 OK` with all complaints. Non-admins receive `403 Forbidden`. |
| **FR-08** | Complaints | View Complaint Details | All Roles *(Scoped)* | Returns full details of a single complaint, including reporter info, category, location, current assignee, resolution remarks, and metadata. | Reporter sees own; Staff sees currently assigned; Admin sees any. Unauthorized access returns `403 Forbidden`; nonexistent ID returns `404`. |
| **FR-09** | Complaints | Complaint Filtering | All Roles *(Scoped)* | Supports query parameters to filter complaints by `status`, `priority`, `category_id`, and `location_id` (plus optional keyword search on title). Filters always stay within the user's permission scope. | Combined filters return matching records only (`AND` semantics). Invalid enum values return `422 Unprocessable Entity`. |
| **FR-10** | Priority | Priority Management | Administrator | Allows an Administrator to set or update a complaint's priority (`Low`, `Medium`, `High`, `Critical`). Records the change in complaint history. | Admin update returns `200 OK` and logs old/new priority. Non-admins receive `403 Forbidden`. Invalid priority returns `422`. |
| **FR-11** | Assignment | Staff Assignment & Reassignment | Administrator | Assigns an active Maintenance Staff user to a complaint. If status is `Pending`, status automatically changes to `Assigned`. If already `Assigned` or `In Progress`, previous active assignment record is marked inactive and a new assignment record is created to preserve reassignment history. Records change in `ComplaintHistory`. | Assigning inactive/non-staff user returns `400`/`422`. Assigning to a `Resolved` complaint returns `400`/`409`. Valid assignment creates a new `Assignment` row and updates complaint atomically. |
| **FR-12** | Assignment | View Assigned Complaints | Maintenance Staff | Lists only complaints actively assigned to the authenticated Maintenance Staff member. | Staff A cannot see Staff B's active assignments. Previously reassigned-away complaints no longer appear as active tasks. |
| **FR-13** | Status | Complaint Status Updates | Maintenance Staff | Allows the **currently assigned** staff member to transition status from `Assigned` → `In Progress` and from `In Progress` → `Resolved`. Optional remarks can accompany the update. | Valid transitions update the complaint and insert a `ComplaintHistory` entry. Skipping steps (e.g., `Pending` → `Resolved`) or modifying an unassigned complaint returns `400`/`409` or `403`. |
| **FR-14** | Resolution | Resolution Remarks | Maintenance Staff | Allows the assigned staff member to add/save resolution remarks when marking a complaint `Resolved` (and optionally update notes while `In Progress`). | Marking `Resolved` requires non-empty resolution remarks *(Assumption – see Section 16)*. Remarks are visible to the reporter and admin. |
| **FR-15** | History | Complaint History Tracking | All Roles *(Scoped)* | Returns chronological audit entries (old status, new status, changed by user, remark/note, timestamp) for a given complaint. | Every creation, status change, priority change, and assignment/reassignment produces an immutable history record. |
| **FR-16** | Dashboard | Role-Based Dashboard Statistics | All Roles | Returns aggregated counts tailored to the user's role: Student (own counts by status), Admin (campus totals by status and priority, unassigned count), Staff (assigned counts by status). | Counts accurately match database records for the authenticated user's scope. |
| **FR-17** | User Mgmt | User & Maintenance Staff Management | Administrator | Allows Administrator to list all users (filterable by role), create new Maintenance Staff accounts, list active Maintenance Staff for assignment dropdowns, and activate/deactivate staff accounts. | Created staff account has `maintenance_staff` role and hashed password. Deactivated staff cannot log in or receive new assignments. Non-admins receive `403 Forbidden`. |
| **FR-18** | Reference Data | Categories & Locations Lookup | All Authenticated Users | Provides lists of available maintenance categories (e.g., Electrical, Plumbing, Furniture, Equipment, Network) and campus locations (Building, Floor, Room). | Authenticated users receive active categories and locations (`200 OK`) to populate submission and filter dropdowns. |

---

## 8. Non-Functional Requirements

Targets below are calibrated realistically for a **three-member student academic project** running on a single laptop/server via Docker Compose. *(Assumption: Target scale is a single college campus prototype with < 500 users and < 5,000 complaints during evaluation.)*

| Category | Requirement ID | Requirement & Realistic Target |
| --- | --- | --- |
| **Security** | NFR-01 | Passwords must be hashed with a strong adaptive algorithm (e.g., `bcrypt`). Plain-text passwords must never be stored, logged, or returned in API responses. |
| **Security** | NFR-02 | All protected endpoints must validate JWT signature, expiration, and server-side RBAC. Frontend hiding of UI buttons is never treated as security. |
| **Security** | NFR-03 | All SQL access must use SQLAlchemy ORM parameterization to prevent SQL injection. Secrets (DB password, JWT secret key) must be supplied via environment variables. |
| **Performance** | NFR-04 | Under local Docker Compose testing (up to ~10–20 concurrent users), typical API read/write responses should complete in **< 500 ms** (excluding cold container startup). |
| **Reliability** | NFR-05 | Database transactions must guarantee atomicity for multi-table updates (e.g., creating a complaint + initial history record, or assigning staff + updating status + inserting history). |
| **Reliability** | NFR-06 | PostgreSQL data must survive container restarts via a persistent Docker named volume. |
| **Maintainability** | NFR-07 | Backend must follow a clear layered architecture (`routes` → `services` → `repositories` → `models`). Frontend must remain cleanly organized plain HTML, CSS, and modular JS without framework lock-in. |
| **Usability** | NFR-08 | UI must be clean, readable, and responsive on standard desktop (1280px+) and mobile viewports (375px+), with clear status badges, validation errors, and confirmation feedback. |
| **Data Integrity** | NFR-09 | Relational foreign keys, `NOT NULL` constraints, unique email constraints, and valid status/priority checks must be enforced in both Pydantic schemas and PostgreSQL. |
| **Scalability** | NFR-10 | Stateless JWT authentication and containerized FastAPI backend allow future horizontal scaling or cloud deployment without redesigning the API contract. |

---

## 9. Complaint Lifecycle

CampusFix uses four sequential statuses in Version 1:

1. **Pending** – Complaint submitted by Student/Faculty; awaiting Administrator review and assignment.
2. **Assigned** – Administrator has assigned the complaint to a Maintenance Staff member; awaiting work start.
3. **In Progress** – Assigned Maintenance Staff has started working on the issue.
4. **Resolved** – Maintenance Staff has completed the work and submitted resolution remarks.

### 9.1 State Transition Diagram

```mermaid
stateDiagram-v2
    [*] --> Pending : Student/Faculty submits complaint
    Pending --> Assigned : Admin assigns staff
    Assigned --> InProgress : Assigned Staff starts work
    InProgress --> Resolved : Assigned Staff completes work + remarks
    Assigned --> Assigned : Admin reassigns to another staff
    InProgress --> InProgress : Admin reassigns to another staff
    Resolved --> [*]
```

### 9.2 Allowed Transition Matrix

| Current Status | Next Status | Allowed Actor | Trigger / Condition |
| --- | --- | --- | --- |
| *(None)* | `Pending` | Student / Faculty | Creating a new complaint. |
| `Pending` | `Assigned` | Administrator | Assigning an active Maintenance Staff member. |
| `Assigned` | `Assigned` | Administrator | Reassigning to a different active Maintenance Staff member (records reassignment in history). |
| `Assigned` | `In Progress` | Assigned Maintenance Staff | Staff begins repair/maintenance work. |
| `In Progress` | `In Progress` | Administrator | Reassigning to a different active Maintenance Staff member (records reassignment in history). |
| `In Progress` | `Resolved` | Assigned Maintenance Staff | Staff completes work and provides resolution remarks. |

### 9.3 Lifecycle Business Rules

- Every new complaint **must** start with `Pending` status.
- Only **Administrators** can assign or reassign complaints.
- Assigning a `Pending` complaint automatically changes its status to `Assigned`.
- Only the **currently assigned** Maintenance Staff member can transition a complaint to `In Progress` or `Resolved`.
- Students and Faculty **cannot** change complaint status under any circumstances.
- Every status transition (and reassignment) **must** be recorded in `ComplaintHistory`.
- Any invalid status transition (e.g., `Pending` → `In Progress`, `Pending` → `Resolved`, `Assigned` → `Resolved`, `Resolved` → `In Progress`) **must** be rejected by the backend (`400 Bad Request` or `409 Conflict`).

---

## 10. Complaint Priority

Administrators manually assign priority in Version 1. Automatic or AI-based priority prediction is explicitly **not** included.

| Priority Level | Meaning / Suggested Operational Guideline |
| --- | --- |
| **Low** | Minor cosmetic or non-urgent issues that do not disrupt classes or safety (e.g., scuffed wall, loose minor trim). |
| **Medium** | Standard operational issues causing minor inconvenience with workarounds available (e.g., single broken chair, dim light). Default assigned on creation *(Assumption)*. |
| **High** | Significant disruption affecting a classroom, lab, or shared facility (e.g., non-working projector, classroom Wi-Fi outage). |
| **Critical** | Urgent safety hazard or major campus utility failure requiring immediate attention (e.g., exposed electrical wiring, severe water leak/flooding). |

---

## 11. User Workflows

### 11.1 Student / Faculty Submitting a Complaint

1. Student/Faculty registers or logs into CampusFix.
2. Navigates to **"Submit Complaint"** form on the dashboard.
3. Selects a **Category** (e.g., Electrical) and **Location** (e.g., Block A – Floor 2 – Room 204).
4. Enters a concise **Title** and detailed **Description**.
5. Clicks **Submit**.
6. Frontend sends `POST /api/v1/complaints` with JWT Bearer token.
7. Backend validates inputs, creates complaint (`Pending`, default priority `Medium`), records initial history entry, and returns `201 Created`.
8. UI displays confirmation and shows the new complaint in **"My Complaints"**.

### 11.2 Administrator Reviewing and Assigning a Complaint

1. Administrator logs into CampusFix and opens the **Admin Dashboard**.
2. Views campus-wide statistics and filters complaints by `Pending` status.
3. Opens a `Pending` complaint to inspect details, reporter, category, and location.
4. Sets an appropriate **Priority** (e.g., `High`).
5. Selects an active **Maintenance Staff** member from the dropdown and clicks **Assign**.
6. Backend validates admin role, staff status, and complaint state; creates an `Assignment` record; transitions complaint status from `Pending` to `Assigned`; logs entries in `ComplaintHistory`.
7. Complaint now appears in the assigned staff member's queue and shows `Assigned` status to the student.

### 11.3 Maintenance Staff Resolving a Complaint

1. Maintenance Staff logs in and views **"Assigned to Me"** complaints.
2. Opens an `Assigned` complaint to check location, priority, and issue description.
3. When beginning work, clicks **Start Work**, changing status from `Assigned` to `In Progress`.
4. After completing the physical repair, enters **Resolution Remarks** (e.g., *"Replaced faulty wall socket and tested voltage"*).
5. Clicks **Mark as Resolved**, changing status from `In Progress` to `Resolved`.
6. Backend validates assigned ownership and transition legality, updates complaint, saves resolution remarks, and records the transition in `ComplaintHistory`.

### 11.4 Student / Faculty Tracking the Resolution

1. Student/Faculty logs in and views **"My Complaints"**.
2. Checks dashboard summary counts (`Pending`, `Assigned`, `In Progress`, `Resolved`).
3. Clicks on a complaint to open its detail view.
4. Views current status badge, assigned priority, assigned staff name (when assigned), **Resolution Remarks** (when resolved), and the chronological **Status History** timeline.

---

## 12. User Stories

| ID | User Story | Acceptance Criteria |
| --- | --- | --- |
| **US-01** | As a **Student/Faculty**, I want to register an account and log in, so that I can securely submit and track maintenance complaints. | Registration hashes password and assigns `student_faculty` role. Login returns JWT token. |
| **US-02** | As a **Student/Faculty**, I want to submit a maintenance complaint with category, location, and description, so that the maintenance team knows what to fix and where. | Complaint saved with `Pending` status; initial history logged; confirmation shown in UI. |
| **US-03** | As a **Student/Faculty**, I want to view only my own complaints and their history, so that I can track progress without seeing other users' submissions. | List shows only own complaints; direct URL/API access to another user's complaint returns `403`. |
| **US-04** | As an **Administrator**, I want to view and filter all campus complaints by status, priority, category, and location, so that I can quickly identify urgent or unassigned issues. | Combined filters work accurately; campus-wide stats reflect database totals. |
| **US-05** | As an **Administrator**, I want to set complaint priority and assign or reassign maintenance staff, so that the right person handles the most urgent problems first. | Priority saved; new `Assignment` record created; previous active assignment deactivated on reassignment; history updated. |
| **US-06** | As an **Administrator**, I want to create and deactivate Maintenance Staff accounts, so that only authorized, active staff can receive work orders. | Created staff can log in; deactivated staff cannot log in or be assigned new complaints. |
| **US-07** | As a **Maintenance Staff** member, I want to view complaints assigned to me with location and priority details, so that I can plan my repair work effectively. | Only active assignments for the logged-in staff member appear. |
| **US-08** | As a **Maintenance Staff** member, I want to update complaint status (`In Progress` → `Resolved`) and add resolution remarks, so that administrators and reporters know the issue is fixed. | Invalid transitions are rejected; `Resolved` requires non-empty remarks; history records actor and timestamp. |

---

## 13. Use Cases

### UC-01: Submit Maintenance Complaint
- **Primary Actor**: Student / Faculty
- **Preconditions**: User is authenticated with `student_faculty` role; categories and locations exist in database.
- **Main Flow**:
  1. User opens complaint submission page.
  2. User enters title, description, selects category and location.
  3. System validates fields, inserts complaint (`Pending`, `Medium`), inserts initial `ComplaintHistory` row.
  4. System displays confirmation and complaint reference ID.
- **Alternative Flows**:
  - *A1 – Missing/Invalid Fields*: System returns `422` and highlights fields to correct.
  - *A2 – Nonexistent Category/Location*: System returns `404`/`422` and prevents creation.

### UC-02: Assign or Reassign Complaint to Maintenance Staff
- **Primary Actor**: Administrator
- **Preconditions**: User is authenticated as `admin`; complaint exists and is not `Resolved`; target staff user exists, has `maintenance_staff` role, and is active.
- **Main Flow**:
  1. Admin opens complaint detail page.
  2. Admin optionally updates priority.
  3. Admin selects an active Maintenance Staff member and confirms assignment.
  4. System deactivates any prior active assignment (if reassigning), creates a new `Assignment` row, sets status to `Assigned` (if previously `Pending`), and records `ComplaintHistory`.
- **Alternative Flows**:
  - *A1 – Complaint Already Resolved*: System rejects with `409 Conflict` / `400 Bad Request`.
  - *A2 – Target User Inactive or Not Staff*: System rejects with `400`/`422`.
  - *A3 – Non-Admin Actor*: System rejects with `403 Forbidden`.

### UC-03: Update Complaint Status and Resolve
- **Primary Actor**: Maintenance Staff
- **Preconditions**: User is authenticated as `maintenance_staff` and is the **currently active assignee** for the complaint.
- **Main Flow**:
  1. Staff opens an assigned complaint.
  2. If `Assigned`, staff transitions status to `In Progress`.
  3. After completing work, staff enters resolution remarks and transitions status to `Resolved`.
  4. System validates transition, persists status and remarks, and inserts `ComplaintHistory`.
- **Alternative Flows**:
  - *A1 – Invalid Transition* (e.g., `Assigned` → `Resolved` directly): System rejects with `400 Bad Request`.
  - *A2 – Missing Resolution Remarks on Resolve*: System rejects with `422 Unprocessable Entity`.
  - *A3 – Unassigned Staff or Reassigned-Away Staff*: System rejects with `403 Forbidden`.

### UC-04: Manage Maintenance Staff Accounts
- **Primary Actor**: Administrator
- **Preconditions**: User is authenticated as `admin`.
- **Main Flow**:
  1. Admin opens User/Staff Management view.
  2. Admin creates a new Maintenance Staff account (name, email, temporary password) or toggles an existing staff member's active status.
  3. System hashes password, persists changes, and updates staff list.
- **Alternative Flows**:
  - *A1 – Duplicate Email*: System rejects with `409 Conflict`.
  - *A2 – Non-Admin Actor*: System rejects with `403 Forbidden`.

---

## 14. Business Rules

1. **BR-01**: Every user must have a unique email address.
2. **BR-02**: Public self-registration only creates `student_faculty` accounts. Clients cannot self-assign `admin` or `maintenance_staff` roles.
3. **BR-03**: Administrator accounts are seeded/provisioned through controlled setup (environment variables or seed script), never via public registration.
4. **BR-04**: Deactivated users cannot log in, and deactivated Maintenance Staff cannot receive new complaint assignments.
5. **BR-05**: Every new complaint starts in `Pending` status.
6. **BR-06**: Default complaint priority on creation is `Medium` *(Assumption)* until an Administrator updates it.
7. **BR-07**: Only Administrators can set/change complaint priority.
8. **BR-08**: Only Administrators can assign or reassign complaints to Maintenance Staff.
9. **BR-09**: Assigning a `Pending` complaint automatically transitions its status to `Assigned`.
10. **BR-10**: Reassigning a complaint must preserve the previous `Assignment` record (`is_active = false`, `unassigned_at` timestamped) and create a new active `Assignment` record.
11. **BR-11**: A complaint may have at most **one active** assignment record at any time.
12. **BR-12**: Resolved complaints cannot be reassigned or transitioned backward in Version 1.
13. **BR-13**: Only the currently assigned Maintenance Staff member may update status from `Assigned` → `In Progress` and `In Progress` → `Resolved`.
14. **BR-14**: Students and Faculty cannot change complaint status, priority, or assignment.
15. **BR-15**: Marking a complaint `Resolved` requires non-empty resolution remarks *(Assumption)*.
16. **BR-16**: Every complaint creation, status change, priority change, and assignment/reassignment must append an immutable record to `ComplaintHistory`.
17. **BR-17**: Invalid status transitions must be rejected by the backend.

---

## 15. Success Criteria

Version 1 of CampusFix is considered **complete and ready for demonstration** when:

- [ ] Users can register (Student/Faculty), log in, and access only their role-authorized dashboards.
- [ ] A Student/Faculty user can submit a complaint, filter own complaints, track status, and read resolution remarks.
- [ ] An Administrator can view/filter all complaints, update priority, assign and reassign staff, view history, and create/deactivate staff accounts.
- [ ] A Maintenance Staff member can view assigned complaints, transition `Assigned` → `In Progress` → `Resolved`, and record resolution remarks.
- [ ] Backend rejects unauthorized role access (`403`) and invalid status transitions (`400`/`409`).
- [ ] Reassignment preserves prior assignment rows and complaint history shows the complete audit trail.
- [ ] Frontend uses **only** plain HTML, CSS, and JavaScript (no React or JS frameworks).
- [ ] Entire stack runs cleanly via `docker compose up` with persistent PostgreSQL data across restarts.
- [ ] GitHub Actions pipeline builds and pushes `campfix-backend` and `campfix-frontend` images to Docker Hub (no automatic remote deployment).
- [ ] Automated backend tests cover authentication, RBAC, complaint creation, assignment, and lifecycle transition validation.

---

## 16. Assumptions and Constraints

### 16.1 Constraints
- **Team Size**: Three-member student development team (Backend, Frontend, DevOps/Integration).
- **Frontend Constraint**: Strictly plain **HTML, CSS, and JavaScript** (no React, Vue, Angular, or frontend build frameworks), served by Nginx in Docker.
- **Backend & DB Stack**: Python, FastAPI, SQLAlchemy ORM, Pydantic, PostgreSQL.
- **Deployment & CI/CD**: Docker, Docker Compose (two application containers: `frontend`, `backend` connecting to locally installed Windows host PostgreSQL via `host.docker.internal`), Git/GitHub, GitHub Actions, Docker Hub.
- **Academic Timeline**: Scope intentionally excludes enterprise complexity (microservices, Redis, Celery, Kubernetes, OAuth/SSO, file object stores).

### 16.2 Explicit Assumptions (Pending Team Confirmation)
1. **Unified Reporter Role**: Students and Faculty share one role (`student_faculty`) in V1 because their stated permissions are identical.
2. **Default Initial Priority**: New complaints default to `Medium` when created so the column is always valid; Administrators update it during review.
3. **Mandatory Resolution Remarks**: Staff must enter non-empty remarks when changing status to `Resolved`.
4. **No Admin Submission**: Only `student_faculty` users submit complaints in V1; Administrators manage and monitor them.
5. **No Photo Uploads**: V1 relies on structured text, category, and location rather than file uploads.
6. **Pre-seeded Categories & Locations**: Initial categories and locations are seeded into PostgreSQL; full Admin CRUD UI for locations/categories can be added if time permits.
7. **Token-Based Sessions Only**: Stateless JWT access tokens are used without refresh tokens or server-side session tables for V1 simplicity.

### 16.3 Open Design Decisions for Team Approval
- Should **Administrators** also be able to submit complaints, or only `student_faculty`?
- Should **Administrators** be allowed to mark a complaint `Resolved` as an emergency override, or strictly only the assigned Maintenance Staff?
- Should **Students/Faculty** have the ability to edit or delete a complaint while it is still `Pending`?
- Should **Reassigning** an `In Progress` complaint keep its status as `In Progress` or reset it back to `Assigned` so the new staff member explicitly clicks "Start Work"?
- Should `Student` and `Faculty` be distinguished with a separate `user_type` profile label (while keeping identical permissions) for reporting/display?
