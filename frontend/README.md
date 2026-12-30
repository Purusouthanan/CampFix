# CampusFix Frontend

Plain HTML, CSS, and vanilla JavaScript frontend built as specified in `implmentationPlans/krithi_implement.md`. No frameworks, npm packages, or build steps are required.

## Quick Run (Mock Mode)
1. Open `frontend/index.html` with VS Code Live Server (or any static HTTP server, e.g. `python -m http.server 5500` inside `frontend/`).
2. By default `USE_MOCK` is `true` in `js/config.js`, so all flows work immediately using `localStorage`-backed mock data.
3. Demo accounts (any non-empty password works in mock mode):
   - **Student / Faculty:** `ananya.sharma@college.edu`
   - **Administrator:** `admin@college.edu`
   - **Maintenance Staff:** `ramesh.k@college.edu`

## Switch to Live FastAPI Backend
Open `frontend/js/config.js` and update:
```js
const CONFIG = {
  API_BASE_URL: "http://localhost:8000/api/v1", // use "/api/v1" behind Nginx
  USE_MOCK: false,
};
```
When `USE_MOCK` is `false`, `js/api.js` sends real JWT-authenticated `fetch()` requests and never calls `mockData.js`.

## Structure
- **Pages:** `index.html`, `login.html`, `register.html`, `student-dashboard.html`, `submit-complaint.html`, `admin-dashboard.html`, `staff-dashboard.html`, `complaint-detail.html`
- **Styles (`css/`):** `variables.css` (warm ivory & terracotta palette, no navy/teal), `base.css`, `components.css`, `pages.css`
- **Scripts (`js/`):** `config.js`, `ui.js`, `auth.js`, `api.js`, `mockData.js`, `student.js`, `admin.js`, `staff.js`, `complaintDetail.js`
- **Assets (`assets/`):** `logo.svg`
