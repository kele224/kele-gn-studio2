/**
 * Plugin prayer-qibla — Azimut Qibla & heures indicatives de prière
 * Signature : # Kele-GN #
 */
const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;
const toRad = (d) => (d * Math.PI) / 180;
const toDeg = (r) => (r * 180) / Math.PI;

export function computeQiblaBearing(lat, lng) {
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const dLng = toRad(KAABA_LNG - lng);
  const y = Math.sin(dLng);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function init() {
  const getPosition = () =>
    new Promise((resolve, reject) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        reject(new Error("Géolocalisation non disponible"));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => reject(err),
        { enableHighAccuracy: false, timeout: 8000 }
      );
    });

  const estimateTimes = (date = new Date(), tzOffsetHours = -date.getTimezoneOffset() / 60) => {
    const fmt = (h) => {
      const hh = Math.floor((h + 24) % 24);
      const mm = Math.round(((h + 24) % 1) * 60) % 60;
      return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
    };
    const noon = 12 + (tzOffsetHours === 0 ? 0.5 : 0);
    return {
      note: "Valeurs indicatives hors-ligne",
      Fajr: fmt(noon - 6.7),
      Dhuhr: fmt(noon),
      Asr: fmt(noon + 3.4),
      Maghrib: fmt(noon + 6.1),
      Isha: fmt(noon + 7.4)
    };
  };

  return { computeQiblaBearing, getPosition, estimateTimes };
}
