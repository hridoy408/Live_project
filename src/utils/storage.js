export function loadFromStorage(key, fallback = null) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[FoundIt] Failed to read localStorage key "${key}":`, err);
    return fallback;
  }
}

export function saveToStorage(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`[FoundIt] Failed to write localStorage key "${key}":`, err);
    return false;
  }
}

export function removeFromStorage(key) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.removeItem(key);
    return true;
  } catch (err) {
    console.warn(`[FoundIt] Failed to remove localStorage key "${key}":`, err);
    return false;
  }
}
