// ⭐ Mis combos: varios alimentos que agregás juntos (ej. Quark + Pasas + Durazno). Se arman desde los extras de una comida,
// se guardan para otros días, se editan en cantidad y, si te falta un producto, se reemplaza por una alternativa parecida.
// Puro y testeado. Combo = { id, nombre, items: [{ nombre, gramos, por100:{p,c,g,k}, origen:"mio"|"cat", porUnidad? }] }
import { normalizar } from "./texto.js";
import { esLiquido } from "./liquidos.js";

const r1 = (x) => Math.round(x * 10) / 10;
const kcalDe = (m) => m.p * 4 + m.c * 4 + m.g * 9;

/** Macros de `gramos` de un alimento con `por100`. */
export function macrosItem(it) {
  const f = (Number(it.gramos) || 0) / 100;
  return { p: r1(it.por100.p * f), c: r1(it.por100.c * f), g: r1(it.por100.g * f), k: Math.round(it.por100.k * f) };
}

export function macrosCombo(items) {
  return items.reduce((a, it) => {
    const m = macrosItem(it);
    return { p: r1(a.p + m.p), c: r1(a.c + m.c), g: r1(a.g + m.g), k: a.k + m.k };
  }, { p: 0, c: 0, g: 0, k: 0 });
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

/** Nombre sugerido: "Quark vainilla + Pasas + Durazno" (recortado). */
export function nombreSugerido(items) {
  const t = items.map((i) => i.nombre.replace(/\s*\(.*$/, "")).join(" + ");
  return t.length > 40 ? t.slice(0, 37).trimEnd() + "…" : t;
}

/** Datos para `dia.addExtra`: misma clave que la lista (así repetir suma) y nombre "X (100g)" / "X (2 und)". */
export function extraDeItem(it, comidaId) {
  const key = comidaId + "::extra::" + (it.origen === "mio" ? "mio::" : "") + it.nombre;
  const nombre = it.porUnidad ? `${it.nombre} (${cantidadDe(it)} und)` : `${it.nombre} (${Math.round(it.gramos)}${it.ml ? "ml" : "g"})`;
  return { key, nombre, vals: macrosItem(it) };
}

const perfil = (m) => { const t = kcalDe(m) || 1; return [(m.p * 4) / t, (m.c * 4) / t, (m.g * 9) / t]; };

/**
 * Alternativas de reemplazo para un item: alimentos con perfil de macros y densidad calórica parecidos
 * (fruta ↔ fruta, lácteo proteico ↔ lácteo proteico), con la cantidad que iguala su macro principal.
 * → [{ item (listo para el combo), nota }]
 */
export function alternativas(item, alimentos, { excluir = [], n = 4 } = {}) {
  const mo = macrosItem(item);
  const po = perfil(item.por100);
  const dom = po.indexOf(Math.max(...po)); // 0 = proteína, 1 = carbo, 2 = grasa
  const clave = ["p", "c", "g"][dom];
  const dens0 = kcalDe(item.por100) || 1;
  const fuera = new Set([item.nombre, ...excluir].map((x) => normalizar(x).trim()));
  const cands = [];
  for (const a of alimentos) {
    if (fuera.has(normalizar(a.nombre).trim())) continue;
    const dens = kcalDe(a);
    if (!(dens > 0) || !(a[clave] > 0)) continue;
    const d = perfil(a).reduce((s, v, i) => s + Math.abs(v - po[i]), 0);
    const r = Math.abs(Math.log(dens / dens0));
    if (d > 0.6 || r > 0.9) continue;
    const porUnidad = a.porcion?.esUnidad ? a.porcion.g : undefined;
    let gramos = (mo[clave] / a[clave]) * 100;
    if (porUnidad) gramos = Math.min(6, Math.max(1, Math.round(gramos / porUnidad))) * porUnidad;
    else gramos = gramos < 50 ? Math.max(5, Math.round(gramos / 5) * 5) : Math.round(gramos / 10) * 10;
    gramos = Math.min(gramos, 500);
    cands.push({
      score: d + 0.5 * r - (a.origen === "mio" ? 0.05 : 0),
      item: { nombre: a.nombre, gramos, por100: { p: a.p, c: a.c, g: a.g, k: a.k }, origen: a.origen === "mio" ? "mio" : "cat", ...(porUnidad ? { porUnidad } : {}), ...(esLiquido(a) ? { ml: true } : {}) },
    });
  }
  return cands.sort((x, y) => x.score - y.score).slice(0, n).map((c) => c.item);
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
