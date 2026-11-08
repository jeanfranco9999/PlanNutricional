// Envoltura segura de localStorage: nunca lanza (modo privado, cuota llena, etc.).
export function lsGet(key, def) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : def;
  } catch {
    return def;
  }
}

export function lsSet(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    /* sin persistencia: la app sigue funcionando en memoria */
  }
}
