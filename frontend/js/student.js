/* ==========================================================================
   Student / Faculty Logic (student.js)
   Handles both student-dashboard.html and submit-complaint.html
   ========================================================================== */

// -------- Student Dashboard --------
async function initStudentDashboard() {
  const user = requireAuth(["student_faculty"]);
  if (!user) return;
  renderNavbar(user);

  const statsEl = document.getElementById("student-stats");
  const listEl = document.getElementById("complaints-container");
  const filterForm = document.getElementById("filter-form");
  const resetBtn = document.getElementById("filter-reset");
  const categorySelect = document.getElementById("filter-category");
  const locationSelect = document.getElementById("filter-location");

  await loadStudentStats(statsEl);
  await loadReferenceFilters(categorySelect, locationSelect);
  await loadStudentComplaints(listEl);

  filterForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await loadStudentComplaints(listEl);
  });

  resetBtn.addEventListener("click", async () => {
    filterForm.reset();
    await loadStudentComplaints(listEl);
  });
}

async function loadStudentStats(container) {
  try {
    const stats = await apiFetch("/dashboard/student");
    container.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total</div>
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
    `;
  } catch (err) {
    showError(container, err.message);
  }
}

async function loadReferenceFilters(categorySelect, locationSelect) {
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

async function loadStudentComplaints(container) {
  showLoading(container, "Loading your complaints...");

  const qs = buildQueryString({
    status: document.getElementById("filter-status").value,
    priority: document.getElementById("filter-priority").value,
    category_id: document.getElementById("filter-category").value,
    location_id: document.getElementById("filter-location").value,
    search: document.getElementById("filter-search").value,
  });

  try {
    const complaints = await apiFetch(`/complaints/me${qs}`);
    if (!complaints.length) {
      showEmpty(
        container,
        qs ? "No complaints match your selected filters." : "No complaints yet. Submit your first complaint!"
      );
      return;
    }

    const rows = complaints
      .map(
        (c) => `
        <tr>
          <td>#${c.id}</td>
          <td class="table-title-cell">${escapeHtml(c.title)}</td>
          <td>${escapeHtml(c.category ? c.category.name : "—")}</td>
          <td><span class="location-tag">${escapeHtml(formatLocation(c.location))}</span></td>
          <td>${priorityBadge(c.priority)}</td>
          <td>${statusBadge(c.status)}</td>
          <td>${escapeHtml(formatShortDate(c.created_at))}</td>
          <td>
            <a class="btn btn-secondary btn-sm" href="complaint-detail.html?id=${c.id}">View Details</a>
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
              <th>Category</th>
              <th>Location</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Created</th>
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

// -------- Submit Complaint Page --------
async function initSubmitComplaintPage() {
  const user = requireAuth(["student_faculty"]);
  if (!user) return;
  renderNavbar(user);

  const form = document.getElementById("complaint-form");
  const alertEl = document.getElementById("form-alert");
  const categorySelect = document.getElementById("category_id");
  const locationSelect = document.getElementById("location_id");
  const titleInput = document.getElementById("title");
  const titleCounter = document.getElementById("title-counter");
  const submitBtn = document.getElementById("submit-btn");

  // Live character counter for title
  titleInput.addEventListener("input", () => {
    titleCounter.textContent = `${titleInput.value.length} / 150`;
  });

  // Load dropdown reference data
  try {
    const [categories, locations] = await Promise.all([
      apiFetch("/categories"),
      apiFetch("/locations"),
    ]);
    populateSelect(categorySelect, categories, (c) => c.name, "Select a category");
    populateSelect(locationSelect, locations, (l) => formatLocation(l), "Select a campus location");
  } catch (err) {
    setAlert(alertEl, `Could not load form options: ${err.message}`, "error");
    submitBtn.disabled = true;
    return;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setAlert(alertEl, "");

    const title = titleInput.value.trim();
    const categoryId = Number(categorySelect.value);
    const locationId = Number(locationSelect.value);
    const description = document.getElementById("description").value.trim();

    let hasError = false;
    document.getElementById("err-title").textContent = "";
    document.getElementById("err-category").textContent = "";
    document.getElementById("err-location").textContent = "";
    document.getElementById("err-description").textContent = "";

    if (title.length < 3) {
      document.getElementById("err-title").textContent = "Title must be at least 3 characters.";
      hasError = true;
    }
    if (!categoryId) {
      document.getElementById("err-category").textContent = "Please select a category.";
      hasError = true;
    }
    if (!locationId) {
      document.getElementById("err-location").textContent = "Please select a location.";
      hasError = true;
    }
    if (description.length < 5) {
      document.getElementById("err-description").textContent = "Description must be at least 5 characters.";
      hasError = true;
    }
    if (hasError) return;

    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting...";

    try {
      await apiFetch("/complaints", {
        method: "POST",
        body: {
          title,
          description,
          category_id: categoryId,
          location_id: locationId,
        },
      });
      showToast("Complaint submitted successfully!", "success");
      setTimeout(() => {
        window.location.href = "student-dashboard.html";
      }, 600);
    } catch (err) {
      setAlert(alertEl, err.message, "error");
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit Complaint";
    }
  });
}
