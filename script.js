// ==================================================
// SCMS - FIREBASE REALTIME DATABASE
// Firebase URL dan lokasi data ESP32
// ==================================================

const FIREBASE_URL =
  "https://monitoring-kelas-67f05-default-rtdb.asia-southeast1.firebasedatabase.app";

const DATABASE_PATH = "/monitoring.json";
const REFRESH_INTERVAL = 2000;

const connectionDot = document.getElementById("connectionDot");
const connectionText = document.getElementById("connectionText");
const historyTable = document.getElementById("historyTable");

function setStatus(id, text, type = "") {
  const element = document.getElementById(id);
  element.textContent = text;
  element.className = "status" + (type ? " " + type : "");
}

function statusClass(status) {
  const value = String(status || "").toLowerCase();

  if (["normal", "tenang", "tidak ada", "cukup", "terang", "kondusif"].includes(value)) return "normal";
  if (["dingin", "kering", "lembap", "sedang"].includes(value)) return "warning";
  if (["panas", "gelap", "bising", "terdeteksi", "perlu perhatian"].includes(value)) return "danger";

  return "";
}

function updateConnection(online) {
  connectionDot.className = online ? "dot online" : "dot offline";
  connectionText.textContent = online ? "Terhubung" : "Terputus";
}

async function loadData() {
  try {
    const response = await fetch(FIREBASE_URL + DATABASE_PATH, {
      cache: "no-store"
    });

    if (!response.ok) throw new Error("HTTP " + response.status);

    const result = await response.json();
    updateConnection(true);

    if (!result || typeof result !== "object") {
      showEmpty();
      return;
    }

    const records = Object.entries(result)
      .filter(([, value]) => value && typeof value === "object")
      .map(([id, value]) => ({ id, ...value }))
      .sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0));

    if (records.length === 0) {
      showEmpty();
      return;
    }

    displayLatest(records[records.length - 1]);
    displayHistory(records.slice(-10).reverse());

  } catch (error) {
    console.error("Firebase error:", error);
    updateConnection(false);
    historyTable.innerHTML =
      '<tr><td colspan="8" class="empty">Gagal mengambil data Firebase. Periksa URL dan Firebase Rules.</td></tr>';
  }
}

function displayLatest(data) {
  document.getElementById("temperature").textContent =
    data.temperature == null ? "-- °C" : Number(data.temperature).toFixed(1) + " °C";
  setStatus("temperatureStatus", data.temperatureStatus || "Tidak tersedia", statusClass(data.temperatureStatus));

  document.getElementById("humidity").textContent =
    data.humidity == null ? "-- %" : Number(data.humidity).toFixed(1) + " %";
  setStatus("humidityStatus", data.humidityStatus || "Tidak tersedia", statusClass(data.humidityStatus));

  document.getElementById("lightValue").textContent =
    data.lightValue ?? "--";
  setStatus("lightStatus", data.lightStatus || "Tidak tersedia", statusClass(data.lightStatus));

  document.getElementById("soundValue").textContent =
    data.soundValue ?? "--";
  setStatus("soundStatus", data.soundStatus || "Tidak tersedia", statusClass(data.soundStatus));

  setStatus(
    "vibrationStatus",
    data.vibrationStatus || "Tidak tersedia",
    statusClass(data.vibrationStatus)
  );

  const environmentStatuses = [
    data.temperatureStatus,
    data.humidityStatus,
    data.lightStatus,
    data.soundStatus
  ].filter(Boolean).map(value => String(value).toLowerCase());

  const hasProblem = environmentStatuses.some(value =>
    ["panas", "gelap", "bising"].includes(value)
  );

  const roomStatus = environmentStatuses.length === 0
    ? "Tidak tersedia"
    : hasProblem ? "Perlu Perhatian" : "Kondusif";

  setStatus("roomStatus", roomStatus, statusClass(roomStatus));
}

function displayHistory(records) {
  historyTable.innerHTML = "";

  records.forEach((data, index) => {
    const row = document.createElement("tr");

    const values = [
      index + 1,
      data.id,
      data.dateTime || "Belum tersedia",
      data.temperature == null ? "--" : Number(data.temperature).toFixed(1) + " °C",
      data.humidity == null ? "--" : Number(data.humidity).toFixed(1) + " %",
      data.lightValue ?? "--",
      data.soundValue ?? "--",
      data.vibrationStatus || "--"
    ];

    values.forEach(value => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    historyTable.appendChild(row);
  });
}

function showEmpty() {
  historyTable.innerHTML =
    '<tr><td colspan="8" class="empty">Belum ada data monitoring dari ESP32.</td></tr>';

  document.getElementById("temperature").textContent = "-- °C";
  document.getElementById("humidity").textContent = "-- %";
  document.getElementById("lightValue").textContent = "--";
  document.getElementById("soundValue").textContent = "--";

  setStatus("temperatureStatus", "Menunggu data");
  setStatus("humidityStatus", "Menunggu data");
  setStatus("lightStatus", "Menunggu data");
  setStatus("soundStatus", "Menunggu data");
  setStatus("vibrationStatus", "Menunggu data");
  setStatus("roomStatus", "Menunggu data");
}

function updateClock() {
  const now = new Date();

  document.getElementById("currentDate").textContent =
    now.toLocaleDateString("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });

  document.getElementById("currentTime").textContent =
    now.toLocaleTimeString("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }) + " WIB";
}

document.getElementById("refreshButton").addEventListener("click", loadData);

updateClock();
loadData();

setInterval(updateClock, 1000);
setInterval(loadData, REFRESH_INTERVAL);
