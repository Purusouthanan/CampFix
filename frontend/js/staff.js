/* ==========================================================================
   Maintenance Staff Dashboard Logic (staff.js)
   Shows only complaints assigned to the logged-in Maintenance Staff member
   ========================================================================== */

async function initStaffDashboard() {
  const user = requireAuth(["maintenance_staff"]);
  if (!user) return;
  renderNavbar(user);

  const filterForm = document.getElementById("staff-filter-form");
  const resetBtn = document.getElementById("staff-filter-reset");

  await loadStaffStats();
  await loadStaffReferenceFilters();
  await loadStaffAssignments();

  filterForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await loadStaffAssignments();
  });

  resetBtn.addEventListener("click", async () => {
    filterForm.reset();
    await loadStaffAssignments();
  });
}

async function loadStaffStats() {
  const statsEl = document.getElementById("staff-stats");
  try {
    const stats = await apiFetch("/dashboard/staff");
    statsEl.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total Assigned</div>
        <div class="stat-value">${stats.total_assigned}</div>
      </div>
      <div class="stat-card stat-assigned">
        <div class="stat-label">Assigned</div>
        <div class="stat-value">${stats.assigned}</div>
      </div>
      <div class="stat-card stat-progress">
        <div class="stat-label">In Progress</div>
        <div class="stat-value">${stats.in_progress}</div>
      </div>
      <div class="stat-card stat-resolved">
        <div class="stat-label">Resolved</div>
        <div class="stat-value">${stats.resolved}</div>
      </div>
    `;
  } catch (err) {
    showError(statsEl, err.message);
  }
}

async function loadStaffReferenceFilters() {
  const categorySelect = document.getElementById("staff-filter-category");
  const locationSelect = document.getElementById("staff-filter-location");

  try {
    const [categories, locations] = await Promise.all([
      apiFetch("/categories"),
      apiFetch("/locations"),
    ]);
    populateSelect(categorySelect, categories, (c) => c.name, "All Categories");
    populateSelect(locationSelect, locations, (l) => formatLocation(l), "All Locations");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadStaffAssignments() {
  const container = document.getElementById("staff-tasks-container");
  showLoading(container, "Loading your assigned tasks...");

  const qs = buildQueryString({
    status: document.getElementById("staff-filter-status").value,
    priority: document.getElementById("staff-filter-priority").value,
    category_id: document.getElementById("staff-filter-category").value,
    location_id: document.getElementById("staff-filter-location").value,
  });

  try {
    const tasks = await apiFetch(`/assignments/me${qs}`);
    if (!tasks.length) {
      showEmpty(
        container,
        qs ? "No assigned tasks match your selected filters." : "You currently have no assigned tasks."
      );
      return;
    }

    const rows = tasks
      .map(
        (c) => `
        <tr>
          <td>#${c.id}</td>
          <td class="table-title-cell">${escapeHtml(c.title)}</td>
          <td><span class="location-tag">${escapeHtml(formatLocation(c.location))}</span></td>
          <td>${escapeHtml(c.category ? c.category.name : "—")}</td>
          <td>${priorityBadge(c.priority)}</td>
          <td>${statusBadge(c.status)}</td>
          <td>${escapeHtml(formatShortDate(c.updated_at))}</td>
          <td>
            <a class="btn btn-primary btn-sm" href="complaint-detail.html?id=${c.id}">Open Task</a>
          </td>
        </tr>
      `
      )
      .join("");

    container.innerHTML = `
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Campus Location</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Updated</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  } catch (err) {
    showError(container, err.message);
  }
}
