// Forma, versionado y reglas puras del estado guardado en localStorage.
// Si cambiás la forma del estado: subí VERSION, agregá un paso en migrar() y un test.
import { sumar } from "../lib/macros.js";

export const LS_KEY = "plannut_v1"; // el nombre de la clave se mantiene por compatibilidad
export const VERSION = 3;
export const MAX_HISTORIAL = 120;

/** Estado de tracking de un día vacío. */
export const DIA_VACIO = Object.freeze({ checked: {}, macros: {}, extras: [], cantidades: {} });

/**
 * Lleva cualquier versión anterior al formato actual.
 *  v1 → v2: claves sin prefijo de plan; se asignan al plan que estaba activo.
 *  v2 → v3: se agregan fecha (hoy, para no perder lo marcado), historial y config.
 */
export function migrar(saved, hoy) {
  if (!saved) return null;
  let s = saved;
  if (!s.version || s.version < 2) {
    const pre = (s.modo || "A") + ":";
    const prefijar = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [pre + k, v]));
    s = {
      ...s, version: 2,
      checked: prefijar(s.checked), macros: prefijar(s.macros), cantidades: prefijar(s.cantidades),
      extras: (s.extras || []).map((e) => ({ ...e, key: pre + e.key })),
    };
  }
  if (s.version < 3) {
    s = { ...s, version: 3, fecha: hoy, historial: [], config: { perfil: {}, metas: {} } };
  }
  return s;
}

/** Macros consumidos en el plan `modo` (solo claves con su prefijo). */
export function consumidoDelPlan(macros, modo) {
  return sumar(Object.entries(macros || {}).filter(([k]) => k.startsWith(modo + ":")).map(([, m]) => m));
}

/**
 * Si cambió el día: guarda un resumen del día anterior en el historial (si se
 * marcó algo) y vacía el tracking. Si es el mismo día, devuelve el estado tal cual.
 * `metaDe(modo, act)` devuelve la meta vigente para registrarla en el historial.
 */
export function cerrarDiaSiCambio(estado, hoy, metaDe) {
  if (estado.fecha === hoy) return estado;
  const consumido = consumidoDelPlan(estado.macros, estado.modo);
  const huboRegistro = consumido.p + consumido.c + consumido.g + consumido.k > 0;
  const entrada = huboRegistro && estado.fecha
    ? [{ fecha: estado.fecha, modo: estado.modo, act: estado.act, consumido, meta: metaDe(estado.modo, estado.act) }]
    : [];
  const historial = [...entrada, ...(estado.historial || []).filter((h) => h.fecha !== estado.fecha)].slice(0, MAX_HISTORIAL);
  return { ...estado, ...DIA_VACIO, fecha: hoy, historial };
}

/** Resumen del historial: días registrados, días con ≥90% de proteína y promedio de proteína. */
export function resumenHistorial(historial) {
  const n = historial.length;
  if (!n) return { dias: 0, diasMetaP: 0, promP: 0 };
  const diasMetaP = historial.filter((h) => h.consumido.p >= h.meta.p * 0.9).length;
  const promP = Math.round(historial.reduce((s, h) => s + h.consumido.p, 0) / n);
  return { dias: n, diasMetaP, promP };
}
