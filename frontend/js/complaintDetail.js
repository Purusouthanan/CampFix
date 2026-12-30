/* ==========================================================================
   Shared Complaint Detail Logic (complaintDetail.js)
   Displays full metadata, history timeline, and role-specific action panels.
   ========================================================================== */

let currentUser = null;
let currentComplaintId = null;

async function initComplaintDetailPage() {
  currentUser = requireAuth(["student_faculty", "admin", "maintenance_staff"]);
  if (!currentUser) return;
  renderNavbar(currentUser);

  const backLink = document.getElementById("back-to-dashboard");
  backLink.href = getDashboardUrl(currentUser.role);

  const params = new URLSearchParams(window.location.search);
  currentComplaintId = Number(params.get("id"));

  const root = document.getElementById("detail-root");
  if (!currentComplaintId) {
    showError(root, "Invalid complaint ID in URL.");
    return;
  }

  await refreshComplaintDetail();
}

async function refreshComplaintDetail() {
  const root = document.getElementById("detail-root");
  showLoading(root, "Loading complaint details...");

  try {
    const [complaint, history] = await Promise.all([
      apiFetch(`/complaints/${currentComplaintId}`),
      apiFetch(`/complaints/${currentComplaintId}/history`),
    ]);

    renderDetailLayout(root, complaint, history);

    if (currentUser.role === "admin") {
      await initAdminActionPanel(complaint);
    } else if (currentUser.role === "maintenance_staff") {
      initStaffActionPanel(complaint);
    }
  } catch (err) {
    showError(root, err.message);
    if (err.status === 403) {
      showToast("You do not have permission to view this complaint.", "error");
    }
  }
}

function renderDetailLayout(root, c, history) {
  const resolutionBanner = c.resolution_remarks
    ? `
      <div class="resolution-box">
        <h3>Resolution Remarks</h3>
        <p>${escapeHtml(c.resolution_remarks)}</p>
      </div>
    `
    : "";

  const historyItems = history.length
    ? history
        .map(
          (entry) => `
          <li class="timeline-item">
            <span class="timeline-dot" aria-hidden="true"></span>
            <div class="timeline-action">${escapeHtml(formatActionType(entry.action_type))}</div>
            <div class="timeline-meta">
              <span>By ${escapeHtml(entry.changed_by ? entry.changed_by.full_name : "System")}</span>
              <span>•</span>
              <span>${escapeHtml(formatDate(entry.created_at))}</span>
              ${
                entry.old_status && entry.old_status !== entry.new_status
                  ? `<span>• ${escapeHtml(entry.old_status)} → <strong>${escapeHtml(entry.new_status)}</strong></span>`
                  : ""
              }
            </div>
            ${
              entry.remarks
                ? `<div class="timeline-remarks">${escapeHtml(entry.remarks)}</div>`
                : ""
            }
          </li>
        `
        )
        .join("")
    : `<p class="text-sm text-muted">No history events recorded yet.</p>`;

  const rolePanelHtml = buildRolePanelHtml(c);

  root.innerHTML = `
    <div class="detail-grid">
      <div class="detail-stack">
        <div class="card">
          <div class="detail-header-badges">
            <span class="badge badge-priority-low">ID #${c.id}</span>
            ${statusBadge(c.status)}
            ${priorityBadge(c.priority)}
          </div>
          <h1 class="page-title">${escapeHtml(c.title)}</h1>
          <div class="detail-description">${escapeHtml(c.description)}</div>

          <div class="meta-grid">
            <div>
              <div class="meta-label">Category</div>
              <div class="meta-value">${escapeHtml(c.category ? c.category.name : "—")}</div>
            </div>
            <div>
              <div class="meta-label">Location</div>
              <div class="meta-value">${escapeHtml(formatLocation(c.location))}</div>
            </div>
            <div>
              <div class="meta-label">Reporter</div>
              <div class="meta-value">${escapeHtml(c.created_by ? c.created_by.full_name : "—")}</div>
              <div class="text-xs text-muted">${escapeHtml(c.created_by ? c.created_by.email : "")}</div>
            </div>
            <div>
              <div class="meta-label">Assigned Staff</div>
              <div class="meta-value">${escapeHtml(c.assigned_staff ? c.assigned_staff.full_name : "Not assigned")}</div>
            </div>
            <div>
              <div class="meta-label">Created</div>
              <div class="meta-value">${escapeHtml(formatDate(c.created_at))}</div>
            </div>
            <div>
              <div class="meta-label">Last Updated</div>
              <div class="meta-value">${escapeHtml(formatDate(c.updated_at))}</div>
            </div>
            <div>
              <div class="meta-label">Resolved At</div>
              <div class="meta-value">${escapeHtml(formatDate(c.resolved_at))}</div>
            </div>
          </div>
        </div>

        ${resolutionBanner}

        <div class="card">
          <h2 class="card-title">History Timeline</h2>
          <ul class="timeline">${historyItems}</ul>
        </div>
      </div>

      <div class="detail-stack">
        ${rolePanelHtml}
      </div>
    </div>
  `;
}

function buildRolePanelHtml(c) {
  // Student / Faculty: Read-only status tracker
  if (currentUser.role === "student_faculty") {
    const steps = ["Pending", "Assigned", "In Progress", "Resolved"];
    const currentIndex = steps.indexOf(c.status);
    const stepsHtml = steps
      .map((step, idx) => {
        let cls = "status-step";
        if (idx < currentIndex) cls += " done";
        if (idx === currentIndex) cls += " current";
        return `<div class="${cls}">${escapeHtml(step)}</div>`;
      })
      .join("");

    return `
      <div class="card">
        <h2 class="card-title">Complaint Progress</h2>
        <p class="text-sm text-muted">Track the live status of your submitted complaint below.</p>
        <div class="status-steps">${stepsHtml}</div>
      </div>
    `;
  }

  // Admin: Priority update + Assign/Reassign staff + Assignment History
  if (currentUser.role === "admin") {
    const isResolved = c.status === "Resolved";
    return `
      <div class="card">
        <h2 class="card-title">Update Priority</h2>
        <form id="priority-form">
          <div class="form-group">
            <label class="form-label" for="priority-select">Priority Level</label>
            <select id="priority-select" class="form-control">
              ${["Low", "Medium", "High", "Critical"]
                .map(
                  (p) =>
                    `<option value="${p}" ${c.priority === p ? "selected" : ""}>${p}</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="priority-remarks">Note (optional)</label>
            <textarea id="priority-remarks" class="form-control" rows="2" placeholder="Reason for priority change..."></textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-block" id="priority-btn">Update Priority</button>
        </form>
      </div>

      <div class="card">
        <h2 class="card-title">${c.assigned_staff ? "Reassign Staff" : "Assign Staff"}</h2>
        ${
          isResolved
            ? `<div class="alert alert-info">This complaint is Resolved and cannot be reassigned.</div>`
            : ""
        }
        <form id="assign-form">
          <div class="form-group">
            <label class="form-label" for="staff-select">Active Maintenance Staff</label>
            <select id="staff-select" class="form-control" ${isResolved ? "disabled" : ""}>
              <option value="">Loading active staff...</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="assign-remarks">Note (optional)</label>
            <textarea id="assign-remarks" class="form-control" rows="2" placeholder="Instructions for maintenance staff..." ${isResolved ? "disabled" : ""}></textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-block" id="assign-btn" ${isResolved ? "disabled" : ""}>
            ${c.assigned_staff ? "Reassign Staff" : "Assign Staff"}
          </button>
        </form>
      </div>

      <div class="card">
        <details>
          <summary style="cursor:pointer; font-weight:700;">Assignment History</summary>
          <div id="assignment-history-list" class="mt-3">
            <p class="text-xs text-muted">Loading assignment history...</p>
          </div>
        </details>
      </div>
    `;
  }

  // Maintenance Staff: Valid next status action or remarks update
  if (c.status === "Assigned") {
    return `
      <div class="card">
        <h2 class="card-title">Task Actions</h2>
        <p class="text-sm text-muted mb-4">Move this complaint to In Progress when you begin work.</p>
        <button type="button" class="btn btn-primary btn-block" id="start-work-btn">
          Start Work (In Progress)
        </button>
      </div>
    `;
  }

  if (c.status === "In Progress") {
    return `
      <div class="card">
        <h2 class="card-title">Complete Task</h2>
        <form id="resolve-form">
          <div class="form-group">
            <label class="form-label" for="resolution-remarks">Resolution Remarks (required)</label>
            <textarea id="resolution-remarks" class="form-control" required placeholder="Describe what was repaired or replaced...">${escapeHtml(c.resolution_remarks || "")}</textarea>
            <div class="form-error" id="err-resolution"></div>
          </div>
          <button type="submit" class="btn btn-success btn-block" id="resolve-btn">
            Mark as Resolved
          </button>
        </form>
      </div>
    `;
  }

  // Resolved view for staff (allow updating remarks if needed)
  return `
    <div class="card">
      <h2 class="card-title">Task Resolved</h2>
      <div class="alert alert-success">This complaint has been marked as Resolved.</div>
      <form id="remarks-form">
        <div class="form-group">
          <label class="form-label" for="update-remarks-text">Update Resolution Remarks</label>
          <textarea id="update-remarks-text" class="form-control" required>${escapeHtml(c.resolution_remarks || "")}</textarea>
        </div>
        <button type="submit" class="btn btn-secondary btn-block" id="save-remarks-btn">
          Save Remarks
        </button>
      </form>
    </div>
  `;
}

// -------- Admin Panel Logic --------
async function initAdminActionPanel(complaint) {
  const priorityForm = document.getElementById("priority-form");
  const priorityBtn = document.getElementById("priority-btn");

  priorityForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    priorityBtn.disabled = true;
    try {
      await apiFetch(`/complaints/${complaint.id}/priority`, {
        method: "PATCH",
        body: {
          priority: document.getElementById("priority-select").value,
          remarks: document.getElementById("priority-remarks").value.trim() || null,
        },
      });
      showToast("Priority updated successfully!", "success");
      await refreshComplaintDetail();
    } catch (err) {
      showToast(err.message, "error");
      priorityBtn.disabled = false;
    }
  });

  // Load active staff options
  const staffSelect = document.getElementById("staff-select");
  try {
    const activeStaff = await apiFetch("/users/staff?is_active=true");
    populateSelect(
      staffSelect,
      activeStaff,
      (s) => `${s.full_name}${s.department ? ` (${s.department})` : ""}`,
      "Select active staff member"
    );
    if (complaint.assigned_staff) {
      staffSelect.value = String(complaint.assigned_staff.id);
    }
  } catch (err) {
    staffSelect.innerHTML = `<option value="">Failed to load staff</option>`;
    showToast(err.message, "error");
  }

  const assignForm = document.getElementById("assign-form");
  const assignBtn = document.getElementById("assign-btn");
  assignForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const staffId = Number(staffSelect.value);
    if (!staffId) {
      showToast("Please select an active staff member.", "error");
      return;
    }
    assignBtn.disabled = true;
    try {
      await apiFetch(`/complaints/${complaint.id}/assign`, {
        method: "POST",
        body: {
          staff_id: staffId,
          remarks: document.getElementById("assign-remarks").value.trim() || null,
        },
      });
      showToast("Staff assignment saved!", "success");
      await refreshComplaintDetail();
    } catch (err) {
      showToast(err.message, "error");
      assignBtn.disabled = false;
    }
  });

  // Load collapsible assignment history
  const historyList = document.getElementById("assignment-history-list");
  try {
    const assignments = await apiFetch(`/complaints/${complaint.id}/assignments`);
    if (!assignments.length) {
      historyList.innerHTML = `<p class="text-xs text-muted">No assignments recorded yet.</p>`;
    } else {
      historyList.innerHTML = assignments
        .map(
          (a) => `
          <div class="assignment-item">
            <div>
              <strong>${escapeHtml(a.staff ? a.staff.full_name : "Staff")}</strong>
              ${
                a.is_active
                  ? `<span class="badge badge-active">Active</span>`
                  : `<span class="badge badge-inactive">Previous</span>`
              }
            </div>
            <div class="text-muted mt-2">
              Assigned by ${escapeHtml(a.assigned_by ? a.assigned_by.full_name : "Admin")}<br/>
              On ${escapeHtml(formatDate(a.assigned_at))}
              ${a.unassigned_at ? `<br/>Ended ${escapeHtml(formatDate(a.unassigned_at))}` : ""}
            </div>
          </div>
        `
        )
        .join("");
    }
  } catch (err) {
    historyList.innerHTML = `<p class="text-xs text-muted">${escapeHtml(err.message)}</p>`;
  }
}

// -------- Maintenance Staff Panel Logic --------
function initStaffActionPanel(complaint) {
  const startBtn = document.getElementById("start-work-btn");
  if (startBtn) {
    startBtn.addEventListener("click", async () => {
      startBtn.disabled = true;
      try {
        await apiFetch(`/complaints/${complaint.id}/status`, {
          method: "PATCH",
          body: { status: "In Progress" },
        });
        showToast("Status updated to In Progress!", "success");
        await refreshComplaintDetail();
      } catch (err) {
        showToast(err.message, "error");
        startBtn.disabled = false;
      }
    });
  }

  const resolveForm = document.getElementById("resolve-form");
  if (resolveForm) {
    resolveForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const remarks = document.getElementById("resolution-remarks").value.trim();
      const errEl = document.getElementById("err-resolution");
      const btn = document.getElementById("resolve-btn");
      errEl.textContent = "";

      if (!remarks) {
        errEl.textContent = "Resolution remarks are required before resolving.";
        return;
      }

      btn.disabled = true;
      try {
        await apiFetch(`/complaints/${complaint.id}/status`, {
          method: "PATCH",
          body: {
            status: "Resolved",
            resolution_remarks: remarks,
          },
        });
        showToast("Complaint marked as Resolved!", "success");
        await refreshComplaintDetail();
      } catch (err) {
        showToast(err.message, "error");
        btn.disabled = false;
      }
    });
  }

  const remarksForm = document.getElementById("remarks-form");
  if (remarksForm) {
    remarksForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const remarks = document.getElementById("update-remarks-text").value.trim();
      const btn = document.getElementById("save-remarks-btn");
      if (!remarks) {
        showToast("Remarks cannot be empty.", "error");
        return;
      }

      btn.disabled = true;
      try {
        await apiFetch(`/complaints/${complaint.id}/remarks`, {
          method: "PATCH",
          body: { resolution_remarks: remarks },
        });
        showToast("Resolution remarks updated!", "success");
        await refreshComplaintDetail();
      } catch (err) {
        showToast(err.message, "error");
        btn.disabled = false;
      }
    });
  }
}
