/* KG Alarme GPS (Plugins Natifs Android) — # Kele-GN # */
const STORE_KEY = "kg_alarms_gps_v2";
const ALARM_CHANNEL = "kg-alarm-channel";

let alarms = [];
let targetZone = null;
let watchId = null;
let beepTimer = null;
let lastMinute = "";
let lastPos = null;

try { alarms = JSON.parse(localStorage.getItem(STORE_KEY) || "[]"); } catch (e) { alarms = []; }

const clockEl = document.getElementById("clock");
const lockScreen = document.getElementById("lockScreen");
const appContent = document.getElementById("appContent");
const lockMsg = document.getElementById("lockMsg");
const alarmList = document.getElementById("alarmList");
const ringBox = document.getElementById("ringBox");
const ringTitle = document.getElementById("ringTitle");

const CapPlugins = (window.Capacitor && window.Capacitor.Plugins) ? window.Capacitor.Plugins : {};
const LocalNotifications = CapPlugins.LocalNotifications || null;
const NativeBiometric = window.KGNativeBiometric || null;
const CapGeo = CapPlugins.Geolocation || null;
const Haptics = CapPlugins.Haptics || null;
const SecurityPin = window.KGSecurityPin;

function updatePinControls() {
  const configured = SecurityPin?.isConfigured() ?? false;
  document.getElementById("btnSetupPin").hidden = configured;
  document.getElementById("btnPin").hidden = !configured;
  document.getElementById("btnRecovery").hidden = !configured;
  document.getElementById("pinInput").placeholder = configured
    ? "PIN (4 à 8 chiffres)"
    : "Créer un PIN (4 à 8 chiffres)";
  document.getElementById("recoveryInput").placeholder = configured
    ? "Code de récupération"
    : "Code de récupération à conserver";
  if (!configured) {
    lockMsg.textContent = "Configure un PIN et un code de récupération.";
  }
}

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(alarms)); } catch (e) {}
}

async function initNativeNotifications() {
  if (!LocalNotifications) return;
  try {
    await LocalNotifications.requestPermissions();
    if (LocalNotifications.createChannel) {
      await LocalNotifications.createChannel({
        id: ALARM_CHANNEL,
        name: "Alarmes KG",
        description: "Notifications et alarmes prioritaires # Kele-GN #",
        importance: 5,
        visibility: 1,
        vibration: true
      });
    }
    if (LocalNotifications.addListener) {
      LocalNotifications.addListener("localNotificationReceived", (n) => {
        triggerAlarm((n && n.title) ? n.title : "Alarme !");
      });
    }
  } catch (e) {
    console.warn("Init notifications :", e && e.message ? e.message : e);
  }
}

async function scheduleNativeAlarm(alarm) {
  if (!LocalNotifications) return;
  try {
    const parts = String(alarm.time || "07:00").split(":");
    const hh = Number(parts[0] || 7);
    const mm = Number(parts[1] || 0);
    const now = new Date();
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
    if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);

    const notifId = Math.abs(Number(alarm.id) % 2147483647) || 1;
    await LocalNotifications.schedule({
      notifications: [{
        id: notifId,
        title: "⏰ " + (alarm.label || "Alarme KG"),
        body: "Il est " + alarm.time + " — # Kele-GN #",
        channelId: ALARM_CHANNEL,
        schedule: { at, allowWhileIdle: true },
        extra: { alarmId: alarm.id }
      }]
    });
    console.log("Notification native programmée :", at.toLocaleString());
  } catch (e) {
    console.warn("Programmation alarme native :", e && e.message ? e.message : e);
  }
}

async function cancelNativeAlarm(alarmId) {
  if (!LocalNotifications) return;
  try {
    const notifId = Math.abs(Number(alarmId) % 2147483647) || 1;
    await LocalNotifications.cancel({ notifications: [{ id: notifId }] });
  } catch (e) {}
}

async function unlock() {
  lockScreen.classList.add("hidden");
  appContent.classList.remove("hidden");
  renderAlarms();
  await initNativeNotifications();
  console.log("Application déverrouillée — # Kele-GN #");
}

document.getElementById("btnSetupPin").addEventListener("click", async () => {
  const pin = document.getElementById("pinInput").value.trim();
  const recoveryCode = document.getElementById("recoveryInput").value.trim();
  try {
    await SecurityPin.setPin(pin, recoveryCode);
    document.getElementById("pinInput").value = "";
    document.getElementById("recoveryInput").value = "";
    updatePinControls();
    lockMsg.textContent = "PIN enregistré. Conserve ton code de récupération.";
  } catch (e) {
    lockMsg.textContent = e.message || "Impossible d'enregistrer le PIN.";
  }
});

document.getElementById("btnPin").addEventListener("click", async () => {
  const pin = document.getElementById("pinInput").value.trim();
  try {
    if (await SecurityPin.verifyPin(pin)) {
      await unlock();
    } else {
      lockMsg.textContent = "PIN incorrect.";
    }
  } catch (e) {
    lockMsg.textContent = e.message || "Impossible de vérifier le PIN.";
  }
});

document.getElementById("btnRecovery").addEventListener("click", async () => {
  const recoveryCode = document.getElementById("recoveryInput").value.trim();
  try {
    if (await SecurityPin.verifyRecovery(recoveryCode)) {
      await unlock();
    } else {
      lockMsg.textContent = "Code de récupération incorrect.";
    }
  } catch (e) {
    lockMsg.textContent = e.message || "Impossible de vérifier le code.";
  }
});

document.getElementById("btnBio").addEventListener("click", async () => {
  if (NativeBiometric) {
    try {
      lockMsg.textContent = "Vérification de l'empreinte...";
      const avail = await NativeBiometric.isAvailable();
      if (!avail || !avail.isAvailable) {
        lockMsg.textContent = "Biométrie non configurée sur ce téléphone — utilise ton PIN.";
        return;
      }
      await NativeBiometric.authenticate({
        reason: "Déverrouiller KG Alarme GPS",
        title: "Empreinte digitale",
        subtitle: "# Kele-GN #",
        description: "Pose ton doigt sur le capteur",
        useFallback: true,
        maxAttempts: 3
      });
      await unlock();
      return;
    } catch (e) {
      lockMsg.textContent = "Empreinte annulée ou refusée — utilise ton PIN.";
      return;
    }
  }
  lockMsg.textContent = "Biométrie native indisponible — utilise ton PIN.";
});

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 880;
    osc.connect(ctx.destination);
    osc.start();
    setTimeout(() => { osc.stop(); ctx.close(); }, 350);
  } catch (e) {}
  if (Haptics && Haptics.vibrate) {
    Haptics.vibrate({ duration: 400 }).catch(() => {});
  } else if (navigator.vibrate) {
    navigator.vibrate([350, 150, 350]);
  }
}

async function showInstantNotification(title, body) {
  if (!LocalNotifications) return;
  try {
    await LocalNotifications.schedule({
      notifications: [{
        id: Math.floor(Date.now() % 2147483647),
        title,
        body,
        channelId: ALARM_CHANNEL,
        schedule: { at: new Date(Date.now() + 500), allowWhileIdle: true }
      }]
    });
  } catch (e) {}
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
document.getElementById("btnSnooze").addEventListener("click", async () => {
  stopAlarm();
  const d = new Date(Date.now() + 5 * 60000);
  const hhmm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  const item = { id: Date.now(), time: hhmm, label: "Rappel +5 min", enabled: true };
  alarms.push(item);
  save();
  renderAlarms();
  await scheduleNativeAlarm(item);
});

function renderAlarms() {
  alarmList.innerHTML = alarms.map(a =>
    '<div class="alarm-item">' +
      '<div><strong>' + a.time + '</strong><div class="muted">' + a.label + '</div></div>' +
      '<button type="button" class="btn-red" data-del="' + a.id + '">Suppr</button>' +
    '</div>'
  ).join("") || '<p class="muted">Aucune alarme programmée.</p>';
}

document.getElementById("btnAddAlarm").addEventListener("click", async () => {
  const time = document.getElementById("alarmTime").value;
  const label = document.getElementById("alarmLabel").value.trim() || "Alarme";
  if (!time) return;
  const item = { id: Date.now(), time, label, enabled: true };
  alarms.push(item);
  save();
  renderAlarms();
  document.getElementById("alarmLabel").value = "";
  await scheduleNativeAlarm(item);
  console.log("Alarme ajoutée :", time, label);
});

alarmList.addEventListener("click", async (e) => {
  const id = e.target.dataset && e.target.dataset.del;
  if (!id) return;
  await cancelNativeAlarm(id);
  alarms = alarms.filter(a => String(a.id) !== String(id));
  save();
  renderAlarms();
});

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = x => x * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function onGpsUpdate(lat, lng) {
  lastPos = { lat, lng };
  const statusEl = document.getElementById("gpsStatus");
  statusEl.textContent = "Position : " + lat.toFixed(5) + ", " + lng.toFixed(5);
  const map = document.getElementById("gpsMap");
  map.href = "https://www.openstreetmap.org/?mlat=" + lat + "&mlon=" + lng + "#map=16/" + lat + "/" + lng;
  map.classList.remove("hidden");
  if (targetZone) {
    const d = Math.round(haversine(lat, lng, targetZone.lat, targetZone.lng));
    document.getElementById("gpsDist").textContent = "Distance de la zone : " + d + " m";
    if (d <= Number(document.getElementById("gpsRadius").value || 200)) {
      triggerAlarm("Zone GPS atteinte !");
      showInstantNotification("📍 Zone GPS atteinte !", "Distance : " + d + " m — # Kele-GN #");
      targetZone = null;
    }
  }
}

document.getElementById("btnGpsStart").addEventListener("click", async () => {
  const statusEl = document.getElementById("gpsStatus");
  statusEl.textContent = "Recherche GPS...";
  if (CapGeo && CapGeo.requestPermissions && CapGeo.watchPosition) {
    try {
      await CapGeo.requestPermissions();
      if (watchId !== null && CapGeo.clearWatch) await CapGeo.clearWatch({ id: watchId });
      watchId = await CapGeo.watchPosition({ enableHighAccuracy: true }, (pos, err) => {
        if (err) { statusEl.textContent = "Erreur GPS : " + err.message; return; }
        if (pos && pos.coords) onGpsUpdate(pos.coords.latitude, pos.coords.longitude);
      });
      return;
    } catch (e) {
      statusEl.textContent = "Erreur GPS natif : " + (e.message || e);
    }
  }
  if (!navigator.geolocation) {
    statusEl.textContent = "GPS non supporté";
    return;
  }
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = navigator.geolocation.watchPosition(
    (pos) => onGpsUpdate(pos.coords.latitude, pos.coords.longitude),
    (err) => { statusEl.textContent = "Erreur GPS : " + err.message; },
    { enableHighAccuracy: true }
  );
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

console.log("KG Alarme GPS (Natifs) prêt — # Kele-GN #");
updatePinControls();