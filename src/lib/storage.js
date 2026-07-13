export const STORAGE_KEYS = {
  PROFILE: 'dragonfire_profile',
  PORTFOLIO: 'dragonfire_portfolio',
  CHAT: 'dragonfire_chat',
  SCENARIOS: 'dragonfire_scenarios',
  SETTINGS: 'dragonfire_settings',
  API_KEY: 'dragonfire_apikey',
  SAVED_PROFILES: 'dragonfire_saved_profiles',
};

export function loadFromStorage(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('Save failed:', e);
  }
}

export function clearStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (e) {
    console.error('Clear failed:', e);
  }
}
