/* ==========================================================================
   Temporary Mock Data & Mock API Handler (mockData.js)
   Used ONLY when CONFIG.USE_MOCK === true in js/config.js.
   Matches TEAM_INTEGRATION_PLAN.md Section E & FastAPI Pydantic schemas.
   No real passwords or secrets are stored here.
   ========================================================================== */

const MOCK_DB_KEY = "campusfix_mock_db_v1";

// Frontend-only display labels for seeded student_faculty accounts
// (Does not alter the backend API role value "student_faculty")
const MOCK_DISPLAY_LABELS = {
  "ananya.sharma@college.edu": "Student",
  "karthik.menon@college.edu": "Faculty",
};

function createInitialMockDb() {
  const users = [
    {
      id: 1,
      full_name: "Campus Administrator",
      email: "admin@college.edu",
      role: "admin",
      department: "Administration",
      is_active: true,
      created_at: "2026-12-01T08:30:00Z",
    },
    {
      id: 2,
      full_name: "Ananya Sharma",
      email: "ananya.sharma@college.edu",
      role: "student_faculty",
      department: "Computer Science",
      is_active: true,
      created_at: "2026-12-02T09:00:00Z",
    },
    {
      id: 3,
      full_name: "Dr. Karthik Menon",
      email: "karthik.menon@college.edu",
      role: "student_faculty",
      department: "Mechanical Engineering",
      is_active: true,
      created_at: "2026-12-03T10:15:00Z",
    },
    {
      id: 4,
      full_name: "Ramesh Kumar",
      email: "ramesh.k@college.edu",
      role: "maintenance_staff",
      department: "Electrical & AV",
      is_active: true,
      created_at: "2026-12-04T09:30:00Z",
    },
    {
      id: 5,
      full_name: "Priya Moorthy",
      email: "priya.m@college.edu",
      role: "maintenance_staff",
      department: "Plumbing & Civil",
      is_active: true,
      created_at: "2026-12-05T11:00:00Z",
    },
    {
      id: 6,
      full_name: "Suresh Babu",
      email: "suresh.b@college.edu",
      role: "maintenance_staff",
      department: "Network Support",
      is_active: false,
      created_at: "2026-12-06T12:00:00Z",
    },
  ];

  const categories = [
    { id: 1, name: "Electrical", description: "Power outlets, switches, fans, lighting, and wiring issues.", is_active: true },
    { id: 2, name: "Plumbing", description: "Water leakage, taps, washrooms, and pipeline issues.", is_active: true },
    { id: 3, name: "Furniture", description: "Damaged desks, chairs, doors, windows, and cabinets.", is_active: true },
    { id: 4, name: "Equipment", description: "Projectors, smart boards, audio systems, and lab equipment.", is_active: true },
    { id: 5, name: "Network", description: "Wi-Fi access points, Ethernet ports, and connectivity failures.", is_active: true },
  ];

  const locations = [
    { id: 1, building: "Block A", floor: "Ground", room_number: "Room 101", is_active: true },
    { id: 2, building: "Block A", floor: "Floor 1", room_number: "Room 104", is_active: true },
    { id: 3, building: "Block A", floor: "Floor 2", room_number: "Room 204", is_active: true },
    { id: 4, building: "Block B", floor: "Ground", room_number: "Seminar Hall", is_active: true },
    { id: 5, building: "Block B", floor: "Floor 1", room_number: "Computer Lab 1", is_active: true },
    { id: 6, building: "Block B", floor: "Floor 2", room_number: "Washroom West", is_active: true },
    { id: 7, building: "Library", floor: "Ground", room_number: "Reading Area", is_active: true },
  ];

  const complaints = [
    {
      id: 101,
      title: "Ceiling fan regulator broken",
      description: "The fan near the front row in Room 101 runs at full speed only and cannot be adjusted.",
      status: "Pending",
      priority: "Low",
      resolution_remarks: null,
      created_by_id: 2,
      category_id: 1,
      location_id: 1,
      assigned_staff_id: null,
      resolved_at: null,
      created_at: "2026-12-27T09:15:00Z",
      updated_at: "2026-12-27T09:15:00Z",
    },
    {
      id: 102,
      title: "Projector not turning on",
      description: "The ceiling projector in Room 204 shows no power light even after switching outlets.",
      status: "Assigned",
      priority: "High",
      resolution_remarks: null,
      created_by_id: 2,
      category_id: 4,
      location_id: 3,
      assigned_staff_id: 4,
      resolved_at: null,
      created_at: "2026-12-28T10:15:00Z",
      updated_at: "2026-12-28T11:00:00Z",
    },
    {
      id: 103,
      title: "Water leakage beneath washbasin",
      description: "Continuous dripping from the sink pipe in Washroom West has made the floor slippery.",
      status: "In Progress",
      priority: "Critical",
      resolution_remarks: "Main valve isolated; replacing worn gasket.",
      created_by_id: 3,
      category_id: 2,
      location_id: 6,
      assigned_staff_id: 5,
      resolved_at: null,
      created_at: "2026-12-28T14:20:00Z",
      updated_at: "2026-12-29T09:45:00Z",
    },
    {
      id: 104,
      title: "Broken chair armrest in Reading Area",
      description: "One wooden reading chair near the magazine rack has a loose armrest bolt.",
      status: "Resolved",
      priority: "Medium",
      resolution_remarks: "Tightened bracket and replaced both steel bolts. Checked for stability.",
      created_by_id: 2,
      category_id: 3,
      location_id: 7,
      assigned_staff_id: 5,
      resolved_at: "2026-12-26T16:30:00Z",
      created_at: "2026-12-25T11:00:00Z",
      updated_at: "2026-12-26T16:30:00Z",
    },
  ];

  const assignments = [
    {
      id: 1,
      complaint_id: 102,
      staff_id: 4,
      assigned_by_id: 1,
      is_active: true,
      assigned_at: "2026-12-28T11:00:00Z",
      unassigned_at: null,
    },
    {
      id: 2,
      complaint_id: 103,
      staff_id: 5,
      assigned_by_id: 1,
      is_active: true,
      assigned_at: "2026-12-28T15:00:00Z",
      unassigned_at: null,
    },
    {
      id: 3,
      complaint_id: 104,
      staff_id: 4,
      assigned_by_id: 1,
      is_active: false,
      assigned_at: "2026-12-25T12:00:00Z",
      unassigned_at: "2026-12-25T14:30:00Z",
    },
    {
      id: 4,
      complaint_id: 104,
      staff_id: 5,
      assigned_by_id: 1,
      is_active: true,
      assigned_at: "2026-12-25T14:30:00Z",
      unassigned_at: null,
    },
  ];

  const history = [
    {
      id: 1,
      complaint_id: 101,
      changed_by_id: 2,
      old_status: null,
      new_status: "Pending",
      action_type: "CREATED",
      remarks: "Complaint submitted by reporter.",
      created_at: "2026-12-27T09:15:00Z",
    },
    {
      id: 2,
      complaint_id: 102,
      changed_by_id: 2,
      old_status: null,
      new_status: "Pending",
      action_type: "CREATED",
      remarks: "Complaint submitted by reporter.",
      created_at: "2026-12-28T10:15:00Z",
    },
    {
      id: 3,
      complaint_id: 102,
      changed_by_id: 1,
      old_status: "Pending",
      new_status: "Pending",
      action_type: "PRIORITY_CHANGE",
      remarks: "Priority updated to High before morning lecture.",
      created_at: "2026-12-28T10:40:00Z",
    },
    {
      id: 4,
      complaint_id: 102,
      changed_by_id: 1,
      old_status: "Pending",
      new_status: "Assigned",
      action_type: "ASSIGNED",
      remarks: "Assigned to Ramesh Kumar for projector inspection.",
      created_at: "2026-12-28T11:00:00Z",
    },
    {
      id: 5,
      complaint_id: 103,
      changed_by_id: 3,
      old_status: null,
      new_status: "Pending",
      action_type: "CREATED",
      remarks: "Water hazard reported.",
      created_at: "2026-12-28T14:20:00Z",
    },
    {
      id: 6,
      complaint_id: 103,
      changed_by_id: 1,
      old_status: "Pending",
      new_status: "Assigned",
      action_type: "ASSIGNED",
      remarks: "Assigned urgently to Priya Moorthy.",
      created_at: "2026-12-28T15:00:00Z",
    },
    {
      id: 7,
      complaint_id: 103,
      changed_by_id: 5,
      old_status: "Assigned",
      new_status: "In Progress",
      action_type: "STATUS_CHANGE",
      remarks: "Started repair work on washbasin pipe.",
      created_at: "2026-12-29T09:45:00Z",
    },
    {
      id: 8,
      complaint_id: 104,
      changed_by_id: 2,
      old_status: null,
      new_status: "Pending",
      action_type: "CREATED",
      remarks: "Complaint submitted by reporter.",
      created_at: "2026-12-25T11:00:00Z",
    },
    {
      id: 9,
      complaint_id: 104,
      changed_by_id: 1,
      old_status: "Pending",
      new_status: "Assigned",
      action_type: "ASSIGNED",
      remarks: "Initial assignment to Ramesh Kumar.",
      created_at: "2026-12-25T12:00:00Z",
    },
    {
      id: 10,
      complaint_id: 104,
      changed_by_id: 1,
      old_status: "Assigned",
      new_status: "Assigned",
      action_type: "REASSIGNED",
      remarks: "Reassigned to Priya Moorthy (Furniture/Civil team).",
      created_at: "2026-12-25T14:30:00Z",
    },
    {
      id: 11,
      complaint_id: 104,
      changed_by_id: 5,
      old_status: "Assigned",
      new_status: "In Progress",
      action_type: "STATUS_CHANGE",
      remarks: "Collected replacement bolts.",
      created_at: "2026-12-26T10:00:00Z",
    },
    {
      id: 12,
      complaint_id: 104,
      changed_by_id: 5,
      old_status: "In Progress",
      new_status: "Resolved",
      action_type: "STATUS_CHANGE",
      remarks: "Tightened bracket and replaced both steel bolts. Checked for stability.",
      created_at: "2026-12-26T16:30:00Z",
    },
  ];

  return { users, categories, locations, complaints, assignments, history };
}

function loadMockDb() {
  const saved = localStorage.getItem(MOCK_DB_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // Fall through and reset corrupted mock state
    }
  }
  const initial = createInitialMockDb();
  localStorage.setItem(MOCK_DB_KEY, JSON.stringify(initial));
  return initial;
}

function saveMockDb(db) {
  localStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
}

function userSummary(user) {
  if (!user) return null;
  return { id: user.id, full_name: user.full_name, email: user.email };
}

function hydrateComplaint(db, c) {
  const creator = db.users.find((u) => u.id === c.created_by_id);
  const category = db.categories.find((cat) => cat.id === c.category_id);
  const location = db.locations.find((loc) => loc.id === c.location_id);
  const staff = c.assigned_staff_id
    ? db.users.find((u) => u.id === c.assigned_staff_id)
    : null;

  return {
    id: c.id,
    title: c.title,
    description: c.description,
    status: c.status,
    priority: c.priority,
    resolution_remarks: c.resolution_remarks,
    created_by: userSummary(creator),
    category: category ? { id: category.id, name: category.name } : null,
    location: location
      ? {
          id: location.id,
          building: location.building,
          floor: location.floor,
          room_number: location.room_number,
        }
      : null,
    assigned_staff: userSummary(staff),
    resolved_at: c.resolved_at,
    created_at: c.created_at,
    updated_at: c.updated_at,
  };
}

function filterMockComplaints(list, query) {
  return list.filter((c) => {
    if (query.status && c.status !== query.status) return false;
    if (query.priority && c.priority !== query.priority) return false;
    if (query.category_id && c.category_id !== Number(query.category_id)) return false;
    if (query.location_id && c.location_id !== Number(query.location_id)) return false;
    if (query.search) {
      const q = query.search.toLowerCase();
      if (
        !c.title.toLowerCase().includes(q) &&
        !c.description.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });
}

function nextId(arr) {
  return arr.length ? Math.max(...arr.map((item) => item.id)) + 1 : 1;
}

function getMockCurrentUser(db) {
  const stored = getStoredUser();
  if (!stored) {
    throw new ApiError("Not authenticated. Please log in.", 401);
  }
  const found = db.users.find((u) => u.id === stored.id);
  if (!found || !found.is_active) {
    clearSession();
    window.location.href = "login.html";
    throw new ApiError("Session is invalid or account is deactivated.", 401);
  }
  return found;
}

function countStatuses(list) {
  return {
    pending: list.filter((c) => c.status === "Pending").length,
    assigned: list.filter((c) => c.status === "Assigned").length,
    in_progress: list.filter((c) => c.status === "In Progress").length,
    resolved: list.filter((c) => c.status === "Resolved").length,
  };
}

// Simulated async router matching Section E endpoints
async function mockApiRequest(endpoint, method, body) {
  // Small delay so loading spinners are visibly testable
  await new Promise((resolve) => setTimeout(resolve, 180));

  const [path, rawQuery] = endpoint.split("?");
  const query = Object.fromEntries(new URLSearchParams(rawQuery || ""));
  const db = loadMockDb();
  const now = new Date().toISOString();

  // --- Auth ---
  if (path === "/auth/login" && method === "POST") {
    const email = String(body.email || "").trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !body.password) {
      throw new ApiError("Invalid email or password.", 401);
    }
    if (!user.is_active) {
      throw new ApiError("This account is deactivated. Contact the Administrator.", 403);
    }
    return {
      access_token: `mock-jwt-user-${user.id}`,
      token_type: "bearer",
      user,
    };
  }

  if (path === "/auth/register" && method === "POST") {
    const email = String(body.email || "").trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw new ApiError("An account with this email already exists.", 409);
    }
    const newUser = {
      id: nextId(db.users),
      full_name: String(body.full_name || "").trim(),
      email,
      role: "student_faculty",
      department: body.department ? String(body.department).trim() : null,
      is_active: true,
      created_at: now,
    };
    db.users.push(newUser);
    saveMockDb(db);
    return newUser;
  }

  const currentUser = getMockCurrentUser(db);

  if (path === "/auth/me" && method === "GET") {
    return currentUser;
  }

  // --- Reference Data ---
  if (path === "/categories" && method === "GET") {
    return db.categories.filter((c) => c.is_active);
  }
  if (path === "/locations" && method === "GET") {
    return db.locations.filter((l) => l.is_active);
  }

  // --- Dashboards ---
  if (path === "/dashboard/student" && method === "GET") {
    const mine = db.complaints.filter((c) => c.created_by_id === currentUser.id);
    return { total: mine.length, ...countStatuses(mine) };
  }

  if (path === "/dashboard/admin" && method === "GET") {
    if (currentUser.role !== "admin") throw new ApiError("Admin access required.", 403);
    const all = db.complaints;
    return {
      total: all.length,
      ...countStatuses(all),
      by_priority: {
        low: all.filter((c) => c.priority === "Low").length,
        medium: all.filter((c) => c.priority === "Medium").length,
        high: all.filter((c) => c.priority === "High").length,
        critical: all.filter((c) => c.priority === "Critical").length,
      },
      active_staff_count: db.users.filter(
        (u) => u.role === "maintenance_staff" && u.is_active
      ).length,
    };
  }

  if (path === "/dashboard/staff" && method === "GET") {
    if (currentUser.role !== "maintenance_staff") {
      throw new ApiError("Maintenance staff access required.", 403);
    }
    const mine = db.complaints.filter((c) => c.assigned_staff_id === currentUser.id);
    const counts = countStatuses(mine);
    return {
      total_assigned: mine.length,
      assigned: counts.assigned,
      in_progress: counts.in_progress,
      resolved: counts.resolved,
    };
  }

  // --- Complaints ---
  if (path === "/complaints" && method === "POST") {
    if (currentUser.role !== "student_faculty") {
      throw new ApiError("Only Students/Faculty can submit complaints.", 403);
    }
    const newComplaint = {
      id: nextId(db.complaints),
      title: String(body.title || "").trim(),
      description: String(body.description || "").trim(),
      status: "Pending",
      priority: "Medium",
      resolution_remarks: null,
      created_by_id: currentUser.id,
      category_id: Number(body.category_id),
      location_id: Number(body.location_id),
      assigned_staff_id: null,
      resolved_at: null,
      created_at: now,
      updated_at: now,
    };
    db.complaints.unshift(newComplaint);
    db.history.push({
      id: nextId(db.history),
      complaint_id: newComplaint.id,
      changed_by_id: currentUser.id,
      old_status: null,
      new_status: "Pending",
      action_type: "CREATED",
      remarks: "Complaint submitted by reporter.",
      created_at: now,
    });
    saveMockDb(db);
    return hydrateComplaint(db, newComplaint);
  }

  if (path === "/complaints/me" && method === "GET") {
    if (currentUser.role !== "student_faculty") {
      throw new ApiError("Student/Faculty access required.", 403);
    }
    const mine = db.complaints.filter((c) => c.created_by_id === currentUser.id);
    return filterMockComplaints(mine, query)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((c) => hydrateComplaint(db, c));
  }

  if (path === "/complaints" && method === "GET") {
    if (currentUser.role !== "admin") throw new ApiError("Admin access required.", 403);
    return filterMockComplaints(db.complaints, query)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((c) => hydrateComplaint(db, c));
  }

  if (path === "/assignments/me" && method === "GET") {
    if (currentUser.role !== "maintenance_staff") {
      throw new ApiError("Maintenance staff access required.", 403);
    }
    const mine = db.complaints.filter((c) => c.assigned_staff_id === currentUser.id);
    return filterMockComplaints(mine, query)
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      .map((c) => hydrateComplaint(db, c));
  }

  // --- Complaint Sub-Routes (/complaints/{id}...) ---
  const detailMatch = path.match(/^\/complaints\/(\d+)(?:\/(priority|assign|assignments|status|remarks|history))?$/);
  if (detailMatch) {
    const complaintId = Number(detailMatch[1]);
    const sub = detailMatch[2] || "";
    const complaint = db.complaints.find((c) => c.id === complaintId);
    if (!complaint) throw new ApiError("Complaint not found.", 404);

    const canView =
      currentUser.role === "admin" ||
      complaint.created_by_id === currentUser.id ||
      complaint.assigned_staff_id === currentUser.id;

    if (!sub && method === "GET") {
      if (!canView) throw new ApiError("You do not have permission to view this complaint.", 403);
      return hydrateComplaint(db, complaint);
    }

    if (sub === "history" && method === "GET") {
      if (!canView) throw new ApiError("You do not have permission to view this history.", 403);
      return db.history
        .filter((h) => h.complaint_id === complaintId)
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
        .map((h) => ({
          id: h.id,
          complaint_id: h.complaint_id,
          changed_by: userSummary(db.users.find((u) => u.id === h.changed_by_id)),
          old_status: h.old_status,
          new_status: h.new_status,
          action_type: h.action_type,
          remarks: h.remarks,
          created_at: h.created_at,
        }));
    }

    if (sub === "priority" && method === "PATCH") {
      if (currentUser.role !== "admin") throw new ApiError("Admin access required.", 403);
      complaint.priority = body.priority;
      complaint.updated_at = now;
      db.history.push({
        id: nextId(db.history),
        complaint_id: complaintId,
        changed_by_id: currentUser.id,
        old_status: complaint.status,
        new_status: complaint.status,
        action_type: "PRIORITY_CHANGE",
        remarks: body.remarks || `Priority changed to ${body.priority}.`,
        created_at: now,
      });
      saveMockDb(db);
      return hydrateComplaint(db, complaint);
    }

    if (sub === "assign" && method === "POST") {
      if (currentUser.role !== "admin") throw new ApiError("Admin access required.", 403);
      if (complaint.status === "Resolved") {
        throw new ApiError("Cannot assign or reassign a Resolved complaint.", 409);
      }
      const staff = db.users.find(
        (u) => u.id === Number(body.staff_id) && u.role === "maintenance_staff"
      );
      if (!staff || !staff.is_active) {
        throw new ApiError("Selected maintenance staff is not active.", 400);
      }
      const isReassign = complaint.assigned_staff_id !== null;
      db.assignments.forEach((a) => {
        if (a.complaint_id === complaintId && a.is_active) {
          a.is_active = false;
          a.unassigned_at = now;
        }
      });
      db.assignments.push({
        id: nextId(db.assignments),
        complaint_id: complaintId,
        staff_id: staff.id,
        assigned_by_id: currentUser.id,
        is_active: true,
        assigned_at: now,
        unassigned_at: null,
      });
      const oldStatus = complaint.status;
      complaint.assigned_staff_id = staff.id;
      if (complaint.status === "Pending") {
        complaint.status = "Assigned";
      }
      complaint.updated_at = now;
      db.history.push({
        id: nextId(db.history),
        complaint_id: complaintId,
        changed_by_id: currentUser.id,
        old_status: oldStatus,
        new_status: complaint.status,
        action_type: isReassign ? "REASSIGNED" : "ASSIGNED",
        remarks:
          body.remarks ||
          `${isReassign ? "Reassigned" : "Assigned"} to ${staff.full_name}.`,
        created_at: now,
      });
      saveMockDb(db);
      return hydrateComplaint(db, complaint);
    }

    if (sub === "assignments" && method === "GET") {
      if (currentUser.role !== "admin") throw new ApiError("Admin access required.", 403);
      return db.assignments
        .filter((a) => a.complaint_id === complaintId)
        .sort((a, b) => new Date(b.assigned_at) - new Date(a.assigned_at))
        .map((a) => ({
          id: a.id,
          complaint_id: a.complaint_id,
          staff: userSummary(db.users.find((u) => u.id === a.staff_id)),
          assigned_by: userSummary(db.users.find((u) => u.id === a.assigned_by_id)),
          is_active: a.is_active,
          assigned_at: a.assigned_at,
          unassigned_at: a.unassigned_at,
        }));
    }

    if (sub === "status" && method === "PATCH") {
      if (
        currentUser.role !== "maintenance_staff" ||
        complaint.assigned_staff_id !== currentUser.id
      ) {
        throw new ApiError("Only the assigned Maintenance Staff can update status.", 403);
      }
      const nextStatus = body.status;
      const valid =
        (complaint.status === "Assigned" && nextStatus === "In Progress") ||
        (complaint.status === "In Progress" && nextStatus === "Resolved");
      if (!valid) {
        throw new ApiError(
          `Invalid status transition from ${complaint.status} to ${nextStatus}.`,
          400
        );
      }
      if (nextStatus === "Resolved" && !String(body.resolution_remarks || "").trim()) {
        throw new ApiError("Resolution remarks are required before marking Resolved.", 400);
      }
      const oldStatus = complaint.status;
      complaint.status = nextStatus;
      if (body.resolution_remarks) {
        complaint.resolution_remarks = String(body.resolution_remarks).trim();
      }
      if (nextStatus === "Resolved") {
        complaint.resolved_at = now;
      }
      complaint.updated_at = now;
      db.history.push({
        id: nextId(db.history),
        complaint_id: complaintId,
        changed_by_id: currentUser.id,
        old_status: oldStatus,
        new_status: nextStatus,
        action_type: "STATUS_CHANGE",
        remarks:
          body.resolution_remarks ||
          `Status moved from ${oldStatus} to ${nextStatus}.`,
        created_at: now,
      });
      saveMockDb(db);
      return hydrateComplaint(db, complaint);
    }

    if (sub === "remarks" && method === "PATCH") {
      if (
        currentUser.role !== "maintenance_staff" ||
        complaint.assigned_staff_id !== currentUser.id
      ) {
        throw new ApiError("Only the assigned Maintenance Staff can update remarks.", 403);
      }
      const remarks = String(body.resolution_remarks || "").trim();
      if (!remarks) {
        throw new ApiError("Resolution remarks cannot be empty.", 400);
      }
      complaint.resolution_remarks = remarks;
      complaint.updated_at = now;
      db.history.push({
        id: nextId(db.history),
        complaint_id: complaintId,
        changed_by_id: currentUser.id,
        old_status: complaint.status,
        new_status: complaint.status,
        action_type: "REMARKS_UPDATED",
        remarks,
        created_at: now,
      });
      saveMockDb(db);
      return hydrateComplaint(db, complaint);
    }
  }

  // --- Users & Staff Management ---
  if (path === "/users/staff" && method === "GET") {
    if (currentUser.role !== "admin") throw new ApiError("Admin access required.", 403);
    let staff = db.users.filter((u) => u.role === "maintenance_staff");
    if (query.is_active === "true") staff = staff.filter((u) => u.is_active);
    if (query.is_active === "false") staff = staff.filter((u) => !u.is_active);
    return staff;
  }

  if (path === "/users/staff" && method === "POST") {
    if (currentUser.role !== "admin") throw new ApiError("Admin access required.", 403);
    const email = String(body.email || "").trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw new ApiError("A user with this email already exists.", 409);
    }
    const newStaff = {
      id: nextId(db.users),
      full_name: String(body.full_name || "").trim(),
      email,
      role: "maintenance_staff",
      department: body.department ? String(body.department).trim() : null,
      is_active: true,
      created_at: now,
    };
    db.users.push(newStaff);
    saveMockDb(db);
    return newStaff;
  }

  const userStatusMatch = path.match(/^\/users\/(\d+)\/status$/);
  if (userStatusMatch && method === "PATCH") {
    if (currentUser.role !== "admin") throw new ApiError("Admin access required.", 403);
    const userId = Number(userStatusMatch[1]);
    const target = db.users.find((u) => u.id === userId);
    if (!target) throw new ApiError("User not found.", 404);
    target.is_active = Boolean(body.is_active);
    saveMockDb(db);
    return target;
  }

  throw new ApiError(`Mock endpoint not found: ${method} ${path}`, 404);
}
