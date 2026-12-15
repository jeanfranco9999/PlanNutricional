// Forma, versionado y reglas puras del estado guardado en localStorage.
// Si cambiás la forma del estado: subí VERSION, agregá un paso en migrar() y un test.
//
// Estado (v5):
//   { version, fecha,                       ← "hoy" según el estado guardado
//     modo, act, checked, macros, extras, cantidades, eleccion, hechas,   ← registro de HOY
//     dias: { "2026-12-07": RegistroDia },  ← días anteriores COMPLETOS (se pueden abrir y editar)
//     historial: [{ fecha, modo, act, consumido, meta }],   ← resumen por día (más reciente primero)
//     pesos: { "2026-12-14": 85.4 },       ← peso diario en kg (no depende del registro de comidas)
//     misPlatos: { c3: [{ id, label, emoji, propio:true, plato:[Fila] }] },
//     config }
//   RegistroDia = { modo, act, checked, macros, extras, cantidades, eleccion, hechas }
import { sumar } from "../lib/macros.js";

export const LS_KEY = "plannut_v1"; // el nombre de la clave se mantiene por compatibilidad
export const VERSION = 5;
export const MAX_HISTORIAL = 120;
export const MAX_DIAS_COMPLETOS = 60;

/** Registro de un día vacío. eleccion = opciones elegidas por comida; hechas = comidas cerradas. */
export const DIA_VACIO = Object.freeze({ checked: {}, macros: {}, extras: [], cantidades: {}, eleccion: {}, hechas: {}, omitidas: [] });
const CAMPOS_DIA = ["modo", "act", ...Object.keys(DIA_VACIO)];

/** Toma solo los campos de registro de un día. */
export const registroDe = (o) => Object.fromEntries(CAMPOS_DIA.map((k) => [k, o[k] ?? (k in DIA_VACIO ? DIA_VACIO[k] : undefined)]));

/**
 * Lleva cualquier versión anterior al formato actual.
 *  v1 → v2: claves sin prefijo de plan; se asignan al plan que estaba activo.
 *  v2 → v3: se agregan fecha (hoy, para no perder lo marcado), historial y config.
 *  v3 → v4: días completos, "Mis platos", elección/cierre por comida, y extras por COMIDA
 *           ("A:c3-Pollo::extra::x" → "A:c3::extra::x").
 *  v4 → v5: `pesos` (peso diario).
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
  if (s.version < 4) {
    const mover = (k) => k.replace(/^([AB]:c\d+)-[^:]+(::extra::)/, "$1$2");
    const remap = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [mover(k), v]));
    s = {
      ...s, version: 4,
      checked: remap(s.checked), macros: remap(s.macros),
      extras: (s.extras || []).map((e) => ({ ...e, key: mover(e.key) })),
      eleccion: {}, hechas: {}, dias: {}, misPlatos: {},
    };
  }
  if (s.version < 5) {
    s = { ...s, version: 5, pesos: s.pesos || {} };
  }
  return s;
}

/** Macros consumidos en el plan `modo` (solo claves con su prefijo). */
export function consumidoDelPlan(macros, modo) {
  return sumar(Object.entries(macros || {}).filter(([k]) => k.startsWith(modo + ":")).map(([, m]) => m));
}

/** Resumen de un día para el historial, o null si no se registró nada. */
export function resumenDia(fecha, reg, metaDe) {
  const consumido = consumidoDelPlan(reg.macros, reg.modo);
  if (consumido.p + consumido.c + consumido.g + consumido.k <= 0) return null;
  return { fecha, modo: reg.modo, act: reg.act, consumido, meta: metaDe(reg.modo, reg.act) };
}

/** Reemplaza (o quita) la entrada de `fecha` en el historial, manteniendo el orden por fecha. */
function conResumen(historial, fecha, entrada) {
  const resto = (historial || []).filter((h) => h.fecha !== fecha);
  return (entrada ? [...resto, entrada] : resto).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, MAX_HISTORIAL);
}

/** Deja solo los MAX_DIAS_COMPLETOS días más recientes con registro completo. */
function recortarDias(dias) {
  const fechas = Object.keys(dias).sort().reverse().slice(0, MAX_DIAS_COMPLETOS);
  return Object.fromEntries(fechas.map((f) => [f, dias[f]]));
}

/**
 * Si cambió el día: guarda el día anterior COMPLETO en `dias` y su resumen en el historial
 * (si se registró algo) y deja el registro de hoy vacío con el mismo plan/actividad.
 * `metaDe(modo, act)` devuelve la meta vigente.
 */
export function cerrarDiaSiCambio(estado, hoy, metaDe) {
  if (estado.fecha === hoy) return estado;
  const reg = registroDe(estado);
  const entrada = estado.fecha ? resumenDia(estado.fecha, reg, metaDe) : null;
  const dias = entrada ? recortarDias({ ...(estado.dias || {}), [estado.fecha]: reg }) : (estado.dias || {});
  return { ...estado, ...DIA_VACIO, fecha: hoy, dias, historial: conResumen(estado.historial, estado.fecha, entrada) };
}

/** Registro del día `fecha`: hoy sale del estado; un día pasado, de `dias` (o vacío con el plan actual). */
export function registroDelDia(estado, fecha) {
  if (fecha === estado.fecha) return registroDe(estado);
  return estado.dias?.[fecha] || { ...DIA_VACIO, modo: estado.modo, act: estado.act };
}

/** true si de ese día solo queda el resumen (días anteriores a la v4). */
export function soloResumen(estado, fecha) {
  return fecha !== estado.fecha && !estado.dias?.[fecha] && (estado.historial || []).some((h) => h.fecha === fecha);
}

/**
 * Aplica un cambio al registro del día `fecha`. Hoy se guarda en el nivel superior; un día
 * pasado se guarda en `dias` y se recalcula su resumen en el historial.
 * `cambio(reg)` devuelve los campos a modificar.
 */
export function aplicarEnDia(estado, fecha, cambio, metaDe) {
  const reg = registroDelDia(estado, fecha);
  const nuevo = { ...reg, ...cambio(reg) };
  if (fecha === estado.fecha) return { ...estado, ...nuevo };
  return {
    ...estado,
    dias: recortarDias({ ...(estado.dias || {}), [fecha]: nuevo }),
    historial: conResumen(estado.historial, fecha, resumenDia(fecha, nuevo, metaDe)),
  };
}

/** Resumen del historial: días registrados, días con ≥90% de proteína y promedio de proteína. */
export function resumenHistorial(historial) {
  const n = historial.length;
  if (!n) return { dias: 0, diasMetaP: 0, promP: 0 };
  const diasMetaP = historial.filter((h) => h.consumido.p >= h.meta.p * 0.9).length;
  const promP = Math.round(historial.reduce((s, h) => s + h.consumido.p, 0) / n);
  return { dias: n, diasMetaP, promP };
}
