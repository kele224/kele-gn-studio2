/* KG Alarme GPS — # Kele-GN # */
const DEFAULT_PIN = "1234";
const STORE_KEY = "kg_alarms_gps_v1";
let alarms = [];
let targetZone = null;
let watchId = null;
let beepTimer = null;
let lastMinute = "";

try { alarms = JSON.parse(localStorage.getItem(STORE_KEY) || "[]"); } catch (e) { alarms = []; }

const clockEl = document.getElementById("clock");
const lockScreen = document.getElementById("lockScreen");
const appContent = document.getElementById("appContent");
const lockMsg = document.getElementById("lockMsg");
const alarmList = document.getElementById("alarmList");
const ringBox = document.getElementById("ringBox");
const ringTitle = document.getElementById("ringTitle");

function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(alarms)); } catch (e) {} }

function unlock() {
  lockScreen.classList.add("hidden");
  appContent.classList.remove("hidden");
  renderAlarms();
  console.log("Application déverrouillée — # Kele-GN #");
}

document.getElementById("btnPin").addEventListener("click", () => {
  const pin = document.getElementById("pinInput").value.trim();
  if (pin === DEFAULT_PIN) unlock();
  else lockMsg.textContent = "PIN incorrect (essaie 1234)";
});

document.getElementById("btnBio").addEventListener("click", () => {
  if (!window.PublicKeyCredential) {
    lockMsg.textContent = "Empreinte non disponible ici — utilise le PIN 1234";
    return;
  }
  lockMsg.textContent = "Capteur prêt — utilise le PIN 1234 pour l'aperçu";
});

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 880;
    osc.connect(ctx.destination);
    osc.start();
    setTimeout(() => { osc.stop(); ctx.close(); }, 300);
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
}

function triggerAlarm(label) {
  ringTitle.textContent = "🔔 " + (label || "ALARME !");
  ringBox.classList.remove("hidden");
  playBeep();
  clearInterval(beepTimer);
  beepTimer = setInterval(playBeep, 1500);
  console.log("Alarme déclenchée :", label);
}

function stopAlarm() {
  ringBox.classList.add("hidden");
  clearInterval(beepTimer);
}

document.getElementById("btnStop").addEventListener("click", stopAlarm);
document.getElementById("btnSnooze").addEventListener("click", () => {
  stopAlarm();
  const d = new Date(Date.now() + 5 * 60000);
  const hhmm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  alarms.push({ id: Date.now(), time: hhmm, label: "Rappel +5 min", enabled: true });
  save();
  renderAlarms();
});

function renderAlarms() {
  alarmList.innerHTML = alarms.map(a =>
    '<div class="alarm-item">' +
      '<div><strong>' + a.time + '</strong><div class="muted">' + a.label + '</div></div>' +
      '<button type="button" class="btn-red" data-del="' + a.id + '">Suppr</button>' +
    '</div>'
  ).join("") || '<p class="muted">Aucune alarme programmée.</p>';
}

document.getElementById("btnAddAlarm").addEventListener("click", () => {
  const time = document.getElementById("alarmTime").value;
  const label = document.getElementById("alarmLabel").value.trim() || "Alarme";
  if (!time) return;
  alarms.push({ id: Date.now(), time, label, enabled: true });
  save();
  renderAlarms();
  document.getElementById("alarmLabel").value = "";
  console.log("Alarme ajoutée :", time, label);
});

alarmList.addEventListener("click", (e) => {
  const id = e.target.dataset && e.target.dataset.del;
  if (!id) return;
  alarms = alarms.filter(a => String(a.id) !== String(id));
  save();
  renderAlarms();
});

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = x => x * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon/2)**2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

let lastPos = null;
document.getElementById("btnGpsStart").addEventListener("click", () => {
  const statusEl = document.getElementById("gpsStatus");
  if (!navigator.geolocation) {
    statusEl.textContent = "GPS non supporté";
    return;
  }
  statusEl.textContent = "Recherche GPS...";
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = navigator.geolocation.watchPosition((pos) => {
    lastPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    statusEl.textContent = "Position : " + lastPos.lat.toFixed(5) + ", " + lastPos.lng.toFixed(5);
    const map = document.getElementById("gpsMap");
    map.href = "https://www.openstreetmap.org/?mlat=" + lastPos.lat + "&mlon=" + lastPos.lng + "#map=16/" + lastPos.lat + "/" + lastPos.lng;
    map.classList.remove("hidden");
    if (targetZone) {
      const d = Math.round(haversine(lastPos.lat, lastPos.lng, targetZone.lat, targetZone.lng));
      document.getElementById("gpsDist").textContent = "Distance de la zone : " + d + " m";
      if (d <= Number(document.getElementById("gpsRadius").value || 200)) {
        triggerAlarm("Zone GPS atteinte !");
        targetZone = null;
      }
    }
  }, (err) => {
    statusEl.textContent = "Erreur GPS : " + err.message;
  }, { enableHighAccuracy: true });
});

document.getElementById("btnGpsZone").addEventListener("click", () => {
  if (!lastPos) {
    document.getElementById("gpsDist").textContent = "Clique d'abord sur Localiser";
    return;
  }
  targetZone = { ...lastPos };
  document.getElementById("gpsDist").textContent = "Zone fixée ✅ (" + targetZone.lat.toFixed(4) + ", " + targetZone.lng.toFixed(4) + ")";
});

setInterval(() => {
  const now = new Date();
  const hhmm = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  clockEl.textContent = hhmm + ":" + ss;
  if (hhmm !== lastMinute) {
    lastMinute = hhmm;
    const hit = alarms.find(a => a.enabled && a.time === hhmm);
    if (hit) triggerAlarm(hit.label);
  }
}, 1000);

console.log("KG Alarme GPS prêt — # Kele-GN #");