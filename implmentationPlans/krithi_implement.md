# Member 2 Implementation Plan – Krithi

| Field | Value |
| --- | --- |
| **Team Member** | **Krithi** |
| **Role** | Frontend Developer (Plain HTML, CSS & JavaScript) |
| **Branch** | `feature/frontend` |
| **Owned Paths** | `frontend/**` *(excluding `frontend/Dockerfile`, `frontend/nginx.conf`, and `frontend/.dockerignore`)* |
| **Do NOT Modify Directly** | `backend/**`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml`, `.github/workflows/**` |
| **Source of Truth** | [PRD.md](../docs/PRD.md) · [SYSTEM_ARCHITECTURE.md](../docs/SYSTEM_ARCHITECTURE.md) · [TEAM_INTEGRATION_PLAN.md](./TEAM_INTEGRATION_PLAN.md) |

> **Strict Technology Constraint**: Use **only plain HTML, CSS, and vanilla JavaScript** (ES modules or standard scripts). **Do NOT use React, Vue, Angular, Tailwind build steps, npm bundlers, or any frontend frameworks.** Nginx will serve the files directly as static assets.

---

## Mandatory Frontend Integration Rules
1. Follow the exact endpoint paths, HTTP methods, enum strings, and JSON keys in [TEAM_INTEGRATION_PLAN.md](./TEAM_INTEGRATION_PLAN.md) Section E. **Do not invent API endpoints or rename fields.**
2. Keep the backend URL configurable in one place: `frontend/js/config.js` (e.g., `API_BASE_URL` = `/api/v1` for Docker/Nginx proxy, or `http://localhost:8000/api/v1` for standalone local testing).
3. Never connect directly to PostgreSQL.
4. Never store passwords, secret keys, or admin credentials in frontend code.
5. Handle **all four UI states** cleanly on every view: **loading**, **empty**, **success**, and **error**.
6. Implement role-based UI navigation and redirects, **but remember frontend role checks are UX only—never a security boundary** (the FastAPI backend enforces real RBAC).
7. Use `mockData.js` strictly while Purusouthanan finishes the backend. During Phase 9, switch cleanly to live API calls and remove mock fallbacks from active flows.

---

## Target Frontend Directory Structure

```text
frontend/
├── index.html                   # Landing / smart redirect to login or role dashboard
├── login.html                   # Sign-in page (all roles)
├── register.html                # Student / Faculty registration page
├── student-dashboard.html       # Student / Faculty dashboard + My Complaints
├── submit-complaint.html        # New complaint submission form
├── admin-dashboard.html         # Admin overview, all complaints, filters & staff mgmt
├── staff-dashboard.html         # Maintenance Staff assigned complaints queue
├── complaint-detail.html        # Shared detail view (role-aware actions + history timeline)
├── css/
│   ├── variables.css            # Colors, typography, spacing, shadows, border-radius
│   ├── base.css                 # Reset, layout grid, navbar/sidebar, responsive rules
│   ├── components.css           # Cards, buttons, forms, tables, badges, modals, toasts
│   └── pages.css                # Page-specific tweaks (auth card, timeline, dashboard)
├── js/
│   ├── config.js                # API_BASE_URL & USE_MOCK toggle
│   ├── api.js                   # Centralized fetch wrapper (adds JWT, handles 401/errors)
│   ├── auth.js                  # Login/register helpers, token storage, logout, guards
│   ├── ui.js                    # Reusable DOM helpers (badges, toast, loader, navbar)
│   ├── mockData.js              # Temporary mock JSON matching Section E contract
│   ├── student.js               # Student dashboard & complaint submission logic
│   ├── admin.js                 # Admin dashboard, filters, assignment & staff mgmt logic
│   ├── staff.js                 # Staff queue, status transitions & remarks logic
│   └── complaintDetail.js       # Shared detail view, history timeline & role actions
└── assets/
    └── (optional logo SVG / favicon)
```

---

## Phase 1: Frontend Project Setup

1. **Objective**: Create the clean static folder structure, configurable API layer skeleton, and local preview workflow.
2. **Exact Implementation Tasks**:
   - Create/checkout `feature/frontend` branch from `main`.
   - Create `frontend/` subdirectories (`css/`, `js/`, `assets/`).
   - Create `js/config.js` exporting `API_BASE_URL` (default `http://localhost:8000/api/v1` for local dev, easy one-line switch to `/api/v1` for Docker/Nginx) and `USE_MOCK` flag (`true` initially, `false` in Phase 9).
   - Create `js/mockData.js` mirroring exact JSON shapes from [TEAM_INTEGRATION_PLAN.md](./TEAM_INTEGRATION_PLAN.md) Section E (users, categories, locations, complaints in all 4 statuses, history entries, dashboard stats).
   - Create `index.html` checking token/role and redirecting appropriately (or showing a clean CampusFix welcome card with Login / Register links).
3. **Files to Create**: `frontend/index.html`, `frontend/js/config.js`, `frontend/js/mockData.js`, empty folder placeholders.
4. **Page Structure**: Simple centered entry page with CampusFix branding and action buttons.
5. **Components**: Header/logo stub, primary action buttons.
6. **API Endpoints to Consume**: None yet (contract defined in `mockData.js`).
7. **Expected Output**: Opening `index.html` via VS Code Live Server (`http://127.0.0.1:5500/frontend/`) loads with zero console errors.
8. **Testing Procedure**: Open browser DevTools → Console; verify zero JS errors or 404s.
9. **Definition of Done**:
   - Folder structure matches blueprint.
   - `config.js` centralizes `API_BASE_URL` and `USE_MOCK`.
   - No frameworks or `package.json` introduced.
10. **Git Commit Milestone**: `feat(frontend): scaffold static HTML/CSS/JS project and mock data`

---

## Phase 2: Design System & Reusable Components

1. **Objective**: Establish a cohesive, responsive visual design system shared across all three role dashboards so every screen looks like one unified product.
2. **Exact Implementation Tasks**:
   - Define `css/variables.css`: neutral light background, clean surface cards, primary campus accent color, typography scale, consistent spacing, and semantic colors for:
     - Status badges: `Pending` (amber/yellow), `Assigned` (blue), `In Progress` (indigo/purple), `Resolved` (green).
     - Priority badges: `Low` (slate/gray), `Medium` (blue), `High` (orange), `Critical` (red).
   - Build `css/base.css` with CSS Grid/Flexbox responsive layout (desktop 1280px+, tablet, mobile 375px+).
   - Build `css/components.css`: stat cards, data tables (horizontal scroll on mobile), forms with inline error text, buttons (primary, secondary, danger, disabled), modal dialog, toast notifications, loading spinner, empty state box, and vertical history timeline.
   - Build `js/ui.js` with reusable helper functions: `renderNavbar(user)`, `statusBadge(status)`, `priorityBadge(priority)`, `formatDate(isoString)`, `showToast(message, type)`, `showLoading(container)`, `showEmpty(container, message)`, `showError(container, message)`, and `escapeHtml(text)` (prevents XSS when rendering user-submitted descriptions/remarks).
3. **Files to Create**: `css/variables.css`, `css/base.css`, `css/components.css`, `css/pages.css`, `js/ui.js`.
4. **Page Structure**: Shared top navigation bar (brand, active role label, user name, Logout button) + responsive main content container.
5. **Components**: Navbar, StatCard, Badge, FilterBar, Table, Modal, Toast, Timeline, Loader, EmptyState.
6. **API Endpoints to Consume**: None yet.
7. **Expected Output**: Reusable CSS tokens and JS DOM helpers ready for all pages.
8. **Testing Procedure**: Test `escapeHtml("<script>alert(1)</script>")` returns escaped text; visually inspect badge contrast and mobile layout at 375px width.
9. **Definition of Done**:
   - All components documented briefly in CSS comments.
   - Zero XSS-unsafe raw `innerHTML` interpolation for user input.
10. **Git Commit Milestone**: `feat(frontend): build design system CSS and reusable UI helpers`

---

## Phase 3: Login & Registration Screens

1. **Objective**: Build clean authentication screens with client-side validation, error messaging, token handling, and role-based post-login redirects.
2. **Exact Implementation Tasks**:
   - Build `login.html`: email, password, show/hide password toggle, inline validation, error banner, submit button with loading state, link to `register.html`.
   - Build `register.html`: full name, email, department (optional), password (min 8 chars), confirm password check, error banner, link to `login.html`.
   - Build `js/api.js`: centralized `apiFetch(endpoint, options)` attaching `Authorization: Bearer <token>`, parsing JSON, throwing readable error messages from `detail`, and redirecting to `login.html` on `401`.
   - Build `js/auth.js`: store/retrieve/clear token & user profile (`localStorage`), `requireAuth(allowedRoles)` page guard (redirects unauthorized role to their own dashboard), `redirectByRole(role)`:
     - `student_faculty` → `student-dashboard.html`
     - `admin` → `admin-dashboard.html`
     - `maintenance_staff` → `staff-dashboard.html`
3. **Files to Create**: `login.html`, `register.html`, `js/api.js`, `js/auth.js`.
4. **Page Structure**: Centered auth card on subtle campus background, form fields, submit button, secondary link.
5. **Components**: Form inputs, inline error text, alert banner, loading button.
6. **API Endpoints to Consume**:
   - `POST /api/v1/auth/register`
   - `POST /api/v1/auth/login`
   - `GET /api/v1/auth/me`
7. **Expected Output**: Logging in with mock users redirects correctly to Student, Admin, or Staff dashboard; Logout clears stored token and returns to `login.html`.
8. **Testing Procedure**: Test empty fields, invalid email, short password, mismatched confirm password, valid/invalid login (mocked), and visiting a protected page without token.
9. **Definition of Done**:
   - Zero hardcoded credentials left in JS (except clearly isolated mock login helper inside `mockData.js` if used).
   - Clean loading and error states on both pages.
10. **Git Commit Milestone**: `feat(frontend): add login, registration, api wrapper, and auth guards`

---

## Phase 4: Student / Faculty Dashboard

1. **Objective**: Build the Student/Faculty home dashboard showing personal summary stats, quick submit CTA, and personal complaint tracking list.
2. **Exact Implementation Tasks**:
   - Build `student-dashboard.html` guarded by `requireAuth(["student_faculty"])`.
   - Display 5 stat cards: Total, Pending, Assigned, In Progress, Resolved.
   - Add prominent **"+ Submit Complaint"** button linking to `submit-complaint.html`.
   - Add filter controls (Status, Priority, Category, Location, Search) and a clean responsive table showing ID, Title, Category, Location, Priority badge, Status badge, Created Date, and **"View Details"** link (`complaint-detail.html?id={id}`).
   - Implement `js/student.js` handling loading, empty ("No complaints yet"), success, and error states.
3. **Files to Create**: `student-dashboard.html`, `js/student.js`.
4. **Page Structure**: Navbar → Page header + CTA → Stat cards row → Filter bar → Complaints table.
5. **Components**: Navbar, StatCards, FilterBar, Badges, Table, EmptyState, Loader.
6. **API Endpoints to Consume**:
   - `GET /api/v1/dashboard/student`
   - `GET /api/v1/complaints/me`
   - `GET /api/v1/categories`, `GET /api/v1/locations`
7. **Expected Output**: Student/Faculty sees personal summary counts and filterable complaints list.
8. **Testing Procedure**: Test each filter, combine filters, verify empty state when filter matches nothing, check mobile responsiveness.
9. **Definition of Done**:
   - All four UI states implemented.
   - Links open `complaint-detail.html?id=...`.
10. **Git Commit Milestone**: `feat(frontend): implement student dashboard and complaint tracking list`

---

## Phase 5: Administrator Dashboard & Staff Management

1. **Objective**: Build the Administrator dashboard to monitor campus-wide stats, review/filter all complaints, and manage Maintenance Staff accounts.
2. **Exact Implementation Tasks**:
   - Build `admin-dashboard.html` guarded by `requireAuth(["admin"])`.
   - Display campus stat cards: Total, Pending, Assigned, In Progress, Resolved, Active Staff, plus priority breakdown (`Low`, `Medium`, `High`, `Critical`).
   - Add tabbed layout: **"All Complaints"** tab and **"Manage Staff"** tab.
   - **All Complaints tab**: filter bar (`status`, `priority`, `category_id`, `location_id`, `search`) + table showing ID, Title, Reporter, Category, Location, Priority, Status, Assigned Staff, Actions (**Manage / View**).
   - **Manage Staff tab**: list of Maintenance Staff with Active/Inactive badge, Activate/Deactivate toggle button, and **"+ Add Staff Member"** modal (full name, email, department, temporary password).
   - Implement `js/admin.js`.
3. **Files to Create**: `admin-dashboard.html`, `js/admin.js`.
4. **Page Structure**: Navbar → Header → Stats Grid → Tabs (`All Complaints` | `Manage Staff`) → Table + Modal.
5. **Components**: StatCards, PrioritySummary, Tabs, FilterBar, Table, CreateStaffModal, ToggleButton, Toast.
6. **API Endpoints to Consume**:
   - `GET /api/v1/dashboard/admin`
   - `GET /api/v1/complaints`
   - `GET /api/v1/users/staff`
   - `POST /api/v1/users/staff`
   - `PATCH /api/v1/users/{id}/status`
   - `GET /api/v1/categories`, `GET /api/v1/locations`
7. **Expected Output**: Admin views all campus complaints, filters efficiently, creates staff accounts, and toggles staff active state.
8. **Testing Procedure**: Verify tab switching, creating a staff account in modal (with duplicate email error handling), and toggling status.
9. **Definition of Done**:
   - Admin dashboard matches shared design system.
   - Deactivated staff clearly labeled and unavailable in assignment dropdowns.
10. **Git Commit Milestone**: `feat(frontend): implement admin dashboard and staff management UI`

---

## Phase 6: Maintenance Staff Dashboard

1. **Objective**: Build the focused task queue for Maintenance Staff displaying only their actively assigned complaints.
2. **Exact Implementation Tasks**:
   - Build `staff-dashboard.html` guarded by `requireAuth(["maintenance_staff"])`.
   - Display 4 stat cards: Total Assigned, Assigned, In Progress, Resolved.
   - Add filter bar (Status, Priority, Category, Location).
   - Render assigned complaints table with **exact campus location** highlighted (Building – Floor – Room), Priority badge, Status badge, and **"Open Task"** link (`complaint-detail.html?id={id}`).
   - Implement `js/staff.js`.
3. **Files to Create**: `staff-dashboard.html`, `js/staff.js`.
4. **Page Structure**: Navbar → Header → StatCards → FilterBar → Assigned Tasks Table.
5. **Components**: Navbar, StatCards, FilterBar, LocationTag, Badges, Table, EmptyState.
6. **API Endpoints to Consume**:
   - `GET /api/v1/dashboard/staff`
   - `GET /api/v1/assignments/me`
   - `GET /api/v1/categories`, `GET /api/v1/locations`
7. **Expected Output**: Staff clearly sees assigned work sorted/prioritized with location details.
8. **Testing Procedure**: Test empty queue state, status filter (`In Progress` vs `Resolved`), and navigation to task detail.
9. **Definition of Done**:
   - Staff UI exposes zero admin-only or student-only controls.
   - **Checkpoint CP-4 ready** (after Phase 7 & 8).
10. **Git Commit Milestone**: `feat(frontend): implement maintenance staff dashboard`

---

## Phase 7: Complaint Submission Form

1. **Objective**: Build a clear, validated form for Students/Faculty to submit new maintenance complaints.
2. **Exact Implementation Tasks**:
   - Build `submit-complaint.html` guarded by `requireAuth(["student_faculty"])`.
   - Form fields: Title (required, max 150 chars), Category dropdown (populated from `/categories`), Location dropdown (formatted `Building – Floor – Room` from `/locations`), Description textarea (required).
   - Show helper notice: *"New complaints start as Pending and are reviewed by Campus Administration."*
   - Disable submit button while request is in flight; on `201 Created`, show toast and redirect to `student-dashboard.html` (or new complaint detail).
   - Add form submission handler to `js/student.js`.
3. **Files to Create**: `submit-complaint.html`, update `js/student.js`.
4. **Page Structure**: Navbar → Back link → Centered form card → Submit / Cancel actions.
5. **Components**: Dropdown selects, character counter, inline validation, Toast.
6. **API Endpoints to Consume**:
   - `GET /api/v1/categories`
   - `GET /api/v1/locations`
   - `POST /api/v1/complaints`
7. **Expected Output**: Submitting valid form adds complaint and shows confirmation.
8. **Testing Procedure**: Verify empty submission blocked, dropdowns load properly, server error message displayed cleanly.
9. **Definition of Done**:
   - Matches exact `ComplaintCreate` payload (`title`, `description`, `category_id`, `location_id`).
10. **Git Commit Milestone**: `feat(frontend): add complaint submission form with validation`

---

## Phase 8: Complaint Detail, Assignment & Status Update Interfaces

1. **Objective**: Build the shared `complaint-detail.html` page that adapts actions by user role and displays the complete complaint history timeline.
2. **Exact Implementation Tasks**:
   - Build `complaint-detail.html` (accessible to all authenticated roles; redirects back on `403` error).
   - Display full metadata: Title, Description, Reporter info, Category, Building/Floor/Room, Current Status badge, Priority badge, Assigned Staff name, Resolution Remarks box, Created/Updated/Resolved timestamps.
   - **Chronological History Timeline**: renders every `complaint_history` event (`CREATED`, `ASSIGNED`, `REASSIGNED`, `PRIORITY_CHANGE`, `STATUS_CHANGE`, `REMARKS_UPDATED`) with actor, timestamp, and remarks.
   - **Admin-Only Action Panel**:
     - Priority selector (`Low`, `Medium`, `High`, `Critical`) + optional note + **Update Priority** button.
     - Active Staff selector (loaded from `/users/staff?is_active=true`) + optional note + **Assign / Reassign Staff** button (disabled if complaint is `Resolved`).
     - Collapsible **Assignment History** list showing prior deactivated assignments.
   - **Maintenance Staff-Only Action Panel**:
     - If status is `Assigned`: prominent **"Start Work (In Progress)"** button.
     - If status is `In Progress`: **Resolution Remarks** textarea (required!) + **"Mark as Resolved"** button.
     - If status is `Resolved`: read-only resolution banner with option to update remarks if desired.
   - **Student/Faculty View**: Read-only status tracker + Resolution Remarks highlight when resolved (zero edit/status controls).
   - Implement `js/complaintDetail.js`.
3. **Files to Create**: `complaint-detail.html`, `js/complaintDetail.js`.
4. **Page Structure**: Navbar → Back to Dashboard → 2-column grid (Left: Details + Resolution Remarks + History Timeline; Right: Role Action Panel).
5. **Components**: MetadataCard, ResolutionBanner, HistoryTimeline, PriorityForm, AssignmentForm, StatusActionCard, AssignmentHistoryList.
6. **API Endpoints to Consume**:
   - `GET /api/v1/complaints/{id}`
   - `GET /api/v1/complaints/{id}/history`
   - `PATCH /api/v1/complaints/{id}/priority` *(admin)*
   - `POST /api/v1/complaints/{id}/assign` *(admin)*
   - `GET /api/v1/complaints/{id}/assignments` *(admin)*
   - `GET /api/v1/users/staff?is_active=true` *(admin)*
   - `PATCH /api/v1/complaints/{id}/status` *(staff)*
   - `PATCH /api/v1/complaints/{id}/remarks` *(staff)*
7. **Expected Output**: Every role sees the exact right detail view and actions; timeline updates immediately after any action.
8. **Testing Procedure**: Open complaint as Student (read-only), Admin (assign & priority enabled), and Staff (only valid next transition button shown). Test blank remarks validation before resolving.
9. **Definition of Done**:
   - All role-conditional UI panels implemented.
   - **Checkpoint CP-4 complete.**
10. **Git Commit Milestone**: `feat(frontend): add complaint detail, assignment, status update, and timeline`

---

## Phase 9: Live FastAPI Backend Integration

1. **Objective**: Replace mock data with live FastAPI REST calls and verify every user flow end-to-end against real PostgreSQL data.
2. **Exact Implementation Tasks**:
   - Wait for Purusouthanan to merge Phases 1–7 to `main` (or expose backend locally at `http://localhost:8000`).
   - Switch `USE_MOCK = false` in `frontend/js/config.js` (keep `API_BASE_URL` configurable for both local dev and Nginx `/api/v1`).
   - Verify every endpoint path, query param, and response field matches live FastAPI JSON (log/report any mismatch to Purusouthanan instead of editing `backend/`).
   - Verify CORS works without browser console errors.
   - Test error handling for real `401` (expired token redirect), `403` (forbidden banner), `404` (complaint not found), `409` (duplicate email / resolved reassignment), and `422` (validation messages).
3. **Files to Modify**: `frontend/js/config.js`, minor payload/field adjustments inside `frontend/js/*.js` only.
4. **Dependencies**: Purusouthanan's backend merged to `main` (or running locally).
5. **Expected Output**: Full live Student → Admin → Staff → Student flow persists in PostgreSQL across page refreshes.
6. **Testing Procedure**: Run complete walkthrough in browser with DevTools Network tab open checking status codes (`200`, `201`, `4xx`).
7. **Definition of Done**:
   - Live app works with `USE_MOCK = false`.
   - Zero console errors, zero 404 assets, zero broken links.
   - **Checkpoint CP-5 complete.**
8. **Git Commit Milestone**: `feat(frontend): integrate all dashboards and forms with live FastAPI backend`

---

## Phase 10: Frontend Testing & Delivery

1. **Objective**: Perform cross-browser, responsive, and role-based QA; coordinate with Mukundhan on Nginx static serving; merge `feature/frontend` into `main`.
2. **Exact Implementation Tasks**:
   - Test entire UI on desktop (1280px+) and mobile viewport (375px) in DevTools.
   - Verify every form validation, empty state, error state, loading spinner, and logout flow.
   - Verify no `mockData.js` calls occur when `USE_MOCK = false`, and verify no hardcoded passwords/secrets exist in `frontend/`.
   - Confirm entrypoint (`index.html`) and `API_BASE_URL` compatibility with Mukundhan's Nginx config.
   - Open PR `feature/frontend` → `main` for Purusouthanan's review and merge.
3. **Files to Create / Update**: Bug fixes in `frontend/` only; brief `frontend/README.md` if helpful.
4. **Dependencies**: Phase 9 complete.
5. **Expected Output**: Clean, tested, framework-free frontend merged into `main`.
6. **Testing Procedure**: Full manual checklist covering all 3 roles + unauthorized access redirect checks.
7. **Definition of Done**:
   - Zero React/framework dependencies.
   - Responsive across desktop and mobile.
   - `feature/frontend` merged into `main`.
8. **Git Commit Milestone**: `chore(frontend): polish responsiveness, QA fixes, and finalize frontend`
