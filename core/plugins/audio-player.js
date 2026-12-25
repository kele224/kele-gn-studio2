/**
 * Plugin audio-player — Lecteur audio persistant + MediaSession résilient
 * Signature : # Kele-GN #
 */
export function init(config) {
  const audio = typeof Audio !== "undefined" ? new Audio() : null;
  if (audio) audio.preload = "metadata";

  const setMeta = ({ title = "", artist = "", album = config.name || "" } = {}) => {
    try {
      if (typeof navigator !== "undefined" && "mediaSession" in navigator && typeof MediaMetadata !== "undefined") {
        navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album });
      }
    } catch { /* API absente ou bloquée */ }
  };

  return {
    available: Boolean(audio),
    play(src, meta) {
      if (!audio) return Promise.resolve(false);
      if (src && audio.src !== src) audio.src = src;
      if (meta) setMeta(meta);
      return audio.play().then(() => true).catch(() => false);
    },
    pause() {
      if (audio) audio.pause();
    },
    seek(seconds) {
      if (audio && Number.isFinite(seconds)) audio.currentTime = seconds;
    },
    setVolume(v) {
      if (audio) audio.volume = Math.min(1, Math.max(0, Number(v)));
    },
    getState: () => ({
      paused: audio ? audio.paused : true,
      currentTime: audio ? audio.currentTime : 0,
      duration: audio ? audio.duration || 0 : 0,
      src: audio ? audio.src : ""
    })
  };
}
