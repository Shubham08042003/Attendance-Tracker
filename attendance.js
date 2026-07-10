/* ================= ATTENDANCE TRACKER ================= */

let students = [];
let attendance = {};

// DOM elements (initialized on DOMContentLoaded)
let studentName;
let rollNumber;
let tableBody;
let totalStudents;
let presentToday;
let absentToday;
let emptyState;
let dateInput;
let headerDateDisplay;

/* ================= STORAGE ================= */

const loadFromStorage = () => {
  students = JSON.parse(localStorage.getItem("at_students")) || [];
  attendance = JSON.parse(localStorage.getItem("at_attendance")) || {};
};

const saveToStorage = () => {
  localStorage.setItem("at_students", JSON.stringify(students));
  localStorage.setItem("at_attendance", JSON.stringify(attendance));
};

/* ================= UTIL ================= */

const todayStr = () => new Date().toISOString().slice(0, 10);

const makeId = () => crypto.randomUUID?.() || Date.now().toString(36);

const showToast = (msg) => {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2000);
};

const setError = (msg) => {
  document.getElementById("errorMsg").textContent = msg;
};

/* ================= SAMPLE DATA ================= */

const loadSampleData = () => {
  const sampleStudents = [
    { name: "Pratham Jain", roll: "CS-001" },
    { name: "Mehak Sharma", roll: "CS-002" },
    { name: "Maulie Sharma", roll: "CS-003" },
    { name: "Latika Popli", roll: "CS-004" },
    { name: "Anish Kumar", roll: "CS-005" },
    { name: "Jigyasa Shokeen", roll: "CS-006" },
  ];

  let changed = false;
  for (const samp of sampleStudents) {
    const existing = students.find((s) => s.roll === samp.roll);
    if (existing) {
      if (existing.name !== samp.name) {
        existing.name = samp.name;
        changed = true;
      }
    } else {
      students.push({ id: makeId(), name: samp.name, roll: samp.roll });
      changed = true;
    }
  }

  if (!changed) return;

  const today = todayStr();
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  attendance[today] = attendance[today] || {};
  attendance[yesterday] = attendance[yesterday] || {};

  for (const samp of sampleStudents) {
    const student = students.find((s) => s.roll === samp.roll);
    if (!student) continue;

    attendance[today][student.id] = attendance[today][student.id] || (students.indexOf(student) % 2 === 0 ? "present" : "absent");
    attendance[yesterday][student.id] = attendance[yesterday][student.id] || (students.indexOf(student) % 2 === 0 ? "absent" : "present");
  }

  saveToStorage();
};

/* ================= DATE ================= */

const getSelectedDate = () => dateInput.value || todayStr();

const formatDate = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const updateHeaderDate = () => {
  headerDateDisplay.textContent = formatDate(getSelectedDate());
};

const setupEventListeners = () => {
  dateInput.value = todayStr();
  updateHeaderDate();

  dateInput.addEventListener("change", () => {
    updateHeaderDate();
    renderTable();
    updateSummary();
  });

  document.getElementById("addStudentBtn").addEventListener("click", () => {
    const name = studentName.value.trim();
    const roll = rollNumber.value.trim();

    if (!name || !roll) return setError("Fill all fields");

    if (students.some((s) => s.roll.toLowerCase() === roll.toLowerCase()))
      return setError("Duplicate roll");

    students.push({ id: makeId(), name, roll });

    saveToStorage();
    renderTable();
    updateSummary();

    studentName.value = rollNumber.value = "";
    setError("");
    showToast("Student added");
  });
};

/* ================= ATTENDANCE ================= */

const markAttendance = (id, status) => {
  const d = getSelectedDate();
  attendance[d] ||= {};
  attendance[d][id] = status;

  saveToStorage();
  renderTable();
  updateSummary();
};

/* ================= REMOVE ================= */

const removeStudent = (id) => {
  students = students.filter((s) => s.id !== id);
  Object.values(attendance).forEach((day) => delete day[id]);

  saveToStorage();
  renderTable();
  updateSummary();
};

/* ================= PERCENT ================= */

const getPct = (id) => {
  let p = 0,
    t = 0;
  for (let d in attendance) {
    if (attendance[d][id]) {
      t++;
      if (attendance[d][id] === "present") p++;
    }
  }
  return t ? Math.round((p / t) * 100) : null;
};

/* ================= TABLE ================= */

const renderTable = () => {
  const date = getSelectedDate();

  if (students.length === 0) {
    emptyState.style.display = "block";
    tableBody.innerHTML = "";
  } else {
    emptyState.style.display = "none";
    tableBody.innerHTML = students
      .map((s) => {
        const status = attendance[date]?.[s.id] || "Not marked";
        const pct = getPct(s.id);
        const statusClass =
          status === "present"
            ? "badge-present"
            : status === "absent"
              ? "badge-absent"
              : "badge-none";

        return `
          <tr>
            <td>${s.roll}</td>
            <td>${s.name}</td>
            <td><span class="badge ${statusClass}">${status}</span></td>
            <td class="mark-btns">
              <button class="btn-present" onclick="markAttendance('${s.id}','present')">✔</button>
              <button class="btn-absent" onclick="markAttendance('${s.id}','absent')">✖</button>
            </td>
            <td>${pct === null ? '—' : pct + '%'}</td>
            <td><button class="btn-remove" onclick="removeStudent('${s.id}')">🗑</button></td>
          </tr>
        `;
      })
      .join("");
  }
};

/* ================= SUMMARY ================= */

const updateSummary = () => {
  const d = getSelectedDate();
  let p = 0,
    a = 0;

  students.forEach((s) => {
    if (attendance[d]?.[s.id] === "present") p++;
    if (attendance[d]?.[s.id] === "absent") a++;
  });

  totalStudents.textContent = students.length;
  presentToday.textContent = p;
  absentToday.textContent = a;
};

/* ================= CSV ================= */

const setupExport = () => {
  document.getElementById("exportBtn").addEventListener("click", () => {
    const dates = Object.keys(attendance).sort();

    const rows = [
      ["Roll", "Name", ...dates, "%"],
      ...students.map((s) => {
        const pct = getPct(s.id);
        return [
          s.roll,
          s.name,
          ...dates.map((d) => attendance[d]?.[s.id] || ""),
          pct === null ? "—" : pct + "%",
        ];
      }),
    ];

    const csv = rows
      .map((r) =>
        r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(","),
      )
      .join("\n");

    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = "attendance_" + todayStr() + ".csv";
    a.click();
  });
};

/* ================= INIT ================= */

const init = () => {
  loadFromStorage();
  loadSampleData();
  renderTable();
  updateSummary();
};

window.addEventListener("DOMContentLoaded", () => {
  studentName = document.getElementById("studentName");
  rollNumber = document.getElementById("rollNumber");
  tableBody = document.getElementById("tableBody");
  totalStudents = document.getElementById("totalStudents");
  presentToday = document.getElementById("presentToday");
  absentToday = document.getElementById("absentToday");
  emptyState = document.getElementById("emptyState");
  dateInput = document.getElementById("dateInput");
  headerDateDisplay = document.getElementById("headerDateDisplay");

  setupEventListeners();
  setupExport();
  init();
});