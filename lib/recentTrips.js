const KEY = 'recentTrips';

// Trips opened on this device, newest first: [{ id, name }]
export function readRecentTrips() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((t) => t && t.id && t.name) : [];
  } catch {
    return [];
  }
}

export function rememberTrip(id, name) {
  try {
    const list = readRecentTrips().filter((t) => t.id !== id);
    list.unshift({ id, name });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // storage blocked: the app still works, it just won't remember
  }
}

export function forgetTrip(id) {
  try {
    const list = readRecentTrips().filter((t) => t.id !== id);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}