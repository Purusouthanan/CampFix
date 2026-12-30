/* ==========================================================================
   Authentication Helpers & Role Page Guards (auth.js)
   Manages JWT token + user profile in localStorage and redirects by role.
   NOTE: Frontend role checks are UX only; the FastAPI backend enforces RBAC.
   ========================================================================== */

const TOKEN_KEY = "campusfix_access_token";
const USER_KEY = "campusfix_user";
const DISPLAY_LABELS_KEY = "campusfix_display_labels";

// Frontend-only Student/Faculty label stored in localStorage by email
// (Backend stores a single combined role: "student_faculty")
function saveUserDisplayLabel(email, label) {
  if (!email || !["Student", "Faculty"].includes(label)) return;
  const map = loadDisplayLabels();
  map[String(email).trim().toLowerCase()] = label;
  localStorage.setItem(DISPLAY_LABELS_KEY, JSON.stringify(map));
}

function loadDisplayLabels() {
  try {
    return JSON.parse(localStorage.getItem(DISPLAY_LABELS_KEY) || "{}");
  } catch {
    return {};
  }
}

function getUserDisplayLabel(user) {
  if (!user || user.role !== "student_faculty") return null;
  const key = String(user.email || "").trim().toLowerCase();
  const saved = loadDisplayLabels()[key];
  if (saved === "Student" || saved === "Faculty") return saved;
  if (CONFIG.USE_MOCK && typeof MOCK_DISPLAY_LABELS === "object" && MOCK_DISPLAY_LABELS[key]) {
    return MOCK_DISPLAY_LABELS[key];
  }
  return null;
}

function saveSession(accessToken, user) {
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function getDashboardUrl(role) {
  if (role === "admin") return "admin-dashboard.html";
  if (role === "maintenance_staff") return "staff-dashboard.html";
  return "student-dashboard.html";
}

function redirectByRole(role) {
  window.location.href = getDashboardUrl(role);
}

function logout() {
  clearSession();
  window.location.href = "login.html";
}

// Protect a page: redirects unauthenticated users to login.html,
// and unauthorized roles to their own dashboard.
function requireAuth(allowedRoles = []) {
  const token = getToken();
  const user = getStoredUser();

  if (!token || !user) {
    window.location.href = "login.html";
    return null;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    redirectByRole(user.role);
    return null;
  }

  return user;
}

// API Auth Calls
async function loginUser(email, password) {
  const result = await apiFetch("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  saveSession(result.access_token, result.user);
  return result.user;
}

async function registerUser(payload) {
  return apiFetch("/auth/register", {
    method: "POST",
    body: payload,
  });
}

// Optional check against /auth/me to refresh stored user profile
async function fetchCurrentUser() {
  const user = await apiFetch("/auth/me");
  const token = getToken();
  if (token) saveSession(token, user);
  return user;
}
