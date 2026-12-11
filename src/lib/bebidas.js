// Bebidas como recetas con ingredientes editables (puro, testeado). Datos en data/catalogo.js (BEBIDAS, BASE_BEBIDAS).
import { BASE_BEBIDAS } from "../data/catalogo.js";

const r1 = (n) => Math.round(n * 10) / 10;

/** Ingredientes de una bebida con la cantidad elegida (`cants[ing]`) o la de la receta base. */
export function lineasBebida(b, cants = {}, base = BASE_BEBIDAS) {
  return b.ingredientes.map((i) => {
    const n = Number(cants[i.ing]);
    return { ing: i.ing, u: base[i.ing]?.u || "g", base: i.cant, cant: cants[i.ing] !== undefined && cants[i.ing] !== "" && n >= 0 ? n : i.cant };
  });
}

/** Macros del vaso completo con esas cantidades. */
export function macrosBebida(b, cants = {}, base = BASE_BEBIDAS) {
  const t = { p: 0, c: 0, g: 0, k: 0 };
  for (const { ing, cant } of lineasBebida(b, cants, base)) {
    const x = base[ing];
    if (!x) continue;
    for (const k of ["p", "c", "g", "k"]) t[k] += (x[k] * cant) / 100;
  }
  return { p: r1(t.p), c: r1(t.c), g: r1(t.g), k: Math.round(t.k) };
}

/** "30 g avena cruda + 125 ml leche descremada" (con `conAgua` también "+ 125 ml agua"). */
export function textoReceta(b, cants = {}, conAgua = true) {
  return lineasBebida(b, cants)
    .filter((l) => l.cant > 0 && (conAgua || l.ing !== "Agua"))
    .map((l) => `${l.cant} ${l.u} ${l.ing[0].toLowerCase() + l.ing.slice(1)}`).join(" + ");
}

/** ¿Cambiaste alguna cantidad respecto de la receta base? */
export const modificada = (b, cants = {}) => lineasBebida(b, cants).some((l) => l.cant !== l.base);

/** Clave de extra libre para esa bebida: si ya agregaste una igual en la comida, "(2)", "(3)"… */
export function claveBebida(extras, comidaId, label) {
  let clave = `${comidaId}::extra::${label}`, n = 1;
  while ((extras || []).some((e) => e.key === clave)) clave = `${comidaId}::extra::${label} (${++n})`;
  return clave;
}
