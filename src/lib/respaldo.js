// Copia de seguridad: exporta/importa TODO lo guardado de la app (claves "plannut*" de localStorage).
// Sirve para pasar los datos de un dispositivo o dirección a otro. Puro: recibe/devuelve objetos y texto.
export const PREFIJO = "plannut";

/** { clave: textoJSON } con todo lo que la app guarda. `almacen` es algo con length/key()/getItem() (localStorage). */
export function armarRespaldo(almacen) {
  const out = {};
  for (let i = 0; i < almacen.length; i++) {
    const k = almacen.key(i);
    if (k && k.startsWith(PREFIJO)) out[k] = almacen.getItem(k);
  }
  return JSON.stringify(out);
}

/**
 * Lee el texto pegado (lo que da `armarRespaldo` o `JSON.stringify(localStorage)` en la consola del navegador).
 * → { ok:true, datos:{clave:textoJSON}, resumen } | { ok:false, error }
 */
export function leerRespaldo(texto) {
  let obj;
  try { obj = JSON.parse(String(texto || "").trim()); } catch { return { ok: false, error: "El texto no es un respaldo válido (no se pudo leer)." }; }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return { ok: false, error: "El texto no es un respaldo válido." };
  const datos = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!k.startsWith(PREFIJO) || v == null) continue;
    datos[k] = typeof v === "string" ? v : JSON.stringify(v);
  }
  if (!datos.plannut_v1) return { ok: false, error: "No encontré tus datos del día en ese texto (falta plannut_v1)." };
  let estado;
  try { estado = JSON.parse(datos.plannut_v1); } catch { return { ok: false, error: "Los datos del día están dañados." }; }
  if (!estado || typeof estado !== "object" || Array.isArray(estado)) return { ok: false, error: "Los datos del día están dañados." };
  const dias = Object.keys(estado.dias || {}).length;
  const pesos = Object.keys(estado.pesos || {}).length;
  let productos = 0;
  try { productos = (JSON.parse(datos.plannut_ingredientes_custom || "[]") || []).length; } catch { /* ignorar */ }
  return { ok: true, datos, resumen: { dias, pesos, productos, fecha: estado.fecha || null } };
}
