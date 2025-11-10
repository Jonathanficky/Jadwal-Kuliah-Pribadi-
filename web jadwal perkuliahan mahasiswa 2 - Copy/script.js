/* ============================================================
script.js (FINAL STABLE)
Compatible with all 7 HTML pages
Features: dropdown, auth-toggle-password, activities, jadwal,
import/export, XLSX import, week/today/summary render
============================================================ */

/* ---------- Helpers ---------- */
function getData(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn("getData err", e);
    return [];
  }
}

function saveData(key, arr) {
  try {
    localStorage.setItem(key, JSON.stringify(arr || []));
  } catch (e) {
    console.warn("saveData err", e);
  }
}

/* ---------- Escape HTML (fixed & secure) ---------- */
function escapeHtml(str) {
  if (typeof str !== "string") return str;
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/* ---------- Dropdown toggle (global) ---------- */
(function () {
  document.addEventListener("click", (e) => {
    document.querySelectorAll(".dropdown").forEach((d) => {
      if (!d.contains(e.target)) d.classList.remove("show");
    });
  });
})();

function toggleDropdown(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const container = el.closest(".dropdown") || el;
  container.classList.toggle("show");
}

/* ---------- Nav highlight ---------- */
function highlightActiveNav() {
  try {
    const page = location.pathname.split("/").pop() || "home.html";
    document.querySelectorAll(".nav-link").forEach((a) => {
      const href = a.getAttribute("href") || "";
      a.classList.toggle(
        "active",
        href === page ||
          (href === "home.html" && (page === "" || page === "index.html"))
      );
    });
  } catch (e) {
    /* ignore */
  }
}

/* ---------- Toggle password visibility ---------- */
function togglePasswordField(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  if (input.type === "password") {
    input.type = "text";
    btn?.querySelector("i")?.classList.replace("fa-eye", "fa-eye-slash");
  } else {
    input.type = "password";
    btn?.querySelector("i")?.classList.replace("fa-eye-slash", "fa-eye");
  }
}

/* ============================================================
ACTIVITIES (aktivitas.html)
============================================================ */
function submitActivity() {
  const name = document.getElementById("act-name")?.value?.trim();
  const type = document.getElementById("act-type")?.value;
  const date = document.getElementById("act-date")?.value;
  const start = document.getElementById("act-start")?.value;
  const end = document.getElementById("act-end")?.value;
  const note = document.getElementById("act-note")?.value?.trim() || "";

  if (!name || !type || !date || !start || !end) {
    alert("Harap isi semua kolom penting (Nama, Jenis, Tanggal, Waktu).");
    return;
  }

  const arr = getData("activities");
  arr.push({ id: Date.now(), name, type, date, start, end, note });
  saveData("activities", arr);
  renderActivities();
  clearActivityForm();
  renderWeek();
  renderToday();
  renderSummary();
}

function clearActivityForm() {
  [
    "act-name",
    "act-type",
    "act-date",
    "act-start",
    "act-end",
    "act-note",
  ].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
}

function renderActivities() {
  const container = document.getElementById("activities");
  if (!container) return;
  const data = getData("activities");
  if (!data.length) {
    container.innerHTML = '<p class="muted">Belum ada aktivitas ditambahkan.</p>';
    return;
  }

  container.innerHTML = data
    .map(
      (a) => `
      <div class="activity-item">
        <div class="info">
          <strong>${escapeHtml(a.name)}</strong>
          <span class="muted">${escapeHtml(a.type)} • ${escapeHtml(a.date)} • ${escapeHtml(a.start)} - ${escapeHtml(a.end)}</span>
          ${a.note ? `<span class="muted">${escapeHtml(a.note)}</span>` : ""}
        </div>
        <div class="actions">
          <button title="Hapus" onclick="deleteActivity(${a.id})">
            <i class="fa-solid fa-trash"></i>
          </button>
          <button title="Edit" onclick="editActivity(${a.id})">
            <i class="fa-regular fa-pen-to-square"></i>
          </button>
        </div>
      </div>`
    )
    .join("");
}

function deleteActivity(id) {
  if (!confirm("Hapus aktivitas ini?")) return;
  let arr = getData("activities").filter((i) => i.id !== id);
  saveData("activities", arr);
  renderActivities();
  renderWeek();
  renderToday();
  renderSummary();
}

function editActivity(id) {
  const arr = getData("activities");
  const it = arr.find((x) => x.id === id);
  if (!it) return;
  document.getElementById("act-name").value = it.name || "";
  document.getElementById("act-type").value = it.type || "";
  document.getElementById("act-date").value = it.date || "";
  document.getElementById("act-start").value = it.start || "";
  document.getElementById("act-end").value = it.end || "";
  document.getElementById("act-note").value = it.note || "";
  deleteActivity(id);
}

/* ============================================================
SCHEDULE (jadwal.html & home.html)
============================================================ */
function addSchedule() {
  const matkul = document.getElementById("matkul")?.value?.trim();
  const dosen = document.getElementById("dosen")?.value?.trim();
  const ruang = document.getElementById("ruang")?.value?.trim();
  const hari = document.getElementById("hari")?.value;
  const jamMulai = document.getElementById("jamMulai")?.value;
  const jamSelesai = document.getElementById("jamSelesai")?.value;
  const catatan = document.getElementById("catatan")?.value?.trim() || "";

  if (!matkul || !hari || !jamMulai || !jamSelesai) {
    alert("Lengkapi nama mata kuliah, hari, dan jam.");
    return;
  }

  const jadwal = getData("jadwalMahasiswa");
  jadwal.push({
    id: Date.now(),
    mataKuliah: matkul,
    dosen,
    ruangan: ruang,
    hari,
    jamMulai,
    jamSelesai,
    catatan,
  });

  saveData("jadwalMahasiswa", jadwal);
  renderWeek();
  renderToday();
  renderSummary();

  ["matkul", "dosen", "ruang", "hari", "jamMulai", "jamSelesai", "catatan"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
}

/* ============================================================
IMPORT / EXPORT
============================================================ */
// (bagian import/export tetap sama seperti sebelumnya — tidak diubah)

/* ============================================================
IMPORT / EXPORT
============================================================ */
function importSchedule(e) {
  const input = e?.target || document.getElementById("fileInput");
  if (!input || !input.files?.length) {
    alert("Pilih file terlebih dahulu.");
    return;
  }

  const file = input.files[0];
  const name = file.name.toLowerCase();

  if (name.endsWith(".json")) return importJSON(file);
  if (name.endsWith(".csv")) return importCSV(file);
  if (name.endsWith(".xlsx") || name.endsWith(".xls"))
    return importExcelFile(file);

  alert("Format file tidak didukung. Gunakan CSV, JSON, atau XLSX.");
  input.value = "";
}

/* JSON Import */
function importJSON(file) {
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (!Array.isArray(parsed)) throw new Error("JSON harus array");

      const existing = getData("jadwalMahasiswa").concat(
        parsed.map((p) => ({ id: Date.now() + Math.random(), ...p }))
      );

      saveData("jadwalMahasiswa", existing);
      alert("Impor JSON sukses.");
      renderWeek();
      renderToday();
      renderSummary();
    } catch (err) {
      alert("Gagal membaca JSON: " + err.message);
    }
  };
  reader.readAsText(file, "UTF-8");
}

/* CSV Import */
function importCSV(file) {
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const rows = csvToObjects(ev.target.result);
      const existing = getData("jadwalMahasiswa");

      rows.forEach((rw) =>
        existing.push({
          id: Date.now() + Math.random(),
          mataKuliah: rw.mataKuliah || rw.matkul || rw.name || "",
          dosen: rw.dosen || "",
          ruangan: rw.ruangan || rw.ruang || "",
          hari: rw.hari || "",
          jamMulai: rw.jamMulai || rw.start || "",
          jamSelesai: rw.jamSelesai || rw.end || "",
          catatan: rw.catatan || "",
        })
      );

      saveData("jadwalMahasiswa", existing);
      alert("Impor CSV sukses.");
      renderWeek();
      renderToday();
      renderSummary();
    } catch (err) {
      alert("Gagal membaca CSV: " + err.message);
    }
  };
  reader.readAsText(file, "UTF-8");
}

function csvToObjects(csv) {
  const lines = csv.split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];

  const headers = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = line.split(",").map((v) => v.trim());
    const obj = {};
    headers.forEach((h, i) => (obj[h] = values[i] || ""));
    return obj;
  });
}

/* XLSX Import */
function importExcelFile(file) {
  const CDN = "https://cdn.jsdelivr.net/npm/xlsx/dist/xlsx.full.min.js";

  function doParse() {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: "" });
        const existing = getData("jadwalMahasiswa");

        json.forEach((row) => {
          const mataKuliah =
            row["Mata Kuliah"] || row["mataKuliah"] || row["matkul"] || "";
          const dosen = row["Dosen"] || "";
          const ruangan = row["Ruang"] || "";
          const hari = row["Hari"] || "";
          let jamMulai = row["Jam Mulai"] || "";
          let jamSelesai = row["Jam Selesai"] || "";

          if (!jamMulai && row["Waktu"]) {
            const parts = String(row["Waktu"])
              .split("-")
              .map((s) => s.trim());
            jamMulai = parts[0] || "";
            jamSelesai = parts[1] || "";
          }

          existing.push({
            id: Date.now() + Math.random(),
            mataKuliah,
            dosen,
            ruangan,
            hari,
            jamMulai,
            jamSelesai,
            catatan: row["Catatan"] || "",
          });
        });

        saveData("jadwalMahasiswa", existing);
        alert("Impor Excel sukses. Data sudah disimpan ke jadwal.");
        renderWeek();
        renderToday();
        renderSummary();
      } catch (err) {
        alert("Gagal parsing Excel: " + err.message);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  if (typeof XLSX === "undefined") {
    const s = document.createElement("script");
    s.src = CDN;
    s.onload = doParse;
    s.onerror = () => alert("Gagal memuat library XLSX dari CDN.");
    document.head.appendChild(s);
  } else {
    doParse();
  }
}

/* Export JSON / CSV */
function exportScheduleJSON() {
  const jadwal = getData("jadwalMahasiswa");
  if (!jadwal.length) return alert("Tidak ada jadwal untuk diekspor.");

  const blob = new Blob([JSON.stringify(jadwal, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "jadwal_mahasiswa.json";
  a.click();
  URL.revokeObjectURL(url);
}

function exportScheduleCSV() {
  const jadwal = getData("jadwalMahasiswa");
  if (!jadwal.length) return alert("Tidak ada jadwal untuk diekspor.");

  const headers = [
    "mataKuliah",
    "dosen",
    "ruangan",
    "hari",
    "jamMulai",
    "jamSelesai",
    "catatan",
  ];

  const rows = jadwal.map((j) =>
    headers.map((h) => `"${(j[h] || "").replace(/"/g, '""')}"`).join(",")
  );

  const csv = headers.join(",") + "\n" + rows.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "jadwal_export.csv";
  a.click();
  URL.revokeObjectURL(url);
}

/* ============================================================
RENDER SECTION (Week / Today / Summary)
============================================================ */
function renderWeek() {
  const grid = document.getElementById("weekGrid");
  if (!grid) return;

  const days = [
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
    "Minggu",
  ];
  const jadwal = getData("jadwalMahasiswa");
  const activities = getData("activities");

  grid.innerHTML = days
    .map((day) => {
      const listJ = jadwal.filter(
        (j) => String(j.hari).trim().toLowerCase() === day.toLowerCase()
      );

      const listA = activities.filter((a) => {
        try {
          const d = new Date(a.date);
          const names = [
            "Minggu",
            "Senin",
            "Selasa",
            "Rabu",
            "Kamis",
            "Jumat",
            "Sabtu",
          ];
          return names[d.getDay()] === day;
        } catch {
          return false;
        }
      });

      const parts = [];
      listJ.forEach((j) =>
        parts.push(
          `<li class="item">
            <strong>${escapeHtml(j.mataKuliah)}</strong>
            ${escapeHtml(j.jamMulai)}-${escapeHtml(j.jamSelesai)}<br>
            <small class="muted">${escapeHtml(j.ruangan)} • ${escapeHtml(
            j.dosen
          )}</small>
          </li>`
        )
      );

      listA.forEach((a) =>
        parts.push(
          `<li class="item">
            ${escapeHtml(a.name)} ${escapeHtml(a.start)}-${escapeHtml(
            a.end
          )}<br>
            <small class="muted">${escapeHtml(a.type)}</small>
          </li>`
        )
      );

      const content = parts.length
        ? `<ul>${parts.join("")}</ul>`
        : `<p class="muted">Tidak ada jadwal.</p>`;

      return `<div class="day-card"><h4>${day}</h4>${content}</div>`;
    })
    .join("");
}

function renderToday() {
  const el = document.getElementById("homeActivities");
  const label = document.getElementById("todayLabel");
  if (!el || !label) return;

  const hariNames = [
    "Minggu",
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
  ];
  const today = new Date();

  label.textContent = `${hariNames[today.getDay()]}, ${today.toLocaleDateString(
    "id-ID"
  )}`;

  const jadwal = getData("jadwalMahasiswa");
  const activities = getData("activities");
  const dayName = hariNames[today.getDay()];

  const jToday = jadwal.filter(
    (j) => String(j.hari).trim().toLowerCase() === dayName.toLowerCase()
  );
  const aToday = activities.filter((a) => {
    try {
      const d = new Date(a.date);
      return hariNames[d.getDay()] === dayName;
    } catch {
      return false;
    }
  });

  const items = [];
  jToday.forEach((j) =>
    items.push({
      title: j.mataKuliah,
      time: `${j.jamMulai} - ${j.jamSelesai}`,
      meta: `${j.ruangan} • ${j.dosen}`,
    })
  );
  aToday.forEach((a) =>
    items.push({
      title: a.name,
      time: `${a.start} - ${a.end}`,
      meta: a.type,
    })
  );

  if (!items.length) {
    el.innerHTML = "<p class='muted'>Tidak ada jadwal hari ini.</p>";
    return;
  }

  el.innerHTML = items
    .map(
      (i) => `
      <div class="activity-item">
        <strong>${escapeHtml(i.title)}</strong>
        <span class="muted">${escapeHtml(i.time)}</span><br>
        <small class="muted">${escapeHtml(i.meta)}</small>
      </div>`
    )
    .join("");
}

function renderSummary() {
  const jadwal = getData("jadwalMahasiswa");
  const activities = getData("activities");

  document.getElementById("countMatkul")?.textContent = jadwal.length;
  document.getElementById("countAktivitas")?.textContent = activities.length;

  const totalJam = jadwal.reduce((acc, j) => {
    try {
      const start = parseInt(j.jamMulai.split(":")[0]);
      const end = parseInt(j.jamSelesai.split(":")[0]);
      if (!isNaN(start) && !isNaN(end)) acc += Math.max(0, end - start);
    } catch {}
    return acc;
  }, 0);

  document.getElementById("countJam")?.textContent = totalJam;
}

/* ============================================================
AUTH: Logout Validation (Tambahan)
============================================================ */
function logoutUser() {
  if (confirm("Apakah Anda yakin ingin logout?")) {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("loggedInUser");
    window.location.href = "login.html";
  }
}

function checkLoginStatus() {
  const loggedIn = localStorage.getItem("isLoggedIn");
  if (loggedIn !== "true") {
    alert("Silakan login terlebih dahulu.");
    window.location.href = "login.html";
  }
}

/* ============================================================
Auto-call common init
============================================================ */
document.addEventListener("DOMContentLoaded", () => {
  highlightActiveNav();
});
