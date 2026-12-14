// Only the Android entry point installs this adapter. Keep game state and free
// text on device. Consent is checked again by the native bridge at dispatch.
const events = new Set(['hero_chosen','floor_entered','floor_cleared','skill_learned',
  'giant_encounter','giant_defeated','hero_defeated']);
const classes = new Set(['satria','pemburu','dukun','pesilat']);

export function installTelemetry(app, bridge = globalThis.DiobloAnalytics) {
  if (!bridge || typeof bridge.showSettings !== 'function' ||
      typeof bridge.isEnabled !== 'function' || typeof bridge.logEvent !== 'function') return;
  app.analytics = {
    openSettings(language) {
      try { bridge.showSettings(language === 'en' ? 'en' : 'id'); } catch { /* Host detached. */ }
    },
    event(name, hero, floor = hero?.floor, node = -1) {
      if (!events.has(name) || !classes.has(hero?.cls) ||
          !Number.isInteger(floor) || floor < 1 || floor > 9999 ||
          !Number.isInteger(hero.level) || hero.level < 1 || hero.level > 60) return;
      if (name === 'skill_learned') {
        if (!Number.isInteger(node) || node < 0 || node > 8) return;
      } else node = -1;
      try {
        if (bridge.isEnabled() === true) bridge.logEvent(name, hero.cls, floor, hero.level, node);
      } catch { /* Analytics must never interrupt play. */ }
    }
  };
}
