/* ==========================================================================
   Administrator Dashboard Logic (admin.js)
   Campus stats, priority breakdown, all complaints filter, and staff mgmt
   ========================================================================== */

async function initAdminDashboard() {
  const user = requireAuth(["admin"]);
  if (!user) return;
  renderNavbar(user);

  setupAdminTabs();
  setupAddStaffModal();

  const filterForm = document.getElementById("admin-filter-form");
  const resetBtn = document.getElementById("admin-filter-reset");

  await loadAdminStats();
  await loadAdminReferenceFilters();
  await loadAllComplaints();
  await loadStaffList();

  filterForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await loadAllComplaints();
  });

  resetBtn.addEventListener("click", async () => {
    filterForm.reset();
    await loadAllComplaints();
  });
}

// Switch between "All Complaints" and "Manage Staff" tabs
function setupAdminTabs() {
  const tabBtns = document.querySelectorAll(".tab-btn");
  const complaintsPanel = document.getElementById("tab-complaints");
  const staffPanel = document.getElementById("tab-staff");

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const target = btn.getAttribute("data-tab");
      complaintsPanel.classList.toggle("hidden", target !== "complaints");
      staffPanel.classList.toggle("hidden", target !== "staff");
    });
  });
}

async function loadAdminStats() {
  const statsEl = document.getElementById("admin-stats");
  const priorityEl = document.getElementById("priority-summary");

  try {
    const stats = await apiFetch("/dashboard/admin");
    statsEl.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total Complaints</div>
        <div class="stat-value">${stats.total}</div>
      </div>
      <div class="stat-card stat-pending">
        <div class="stat-label">Pending</div>
        <div class="stat-value">${stats.pending}</div>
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
      <div class="stat-card stat-staff">
        <div class="stat-label">Active Staff</div>
        <div class="stat-value">${stats.active_staff_count}</div>
      </div>
    `;

    const bp = stats.by_priority || { low: 0, medium: 0, high: 0, critical: 0 };
    priorityEl.innerHTML = `
      <span class="priority-strip-label">By Priority:</span>
      <span class="priority-chip">${priorityBadge("Low")} ${bp.low}</span>
      <span class="priority-chip">${priorityBadge("Medium")} ${bp.medium}</span>
      <span class="priority-chip">${priorityBadge("High")} ${bp.high}</span>
      <span class="priority-chip">${priorityBadge("Critical")} ${bp.critical}</span>
    `;
  } catch (err) {
    showError(statsEl, err.message);
  }
}

async function loadAdminReferenceFilters() {
  const categorySelect = document.getElementById("admin-filter-category");
  const locationSelect = document.getElementById("admin-filter-location");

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

async function loadAllComplaints() {
  const container = document.getElementById("admin-complaints-container");
  showLoading(container, "Loading campus complaints...");

  const qs = buildQueryString({
    status: document.getElementById("admin-filter-status").value,
    priority: document.getElementById("admin-filter-priority").value,
    category_id: document.getElementById("admin-filter-category").value,
    location_id: document.getElementById("admin-filter-location").value,
    search: document.getElementById("admin-filter-search").value,
  });

  try {
    const complaints = await apiFetch(`/complaints${qs}`);
    if (!complaints.length) {
      showEmpty(container, "No complaints match the current filter criteria.");
      return;
    }

    const rows = complaints
      .map(
        (c) => `
        <tr>
          <td>#${c.id}</td>
          <td class="table-title-cell">${escapeHtml(c.title)}</td>
          <td>${escapeHtml(c.created_by ? c.created_by.full_name : "—")}</td>
          <td>${escapeHtml(c.category ? c.category.name : "—")}</td>
          <td><span class="location-tag">${escapeHtml(formatLocation(c.location))}</span></td>
          <td>${priorityBadge(c.priority)}</td>
          <td>${statusBadge(c.status)}</td>
          <td>${escapeHtml(c.assigned_staff ? c.assigned_staff.full_name : "Unassigned")}</td>
          <td>
            <a class="btn btn-primary btn-sm" href="complaint-detail.html?id=${c.id}">Manage / View</a>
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
              <th>Reporter</th>
              <th>Category</th>
              <th>Location</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Assigned Staff</th>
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

// -------- Staff Management Tab --------
async function loadStaffList() {
  const container = document.getElementById("staff-list-container");
  showLoading(container, "Loading maintenance staff...");

  try {
    const staffList = await apiFetch("/users/staff");
    if (!staffList.length) {
      showEmpty(container, "No maintenance staff accounts yet. Add your first staff member.");
      return;
    }

    const rows = staffList
      .map((member) => {
        const statusPill = member.is_active
          ? `<span class="badge badge-active">Active</span>`
          : `<span class="badge badge-inactive">Inactive</span>`;

        const btnLabel = member.is_active ? "Deactivate" : "Activate";
        const btnClass = member.is_active ? "btn-danger" : "btn-success";

        return `
          <tr>
            <td>#${member.id}</td>
            <td><strong>${escapeHtml(member.full_name)}</strong></td>
            <td>${escapeHtml(member.email)}</td>
            <td>${escapeHtml(member.department || "—")}</td>
            <td>${statusPill}</td>
            <td>
              <button
                type="button"
                class="btn ${btnClass} btn-sm staff-toggle-btn"
                data-user-id="${member.id}"
                data-next-active="${!member.is_active}"
              >
                ${btnLabel}
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    container.innerHTML = `
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Full Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;

    // Bind Activate / Deactivate buttons
    container.querySelectorAll(".staff-toggle-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const userId = btn.getAttribute("data-user-id");
        const nextActive = btn.getAttribute("data-next-active") === "true";
        btn.disabled = true;

        try {
          await apiFetch(`/users/${userId}/status`, {
            method: "PATCH",
            body: { is_active: nextActive },
          });
          showToast(
            `Staff account ${nextActive ? "activated" : "deactivated"}.`,
            "success"
          );
          await Promise.all([loadStaffList(), loadAdminStats()]);
        } catch (err) {
          showToast(err.message, "error");
          btn.disabled = false;
        }
      });
    });
  } catch (err) {
    showError(container, err.message);
  }
}

// -------- Add Staff Modal --------
function setupAddStaffModal() {
  const modal = document.getElementById("add-staff-modal");
  const openBtn = document.getElementById("open-add-staff-btn");
  const closeBtn = document.getElementById("close-add-staff-btn");
  const cancelBtn = document.getElementById("cancel-add-staff-btn");
  const form = document.getElementById("add-staff-form");
  const alertEl = document.getElementById("staff-modal-alert");
  const submitBtn = document.getElementById("create-staff-submit");

  function openModal() {
    form.reset();
    setAlert(alertEl, "");
    modal.classList.remove("hidden");
  }

  function closeModal() {
    modal.classList.add("hidden");
  }

  openBtn.addEventListener("click", openModal);
  closeBtn.addEventListener("click", closeModal);
  cancelBtn.addEventListener("click", closeModal);

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setAlert(alertEl, "");

    const full_name = document.getElementById("staff-name").value.trim();
    const email = document.getElementById("staff-email").value.trim();
    const department = document.getElementById("staff-department").value.trim();
    const password = document.getElementById("staff-password").value;

    if (full_name.length < 2) {
      setAlert(alertEl, "Full name must be at least 2 characters.", "error");
      return;
    }
    if (password.length < 8) {
      setAlert(alertEl, "Temporary password must be at least 8 characters.", "error");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Creating...";

    try {
      await apiFetch("/users/staff", {
        method: "POST",
        body: {
          full_name,
          email,
          department: department || null,
          password,
        },
      });
      closeModal();
      showToast("Maintenance staff account created!", "success");
      await Promise.all([loadStaffList(), loadAdminStats()]);
    } catch (err) {
      setAlert(alertEl, err.message, "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Create Staff Account";
    }
  });
}
