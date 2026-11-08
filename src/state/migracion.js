// Versionado y migración del estado guardado en localStorage (puro, testeable).
// Si cambiás la forma del estado: subí VERSION y agregá un paso en migrar().
export const LS_KEY = "plannut_v1";
export const VERSION = 2;

/** v1 guardaba claves sin prefijo de plan: se asignan al plan que estaba activo. */
export function migrar(saved) {
  if (!saved) return {};
  if (saved.version === VERSION) return saved;
  const pre = (saved.modo || "A") + ":";
  const prefijar = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [pre + k, v]));
  return {
    ...saved,
    version: VERSION,
    checked: prefijar(saved.checked),
    macros: prefijar(saved.macros),
    cantidades: prefijar(saved.cantidades),
    extras: (saved.extras || []).map((e) => ({ ...e, key: pre + e.key })),
  };
}

