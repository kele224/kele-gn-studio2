/**
 * Plugin alarms — Alarmes, compte à rebours & bip Web Audio de repli
 * Signature : # Kele-GN #
 */
export function init(config, loadedPlugins = {}) {
  const storage = loadedPlugins.storage;
  const toast = loadedPlugins.toast;
  const timers = new Map();

  const beep = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = 880;
      osc.connect(ctx.destination);
      osc.start();
      setTimeout(() => { osc.stop(); ctx.close().catch(() => {}); }, 350);
    } catch { /* audio bloqué */ }
  };

  const list = () => (storage ? storage.get("alarms", []) : []);

  const startCountdown = (label, seconds, onDone) => {
    const id = `cd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const ms = Math.max(1, Number(seconds)) * 1000;
    const handle = setTimeout(() => {
      timers.delete(id);
      beep();
      if (toast) toast.show(`Alarme : ${label}`, { type: "info", duration: 4000 });
      if (typeof onDone === "function") onDone(label);
    }, ms);
    timers.set(id, handle);
    return id;
  };

  const cancel = (id) => {
    const handle = timers.get(id);
    if (handle) {
      clearTimeout(handle);
      timers.delete(id);
      return true;
    }
    return false;
  };

  const add = (label, timeHHMM) => {
    const items = list();
    const item = { id: `alm-${Date.now()}`, label, time: timeHHMM, enabled: true };
    items.push(item);
    if (storage) storage.set("alarms", items);
    return item;
  };

  return { list, add, startCountdown, cancel, beep };
}
