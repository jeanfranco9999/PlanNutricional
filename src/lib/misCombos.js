// Cantidades de los extras ya agregados (puro y testeado): pasa un extra de "Llevás" a un item con gramos/unidades y vuelve a armar
// su nombre y macros al cambiar cantidad o unidad (g / ml / und). Lo usa ✎ Editar de "Llevás".
// Item = { nombre, gramos, por100:{p,c,g,k}, origen:"mio"|"cat", porUnidad?, ml? }
import { normalizar } from "./texto.js";
import { esLiquido } from "./liquidos.js";

const r1 = (x) => Math.round(x * 10) / 10;

/** Macros de `gramos` de un alimento con `por100`. */
export function macrosItem(it) {
  const f = (Number(it.gramos) || 0) / 100;
  return { p: r1(it.por100.p * f), c: r1(it.por100.c * f), g: r1(it.por100.g * f), k: Math.round(it.por100.k * f) };
}

/** Cantidad en la unidad natural del item: unidades si es "por unidad" (huevo), gramos si no. */
export function cantidadDe(it) {
  return it.porUnidad ? r1(it.gramos / it.porUnidad) : Math.round(it.gramos);
}
export const conCantidad = (it, n) => ({ ...it, gramos: it.porUnidad ? (Number(n) || 0) * it.porUnidad : Number(n) || 0 });

/** Gramos que dice el nombre de un extra: "Quark (150 g)", "Papa (100g)", "Huevo entero (2 und)", "Rapiditas (1 porción · 56 g)". */
function gramosDelNombre(nombre, porUnidad) {
  const m = String(nombre).match(/\(([^)]*)\)\s*$/);
  if (!m) return null;
  const g = [...m[1].matchAll(/(\d+(?:[.,]\d+)?)\s*(?:g|ml)\b/g)].pop();
  if (g) return Number(g[1].replace(",", "."));
  const u = m[1].match(/(\d+(?:[.,]\d+)?)\s*und/);
  if (u && porUnidad) return Number(u[1].replace(",", ".")) * porUnidad;
  return null;
}

/**
 * Convierte los extras de UNA comida en items de combo. `alimentos` = lista de buscador.todosLosAlimentos().
 * Si el alimento no está (producto ya borrado), deduce los macros por 100 g de lo que se registró.
 */
export function itemsDeExtras(extras, comidaId, alimentos) {
  const out = [];
  for (const e of extras.filter((x) => x.key.startsWith(comidaId + "::extra::"))) {
    const base = e.nombre.replace(/\s*\([^)]*\)\s*$/, "").trim();
    const hallado = alimentos.find((a) => normalizar(a.nombre).trim() === normalizar(base).trim());
    const porUnidad = hallado?.porcion?.esUnidad ? hallado.porcion.g : undefined;
    let gramos = gramosDelNombre(e.nombre, porUnidad);
    let por100 = hallado ? { p: hallado.p, c: hallado.c, g: hallado.g, k: hallado.k } : null;
    if (!gramos && por100 && por100.k > 0) gramos = (e.vals.k / por100.k) * 100; // nombre sumado "(a + b)": se deduce de las kcal
    if (!gramos) continue;
    if (!por100) {
      const f = 100 / gramos;
      por100 = { p: r1(e.vals.p * f), c: r1(e.vals.c * f), g: r1(e.vals.g * f), k: Math.round(e.vals.k * f) };
    }
    out.push({ nombre: base, gramos: Math.round(gramos * 10) / 10, por100, origen: hallado?.origen === "mio" ? "mio" : "cat", ...(porUnidad ? { porUnidad } : {}), ...((hallado ? esLiquido(hallado) : /\d\s*ml\)\s*$/.test(e.nombre)) ? { ml: true } : {}) });
  }
  return out;
}

/** Datos para `dia.addExtra`: misma clave que la lista (así repetir suma) y nombre "X (100g)" / "X (2 und)". */
export function extraDeItem(it, comidaId) {
  const key = comidaId + "::extra::" + (it.origen === "mio" ? "mio::" : "") + it.nombre;
  const nombre = it.porUnidad ? `${it.nombre} (${cantidadDe(it)} und)` : `${it.nombre} (${Math.round(it.gramos)}${it.ml ? "ml" : "g"})`;
  return { key, nombre, vals: macrosItem(it) };
}


/** Unidad con la que se edita un item: "und" si cuenta en unidades, "ml" si es líquido, "g" si no. */
export const unidadInicial = (it) => (it.porUnidad ? "und" : it.ml ? "ml" : "g");

/** Item con la cantidad y unidad elegidas al editar ("und" | "g" | "ml"). Pasar de unidades a g/ml deja de contar por unidad. */
export function conUnidad(it, cuanto, unidad) {
  const n = Number(cuanto) || 0;
  if (unidad === "und" && it.porUnidad) return { ...it, gramos: n * it.porUnidad };
  const { porUnidad, ...resto } = it;
  return { ...resto, gramos: n, ml: unidad === "ml" };
}
