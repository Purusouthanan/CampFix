/* ==========================================================================
   Reusable UI Helpers (ui.js)
   Theme Toggle, Navbar, Badges, Date Formatting, Toasts, UI States & XSS Escaping
   ========================================================================== */

const THEME_KEY = "campusfix_theme";

function getPreferredTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return "light";
}

function getThemeToggleLabel(theme) {
  return theme === "dark" ? "☀️ Light" : "🌙 Dark";
}

function applyTheme(theme) {
  const resolved = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", resolved);
  localStorage.setItem(THEME_KEY, resolved);
  document.querySelectorAll(".theme-toggle").forEach((btn) => {
    btn.textContent = getThemeToggleLabel(resolved);
    btn.setAttribute("aria-label", `Switch to ${resolved === "dark" ? "light" : "dark"} mode`);
    btn.setAttribute("aria-pressed", String(resolved === "dark"));
  });
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || getPreferredTheme();
  applyTheme(current === "dark" ? "light" : "dark");
}

function createThemeToggleHtml(extraClass = "") {
  const current = document.documentElement.getAttribute("data-theme") || getPreferredTheme();
  return `<button type="button" class="theme-toggle ${extraClass}" data-theme-toggle aria-label="Switch to ${current === "dark" ? "light" : "dark"} mode" aria-pressed="${current === "dark"}">${getThemeToggleLabel(current)}</button>`;
}

function bindThemeToggles(scope = document) {
  scope.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    if (btn.dataset.bound === "true") return;
    btn.dataset.bound = "true";
    btn.addEventListener("click", toggleTheme);
  });
}

// Apply saved theme immediately on script load
applyTheme(getPreferredTheme());

// Add floating toggle on pages without a navbar (e.g., login.html, register.html)
document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("navbar-root") && !document.querySelector("[data-theme-toggle]")) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = createThemeToggleHtml("auth-theme-toggle");
    document.body.appendChild(wrapper.firstElementChild);
  }
  bindThemeToggles(document);
});

// Escape user-provided strings before inserting into HTML (prevents XSS)
function escapeHtml(text) {
  if (text === null || text === undefined) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Convert backend role string to readable label (shows Student/Faculty when known)
function formatRole(role, user = null) {
  if (role === "admin") return "Administrator";
  if (role === "maintenance_staff") return "Maintenance Staff";
  if (role === "student_faculty") {
    const label = typeof getUserDisplayLabel === "function" ? getUserDisplayLabel(user) : null;
    return label || "Student / Faculty";
  }
  return role || "User";
}

// Format location object into "Building – Floor – Room"
function formatLocation(location) {
  if (!location) return "N/A";
  return `${location.building} – ${location.floor} – ${location.room_number}`;
}

// Format ISO date string nicely for display
function formatDate(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Short date format for compact table columns
function formatShortDate(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Build Status badge HTML
function statusBadge(status) {
  const key = String(status || "").toLowerCase().replace(/\s+/g, "-");
  return `<span class="badge badge-status-${escapeHtml(key)}">${escapeHtml(status)}</span>`;
}

// Build Priority badge HTML
function priorityBadge(priority) {
  const key = String(priority || "").toLowerCase();
  return `<span class="badge badge-priority-${escapeHtml(key)}">${escapeHtml(priority)}</span>`;
}

// Convert history action_type to friendly text
function formatActionType(actionType) {
  const map = {
    CREATED: "Complaint Created",
    ASSIGNED: "Staff Assigned",
    REASSIGNED: "Staff Reassigned",
    STATUS_CHANGE: "Status Updated",
    PRIORITY_CHANGE: "Priority Updated",
    REMARKS_UPDATED: "Remarks Updated",
  };
  return map[actionType] || actionType;
}

// Render shared top navigation bar into #navbar-root
function renderNavbar(user) {
  const root = document.getElementById("navbar-root");
  if (!root) return;

  const homeUrl = user ? getDashboardUrl(user.role) : "index.html";
  const mockBanner = CONFIG.USE_MOCK
    ? `<div class="mock-banner">Demo Mode Active (mockData.js). Set <strong>USE_MOCK: false</strong> in <code>js/config.js</code> to connect to the live FastAPI backend.</div>`
    : "";

  const rightSection = user
    ? `
      <div class="nav-right">
        ${createThemeToggleHtml()}
        <div class="nav-user">
          <span class="nav-user-name">${escapeHtml(user.full_name)}</span>
          <span class="role-pill">${escapeHtml(formatRole(user.role, user))}</span>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="logout-btn">Logout</button>
      </div>
    `
    : `
      <div class="nav-right">
        ${createThemeToggleHtml()}
        <a class="btn btn-secondary btn-sm" href="login.html">Login</a>
        <a class="btn btn-primary btn-sm" href="register.html">Register</a>
      </div>
    `;

  root.innerHTML = `
    ${mockBanner}
    <nav class="navbar">
      <div class="navbar-inner">
        <a href="${escapeHtml(homeUrl)}" class="brand">
          <img src="assets/logo.svg" alt="CampusFix logo" />
          <span>Campus<span class="brand-accent">Fix</span></span>
        </a>
        ${rightSection}
      </div>
    </nav>
  `;

  bindThemeToggles(root);

  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", logout);
  }
}

// Render Loading UI state inside a container
function showLoading(container, message = "Loading data...") {
  if (!container) return;
  container.innerHTML = `
    <div class="state-box">
      <div class="spinner" aria-hidden="true"></div>
      <p>${escapeHtml(message)}</p>
    </div>
  `;
}

// Render Empty UI state inside a container
function showEmpty(container, message = "No records found.") {
  if (!container) return;
  container.innerHTML = `
    <div class="state-box">
      <p><strong>Nothing to show yet</strong></p>
      <p class="text-sm mt-2">${escapeHtml(message)}</p>
    </div>
  `;
}

// Render Error UI state inside a container
function showError(container, message = "Something went wrong. Please try again.") {
  if (!container) return;
  container.innerHTML = `
    <div class="state-box state-error" role="alert">
      <p><strong>Error</strong></p>
      <p class="text-sm mt-2">${escapeHtml(message)}</p>
    </div>
  `;
}

// Show a brief floating toast message
function showToast(message, type = "info") {
  let host = document.getElementById("toast-container");
  if (!host) {
    host = document.createElement("div");
    host.id = "toast-container";
    host.className = "toast-container";
    document.body.appendChild(host);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  host.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3500);
}

// Populate Category and Location <select> dropdowns
function populateSelect(selectEl, items, labelFn, placeholder) {
  if (!selectEl) return;
  const firstOption = `<option value="">${escapeHtml(placeholder)}</option>`;
  const options = items
    .map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(labelFn(item))}</option>`)
    .join("");
  selectEl.innerHTML = firstOption + options;
}

// Show inline banner message inside a page element
function setAlert(el, message, type = "error") {
  if (!el) return;
  if (!message) {
    el.className = "alert hidden";
    el.textContent = "";
    return;
  }
  el.className = `alert alert-${type}`;
  el.textContent = message;
}

// Toggle password input visibility
function bindPasswordToggle(toggleBtnId, inputId) {
  const btn = document.getElementById(toggleBtnId);
  const input = document.getElementById(inputId);
  if (!btn || !input) return;

  btn.addEventListener("click", () => {
    const isHidden = input.type === "password";
    input.type = isHidden ? "text" : "password";
    btn.textContent = isHidden ? "Hide" : "Show";
  });
}

// Build query string from an object (skips empty values)
function buildQueryString(params) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== null && value !== undefined && String(value).trim() !== "") {
      search.append(key, String(value).trim());
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}
