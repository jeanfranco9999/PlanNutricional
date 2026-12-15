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
  let productos = [];
  try { productos = JSON.parse(datos.plannut_ingredientes_custom || "[]") || []; } catch { return { ok: false, error: "Los productos guardados están dañados." }; }
  if (!Array.isArray(productos)) return { ok: false, error: "Los productos guardados están dañados." };
  // Solo productos (sin datos del día): se FUSIONAN con los que ya hay, sin pisar nada más.
  if (!datos.plannut_v1) {
    if (!productos.length) return { ok: false, error: "No encontré datos para restaurar en ese texto." };
    return { ok: true, soloProductos: true, datos, productos, resumen: { dias: 0, pesos: 0, productos: productos.length, fecha: null } };
  }
  let estado;
  try { estado = JSON.parse(datos.plannut_v1); } catch { return { ok: false, error: "Los datos del día están dañados." }; }
  if (!estado || typeof estado !== "object" || Array.isArray(estado)) return { ok: false, error: "Los datos del día están dañados." };
  const dias = Object.keys(estado.dias || {}).length;
  const pesos = Object.keys(estado.pesos || {}).length;
  return { ok: true, soloProductos: false, datos, productos, resumen: { dias, pesos, productos: productos.length, fecha: estado.fecha || null } };
}

/** Suma productos guardados: los nuevos van arriba y reemplazan a los del mismo nombre (sin distinguir mayúsculas). */
export function fusionarProductos(actuales = [], nuevos = []) {
  const nombres = new Set(nuevos.map((x) => String(x.nombre).toLowerCase()));
  return [...nuevos, ...actuales.filter((x) => !nombres.has(String(x.nombre).toLowerCase()))];
}

/**
 * Carga inicial de productos propios, una sola vez por dispositivo (`marca` = ya se hizo).
 * → { productos, sembrado } ; si ya se sembró antes, no toca nada (así lo que borres no vuelve).
 */
export function sembrarProductos(actuales, semilla, marca) {
  if (marca) return { productos: actuales, sembrado: false };
  // Lo que ya hay manda: la semilla solo agrega los nombres que faltan, al final.
  const nombres = new Set(actuales.map((x) => String(x.nombre).toLowerCase()));
  return { productos: [...actuales, ...semilla.filter((x) => !nombres.has(x.nombre.toLowerCase()))], sembrado: true };
}
