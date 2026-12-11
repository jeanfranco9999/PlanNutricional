// Utilidades sobre las comidas de un plan: ids, horario, estado y "Mis platos". Puro y testeado.
import { sumar, perteneceA, parseCantidad, unidadFila } from "./macros.js";
import { opcionParaDia } from "./descanso.js";

/** Id de una comida con el plan como prefijo: "A:c3" (o "A:d1" para desayunos combinables). */
export function idComida(modo, c) {
  return `${modo}:${c.esDesayuno ? "d" : "c"}${c.num}`;
}

/** Clave de una comida sin el plan: "c3" / "d1" (para "Mis platos", que valen para cualquier día). */
export const claveComida = (c) => `${c.esDesayuno ? "d" : "c"}${c.num}`;

/**
 * Minutos desde la medianoche de la hora de inicio de una comida.
 * "10:00 am · Desayuno" → 600 · "10:00–11:00 pm · Cena" → 1320 · "11:00 am – 12:00 pm" → 660
 */
export function minutosInicio(hora) {
  const m = String(hora).match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const resto = String(hora).slice(m.index + m[0].length);
  const ampm = (resto.match(/\b(am|pm)\b/i) || [])[1]?.toLowerCase();
  let h = Number(m[1]) % 12;
  if (ampm === "pm") h += 12;
  return h * 60 + Number(m[2]);
}

/** La comida "de ahora": la última cuya hora de inicio (menos 60 min de margen) ya pasó. */
export function indiceComidaActual(comidas, minutosAhora, margen = 60) {
  let idx = 0;
  comidas.forEach((c, i) => {
    const ini = minutosInicio(c.hora);
    if (ini !== null && minutosAhora >= ini - margen) idx = i;
  });
  return idx;
}

export const minutosDe = (d = new Date()) => d.getHours() * 60 + d.getMinutes();

/** "10:00 am · Desayuno completo" → "Desayuno completo" */
export function nombreCorto(c) {
  return String(c.hora).split("·")[1]?.trim() || c.nombre.charAt(0) + c.nombre.slice(1).toLowerCase();
}

/** "10:00 am · Desayuno completo" → "10:00 am" */
export function horaCorta(c) {
  return String(c.hora).split("·")[0].trim();
}

/** Macros marcados como comidos en la comida `id` (filas del plan + extras). */
export function consumidoComida(dia, id) {
  const claves = Object.keys(dia.checked || {}).filter((k) => dia.checked[k] && perteneceA(k, id));
  return sumar(claves.map((k) => dia.macros?.[k] || {}));
}

/** Opciones de una comida: las del plan (ajustadas al tipo de día `act`) + "Mis platos" guardados para esa comida. */
export function opcionesDe(c, misPlatos, act = "gym") {
  return [...c.opciones.map((o) => opcionParaDia(o, act)), ...((misPlatos || {})[claveComida(c)] || [])];
}

/** Labels elegidos en una comida (por defecto la primera opción). */
export function eleccionDe(dia, c, id) {
  const opts = opcionesDe(c, dia.misPlatos, dia.act).map((o) => o.label);
  const elegidas = (dia.eleccion?.[id] || []).filter((l) => opts.includes(l));
  return elegidas.length ? elegidas : [opts[0]];
}

/** Nombre legible de una clave de fila o extra: "A:c3-Pollo-plato::Arroz blanco cocido" → "Arroz blanco cocido". */
// Quita el sello de tiempo que llevaban las claves antiguas ("Cereal1797013488719").
export const nombreDeClave = (k) => k.split("::").pop().replace(/\d{10,}$/, "");

/**
 * Todo lo marcado en la comida `id` en UNA lista: filas del plan (con su cantidad) y extras.
 * `filas` = filas visibles de la pantalla ({ key, keyCant, r }) para mostrar la cantidad.
 * → [{ key, nombre, cantidad, extra, p, c, g, k }] (plan primero, extras al final).
 */
export function itemsMarcados(dia, id, filas = []) {
  const porKey = Object.fromEntries(filas.map((f) => [f.key, f]));
  const extras = Object.fromEntries((dia.extras || []).map((e) => [e.key, e]));
  return Object.keys(dia.checked || {})
    .filter((k) => dia.checked[k] && perteneceA(k, id))
    .map((key) => {
      const m = dia.macros?.[key] || {}, ex = extras[key], f = porKey[key];
      const editada = f ? Number(dia.cantidades?.[f.keyCant]) : 0;
      const cantidad = ex || !f ? "" : editada > 0 ? `${editada} ${unidadFila(f.r)}` : f.r.cant;
      return { key, nombre: ex ? ex.nombre : nombreDeClave(key), cantidad, extra: !!ex, p: m.p || 0, c: m.c || 0, g: m.g || 0, k: m.k || 0 };
    })
    .sort((a, b) => Number(a.extra) - Number(b.extra));
}

/**
 * Alimentos marcados en las comidas `ids` que más aportan a un macro. El mismo alimento en varias
 * comidas se suma. → [{ nombre, val }] de mayor a menor.
 */
export function topAportes(dia, ids, macro, n = 2) {
  const por = {};
  for (const k of Object.keys(dia.checked || {})) {
    if (!dia.checked[k] || !ids.some((id) => perteneceA(k, id))) continue;
    const val = dia.macros?.[k]?.[macro] || 0;
    if (val > 0) por[nombreDeClave(k)] = (por[nombreDeClave(k)] || 0) + val;
  }
  return Object.entries(por).map(([nombre, val]) => ({ nombre, val: Math.round(val) })).sort((a, b) => b.val - a.val).slice(0, n);
}

/** Comidas (sin las omitidas) que más aportan a un macro del día. → [{ nombre, val }] de mayor a menor. */
export function topComidas(dia, comidas, modo, macro, n = 2) {
  return comidas
    .filter((c) => !(dia.omitidas || []).includes(idComida(modo, c)))
    .map((c) => ({ nombre: nombreCorto(c), val: Math.round(consumidoComida(dia, idComida(modo, c))[macro] || 0) }))
    .filter((x) => x.val > 0).sort((a, b) => b.val - a.val).slice(0, n);
}

/**
 * Estado de una comida en un día:
 *  "hecha"    → la cerraste con "Listo" y comiste algo
 *  "saltada"  → la cerraste sin marcar nada
 *  "en-curso" → hay algo marcado pero no la cerraste
 *  "pendiente"
 */
export function estadoComida(dia, id) {
  const comido = consumidoComida(dia, id);
  const algo = comido.k > 0 || comido.p > 0;
  if (dia.hechas?.[id]) return algo ? "hecha" : "saltada";
  return algo ? "en-curso" : "pendiente";
}

/** Índice de la próxima comida sin cerrar a partir de `desde` (o null si están todas cerradas). */
export function siguientePendiente(comidas, dia, modo, desde = 0) {
  for (let i = desde; i < comidas.length; i++) if (!dia.hechas?.[idComida(modo, comidas[i])]) return i;
  for (let i = 0; i < desde; i++) if (!dia.hechas?.[idComida(modo, comidas[i])]) return i;
  return null;
}

/** "Palta (100g)" → { nombre: "Palta", cant: "100 g" } */
function partirNombreExtra(nombre) {
  const m = String(nombre).match(/^(.*?)\s*\((\d+(?:[.,]\d+)?)\s*(g|und|ml)\)\s*$/i);
  return m ? { nombre: m[1], cant: `${m[2]} ${m[3].toLowerCase()}` } : { nombre: String(nombre), cant: "1 porción" };
}

/**
 * Arma un plato propio ("Mis platos") con lo que marcaste en una comida:
 * filas del plan marcadas (con la cantidad que pusiste) + extras.
 * filas = [{ r, key, keyCant }] de las opciones elegidas. Devuelve las filas del plato nuevo.
 */
export function filasDePlatoPropio(filas, dia, extras) {
  const out = [];
  for (const { r, key, keyCant } of filas) {
    if (!dia.checked?.[key]) continue;
    const m = dia.macros?.[key] || r;
    const editado = dia.cantidades?.[keyCant];
    const cant = editado !== undefined && editado !== "" && parseCantidad(r.cant).valor !== null
      ? `${editado} ${unidadFila(r)}` : r.cant;
    out.push({ ing: r.ing, cant, p: m.p, c: m.c, g: m.g, k: m.k });
  }
  for (const e of extras) {
    const { nombre, cant } = partirNombreExtra(e.nombre);
    out.push({ ing: nombre, cant, p: e.vals.p, c: e.vals.c, g: e.vals.g, k: e.vals.k });
  }
  return out;
}
