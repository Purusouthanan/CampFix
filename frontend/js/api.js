/* ==========================================================================
   Centralized API Wrapper (api.js)
   Attaches JWT Authorization header, parses JSON errors, and redirects on 401.
   When CONFIG.USE_MOCK is true, delegates requests to mockApiRequest().
   ========================================================================== */

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// Turn FastAPI error JSON into a readable message string
function extractErrorMessage(data, fallbackStatus) {
  if (!data) return `Request failed (HTTP ${fallbackStatus}).`;
  if (typeof data.detail === "string") return data.detail;

  // FastAPI 422 validation errors return an array of objects
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail
      .map((err) => {
        const field = Array.isArray(err.loc) ? err.loc[err.loc.length - 1] : "field";
        return `${field}: ${err.msg}`;
      })
      .join(" | ");
  }

  return `Request failed (HTTP ${fallbackStatus}).`;
}

// Main helper used by all pages
async function apiFetch(endpoint, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const body = options.body;

  // Mock mode bypasses fetch() and runs against localStorage mock data
  if (CONFIG.USE_MOCK) {
    if (typeof mockApiRequest !== "function") {
      throw new ApiError("mockData.js is not loaded while USE_MOCK is true.", 500);
    }
    return mockApiRequest(endpoint, method, body);
  }

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${CONFIG.API_BASE_URL}${endpoint}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    throw new ApiError(
      "Cannot reach the server. Please check that the backend is running.",
      0
    );
  }

  // Handle expired or invalid token globally
  if (response.status === 401 && !endpoint.startsWith("/auth/login")) {
    clearSession();
    window.location.href = "login.html";
    throw new ApiError("Your session has expired. Please log in again.", 401);
  }

  // Parse JSON body when present
  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (!response.ok) {
    throw new ApiError(extractErrorMessage(data, response.status), response.status);
  }

  return data;
}
