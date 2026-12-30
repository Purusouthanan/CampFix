/* ==========================================================================
   CampusFix Frontend Configuration (config.js)
   Update API_BASE_URL and USE_MOCK in this single file only.
   ========================================================================== */

const CONFIG = {
  // For local standalone FastAPI dev: "http://localhost:8000/api/v1"
  // For Docker Compose + Nginx proxy: "/api/v1"
  API_BASE_URL: "http://localhost:8000/api/v1",

  // true  -> Uses frontend/js/mockData.js (no backend required)
  // false -> Sends live HTTP requests to the FastAPI backend
  USE_MOCK: true,
};
