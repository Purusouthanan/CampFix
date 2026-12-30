/* ==========================================================================
   CampusFix Frontend Configuration (config.js)
   Update API_BASE_URL and USE_MOCK in this single file only.
   ========================================================================== */

const isStandaloneStaticServer =
  ["localhost", "127.0.0.1"].includes(window.location.hostname) &&
  ["5500", "5501", "5173"].includes(window.location.port);

const CONFIG = {
  // Behind Docker Compose + Nginx (port 80, 3000, etc.) -> same-origin "/api/v1" proxy
  // Standalone local static server (e.g. VS Code Live Server :5500) -> FastAPI on :8000
  API_BASE_URL: isStandaloneStaticServer
    ? `${window.location.protocol}//${window.location.hostname}:8000/api/v1`
    : "/api/v1",

  // false -> Sends live HTTP requests to the FastAPI backend
  USE_MOCK: false,
};
