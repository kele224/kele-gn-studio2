(() => {
  const APP_NS = "kg:com.kelegn.alarmegps:";
  const memFallback = new Map();

  // --- Stockage résilient (localStorage + repli mémoire) ---
  const store = {
    get(k, fallback = null) {
      const key = APP_NS + k;
      try {
        const raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : (memFallback.get(key) ?? fallback);
      } catch {
        return memFallback.get(key) ?? fallback;
      }
    },
    set(k, val) {
      const key = APP_NS + k;
      try {
        window.localStorage.setItem(key, JSON.stringify(val));
      } catch { /* repli mémoire */ }
      memFallback.set(key, val);
    },
    remove(k) {
      const key = APP_NS + k;
      try { window.localStorage.removeItem(key); } catch { /* ignore */ }
      memFallback.delete(key);
    }
  };

  const $ = (id) => document.getElementById(id);

  // --- Hachage SHA-256 (avec repli JS si HTTP non sécurisé) ---
  async function hashText(text) {
    if (window.crypto?.subtle && typeof TextEncoder !== "undefined") {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(APP_NS + text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h1 = 0xdeadbeef ^ text.length;
    let h2 = 0x41c6ce57 ^ text.length;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    return `fb-${(h1 >>> 0).toString(16)}-${(h2 >>> 0).toString(16)}`;
  }

  // --- Toast léger ---
  function toast(msg, type = "info") {
    const box = $("toast-box");
    if (!box) return;
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  // --- Navigation onglets ---
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      $("panel-" + btn.dataset.tab).classList.add("active");
    });
  });

  // --- Sonnerie Web Audio + Vibration ---
  let ringInterval = null;
  let audioCtx = null;

  function playBeepPattern() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      [0, 0.25].forEach((offset) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(offset === 0 ? 880 : 1046, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.35, now + offset + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.2);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.22);
      });
    } catch { /* audio bloqué */ }
    try { navigator.vibrate?.([250, 120, 250]); } catch { /* ignore */ }
  }

  function triggerAlarm(label) {
    if ($("ring-overlay").classList.contains("show")) return;
    $("ring-label").textContent = label || "Alarme";
    $("ring-overlay").classList.add("show");
    playBeepPattern();
    ringInterval = setInterval(playBeepPattern, 1200);
  }

  function stopRinging() {
    if (ringInterval) { clearInterval(ringInterval); ringInterval = null; }
    $("ring-overlay").classList.remove("show");
  }

  $("btn-stop-ring").addEventListener("click", () => {
    const needLock = store.get("lock_on_stop", false) && Boolean(store.get("pin_hash") || store.get("bio_id"));
    if (needLock) {
      showLockScreen("Empreinte ou PIN requis pour arrêter l'alarme", () => stopRinging());
    } else {
      stopRinging();
      toast("Alarme arrêtée", "ok");
    }
  });

  $("btn-snooze").addEventListener("click", () => {
    const label = $("ring-label").textContent || "Alarme";
    stopRinging();
    setTimeout(() => triggerAlarm(`${label} (rappel)`), 5 * 60 * 1000);
    toast("Rappel programmé dans 5 min", "info");
  });

  // --- Horloge temps réel + vérification des alarmes ---
  let lastTriggeredKey = "";
  let alarms = store.get("alarms", []);

  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");
    $("clock").textContent = `${hh}:${mm}:${ss}`;
    $("date-label").textContent = now.toLocaleDateString("fr-FR", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });

    const hhmm = `${hh}:${mm}`;
    const tickKey = `${now.toDateString()}-${hhmm}`;
    if (ss === "00" && tickKey !== lastTriggeredKey) {
      const hit = alarms.find((a) => a.enabled && a.time === hhmm);
      if (hit) {
        lastTriggeredKey = tickKey;
        triggerAlarm(hit.label || `Alarme ${hit.time}`);
      }
    }
  }
  updateClock();
  setInterval(updateClock, 1000);

  // --- Gestion des alarmes ---
  function renderAlarms() {
    const box = $("alarms-list");
    box.innerHTML = "";
    if (!alarms.length) {
      box.innerHTML = `<div class="muted">Aucune alarme programmée.</div>`;
      return;
    }
    alarms.forEach((a) => {
      const row = document.createElement("div");
      row.className = "alarm-item";
      row.innerHTML = `
        <div>
          <div class="alarm-time">${a.time}</div>
          <div class="muted">${a.label || "Alarme"}</div>
        </div>
        <div class="alarm-actions">
          <button class="btn-mini ${a.enabled ? "on" : ""}">${a.enabled ? "ON" : "OFF"}</button>
          <button class="btn-mini del">✕</button>
        </div>
      `;
      row.querySelector(".btn-mini").addEventListener("click", () => {
        a.enabled = !a.enabled;
        store.set("alarms", alarms);
        renderAlarms();
      });
      row.querySelector(".del").addEventListener("click", () => {
        alarms = alarms.filter((x) => x.id !== a.id);
        store.set("alarms", alarms);
        renderAlarms();
        toast("Alarme supprimée", "info");
      });
      box.appendChild(row);
    });
  }
  renderAlarms();

  $("btn-add-alarm").addEventListener("click", () => {
    const time = $("alarm-time").value.trim();
    const label = $("alarm-label").value.trim() || "Alarme";
    if (!/^\d{2}:\d{2}$/.test(time)) {
      toast("Choisis une heure valide (HH:MM)", "err");
      return;
    }
    alarms.push({ id: `a-${Date.now()}`, time, label, enabled: true });
    alarms.sort((a, b) => a.time.localeCompare(b.time));
    store.set("alarms", alarms);
    $("alarm-label").value = "";
    renderAlarms();
    toast(`Alarme ajoutée pour ${time}`, "ok");
  });

  $("btn-test-alarm").addEventListener("click", () => triggerAlarm("Test de sonnerie"));

  // Comptes à rebours rapides
  document.querySelectorAll("[data-cd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const min = Number(btn.dataset.cd);
      setTimeout(() => triggerAlarm(`Minuteur ${min} min`), min * 60 * 1000);
      toast(`Minuteur lancé : ${min} min`, "ok");
    });
  });

  // --- Verrouillage Empreinte (WebAuthn) + PIN de repli ---
  const bioSupported = Boolean(window.PublicKeyCredential && navigator.credentials?.create);
  let onUnlockCallback = null;

  function randomChallenge(len = 32) {
    const arr = new Uint8Array(len);
    if (window.crypto?.getRandomValues) crypto.getRandomValues(arr);
    else for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
    return arr;
  }

  function b64uEncode(buf) {
    const bytes = new Uint8Array(buf);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function b64uDecode(str) {
    const pad = "=".repeat((4 - (str.length % 4)) % 4);
    const bin = atob((str + pad).replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function updateSecStatus() {
    const hasPin = Boolean(store.get("pin_hash"));
    const hasBio = Boolean(store.get("bio_id"));
    $("bio-status").textContent = bioSupported
      ? (hasBio ? "Empreinte biométrique enregistrée ✅" : "Empreinte disponible — pas encore activée")
      : "Biométrie indisponible ici (utilise HTTPS/localhost) — PIN actif en repli";
    $("pin-status").textContent = hasPin ? "Code PIN configuré ✅" : "Aucun code PIN défini";
    $("chk-lock-stop").checked = Boolean(store.get("lock_on_stop", false));
  }
  updateSecStatus();

  $("chk-lock-stop").addEventListener("change", (e) => {
    store.set("lock_on_stop", e.target.checked);
    toast(e.target.checked ? "Verrouillage requis pour arrêter l'alarme" : "Arrêt libre réactivé", "info");
  });

  $("btn-save-pin").addEventListener("click", async () => {
    const pin = $("pin-input").value.trim();
    if (!/^\d{4,8}$/.test(pin)) {
      toast("Le PIN doit contenir 4 à 8 chiffres", "err");
      return;
    }
    store.set("pin_hash", await hashText(pin));
    $("pin-input").value = "";
    updateSecStatus();
    toast("Code PIN enregistré (SHA-256)", "ok");
  });

  $("btn-setup-bio").addEventListener("click", async () => {
    if (!bioSupported) {
      toast("WebAuthn indisponible dans cet aperçu. Définis un code PIN.", "err");
      return;
    }
    try {
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge: randomChallenge(),
          rp: { name: "KG Alarme GPS (# Kele-GN #)" },
          user: {
            id: randomChallenge(16),
            name: "user@kelegn",
            displayName: "Utilisateur Kele-GN"
          },
          pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required"
          },
          timeout: 60000
        }
      });
      if (cred?.rawId) {
        store.set("bio_id", b64uEncode(cred.rawId));
        updateSecStatus();
        toast("Empreinte enregistrée avec succès ✅", "ok");
      }
    } catch (err) {
      toast(`Empreinte annulée ou refusée : ${err.message || err.name}`, "err");
    }
  });

  async function verifyBiometric() {
    const bioId = store.get("bio_id");
    if (!bioSupported || !bioId) return false;
    try {
      await navigator.credentials.get({
        publicKey: {
          challenge: randomChallenge(),
          allowCredentials: [{ type: "public-key", id: b64uDecode(bioId) }],
          userVerification: "required",
          timeout: 60000
        }
      });
      return true;
    } catch {
      return false;
    }
  }

  function showLockScreen(subtitle = "Déverrouille l'application", cb = null) {
    onUnlockCallback = cb;
    $("lock-sub").textContent = subtitle;
    $("unlock-pin").value = "";
    $("lock-msg").textContent = "";
    $("lock-overlay").classList.add("show");
  }

  function unlockSuccess() {
    $("lock-overlay").classList.remove("show");
    toast("Déverrouillé ✅", "ok");
    if (typeof onUnlockCallback === "function") {
      const fn = onUnlockCallback;
      onUnlockCallback = null;
      fn();
    }
  }

  $("btn-lock-now").addEventListener("click", () => {
    if (!store.get("pin_hash") && !store.get("bio_id")) {
      toast("Configure d'abord un PIN ou une empreinte", "err");
      return;
    }
    showLockScreen("Application verrouillée");
  });

  $("btn-unlock-bio").addEventListener("click", async () => {
    if (!store.get("bio_id")) {
      $("lock-msg").textContent = "Empreinte non enregistrée. Utilise le PIN.";
      return;
    }
    const ok = await verifyBiometric();
    if (ok) unlockSuccess();
    else $("lock-msg").textContent = "Empreinte non reconnue ou annulée.";
  });

  $("btn-unlock-pin").addEventListener("click", async () => {
    const saved = store.get("pin_hash");
    if (!saved) {
      $("lock-msg").textContent = "Aucun PIN configuré.";
      return;
    }
    const entered = $("unlock-pin").value.trim();
    if ((await hashText(entered)) === saved) unlockSuccess();
    else $("lock-msg").textContent = "Code PIN incorrect.";
  });

  $("btn-clear-sec").addEventListener("click", () => {
    store.remove("pin_hash");
    store.remove("bio_id");
    store.set("lock_on_stop", false);
    updateSecStatus();
    toast("Verrouillage réinitialisé", "info");
  });

  // --- GPS & Alarme de zone (Géofence) ---
  let lastPos = null;
  let watchId = null;
  let targetZone = store.get("gps_zone", null);

  function haversineMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function renderZone() {
    if (!targetZone) {
      $("zone-info").textContent = "Aucune zone cible définie.";
      return;
    }
    const modeTxt = targetZone.mode === "exit" ? "à la sortie" : "à l'approche";
    $("zone-info").textContent =
      `Cible : ${targetZone.lat.toFixed(5)}, ${targetZone.lng.toFixed(5)} • Rayon ${targetZone.radius} m (${modeTxt})`;
  }
  renderZone();

  function handlePosition(pos) {
    lastPos = {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      acc: Math.round(pos.coords.accuracy || 0),
      alt: pos.coords.altitude != null ? Math.round(pos.coords.altitude) : null
    };
    $("gps-lat").textContent = lastPos.lat.toFixed(6);
    $("gps-lng").textContent = lastPos.lng.toFixed(6);
    $("gps-acc").textContent = `± ${lastPos.acc} m` + (lastPos.alt != null ? ` • Alt ${lastPos.alt} m` : "");
    $("gps-map-link").href = `https://www.openstreetmap.org/?mlat=${lastPos.lat}&mlon=${lastPos.lng}#map=16/${lastPos.lat}/${lastPos.lng}`;
    $("gps-map-link").style.display = "inline-block";

    if (targetZone) {
      const dist = Math.round(haversineMeters(lastPos.lat, lastPos.lng, targetZone.lat, targetZone.lng));
      $("gps-dist").textContent = `Distance de la cible : ${dist} m`;
      if (targetZone.active && !targetZone.fired) {
        const hit =
          (targetZone.mode === "enter" && dist <= targetZone.radius) ||
          (targetZone.mode === "exit" && dist > targetZone.radius);
        if (hit) {
          targetZone.fired = true;
          store.set("gps_zone", targetZone);
          triggerAlarm(`Alarme GPS (${dist} m)`);
        }
      }
    }
  }

  function handleGpsError(err) {
    $("gps-acc").textContent = `GPS indisponible : ${err.message || err}`;
    toast("GPS refusé ou indisponible", "err");
  }

  $("btn-gps-once").addEventListener("click", () => {
    if (!navigator.geolocation) {
      $("gps-acc").textContent = "Géolocalisation non supportée par ce navigateur.";
      return;
    }
    $("gps-acc").textContent = "Recherche du signal GPS…";
    navigator.geolocation.getCurrentPosition(handlePosition, handleGpsError, {
      enableHighAccuracy: true,
      timeout: 12000
    });
  });

  $("btn-gps-watch").addEventListener("click", () => {
    if (!navigator.geolocation) {
      toast("GPS non supporté", "err");
      return;
    }
    if (watchId != null) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
      $("btn-gps-watch").textContent = "Démarrer suivi GPS";
      toast("Suivi GPS arrêté", "info");
      return;
    }
    watchId = navigator.geolocation.watchPosition(handlePosition, handleGpsError, {
      enableHighAccuracy: true,
      maximumAge: 4000
    });
    $("btn-gps-watch").textContent = "⏹ Arrêter suivi GPS";
    toast("Suivi GPS en direct actif", "ok");
  });

  $("btn-save-zone").addEventListener("click", () => {
    if (!lastPos) {
      toast("Localise-toi d'abord avec le bouton GPS", "err");
      return;
    }
    const radius = Math.max(20, Number($("zone-radius").value) || 200);
    const mode = $("zone-mode").value;
    targetZone = { lat: lastPos.lat, lng: lastPos.lng, radius, mode, active: true, fired: false };
    store.set("gps_zone", targetZone);
    renderZone();
    toast(`Zone GPS enregistrée (${radius} m)`, "ok");
  });

  $("btn-clear-zone").addEventListener("click", () => {
    targetZone = null;
    store.remove("gps_zone");
    $("gps-dist").textContent = "";
    renderZone();
    toast("Zone GPS effacée", "info");
  });
})();