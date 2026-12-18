// Lista UNIFICADA de alimentos para "¿Algo más?": ⭐ mis productos + catálogo del plan + catálogo base,
// en una sola lista con buscador y filtros (en vez de secciones separadas). Puro y testeado.
import { INGREDIENTES_CAT, CATALOGO_BASE } from "../data/catalogo.js";
import { normalizar } from "./texto.js";

const unidadDe = (porUnidad) => (porUnidad ? { g: porUnidad, cant: 1, unidad: "und", esUnidad: true } : undefined);

/** Todos los alimentos con la misma forma: { nombre, emoji?, p,c,g,k (por 100 g), porcion?, alias?, origen:"mio"|"cat", cat }. */
export function todosLosAlimentos(custom = [], { catalogo = INGREDIENTES_CAT, base = CATALOGO_BASE } = {}) {
  const vistos = new Set();
  const out = [];
  const poner = (x) => {
    const k = normalizar(x.nombre).trim();
    if (vistos.has(k)) return;
    vistos.add(k);
    out.push(x);
  };
  custom.forEach((x) => poner({ ...x, origen: "mio", cat: null }));
  for (const [cat, lista] of Object.entries(catalogo)) {
    for (const i of lista) poner({ nombre: i.label, emoji: i.emoji, p: i.p, c: i.c, g: i.g, k: i.k, porcion: unidadDe(i.porUnidad), ...(i.ml !== undefined ? { ml: i.ml } : {}), origen: "cat", cat });
  }
  for (const i of base) poner({ nombre: i.nombre, p: i.p, c: i.c, g: i.g, k: i.k, alias: i.alias, porcion: unidadDe(i.porUnidad), ...(i.ml !== undefined ? { ml: i.ml } : {}), origen: "cat", cat: null, soloBusqueda: true });
  return out;
}

/**
 * Lista a mostrar. filtro: "todo" | "mios" | clave de categoría. query: texto del buscador.
 * Orden: primero los que EMPIEZAN con lo escrito, luego los que tienen una palabra que empieza; a igualdad, ⭐ míos antes que el catálogo.
 * Sin búsqueda, "todo" muestra míos + catálogo del plan (el catálogo base grande solo aparece al buscar).
 */
export function listaUnificada(custom, filtro, query, fuentes) {
  const q = normalizar(query || "").trim();
  let lista = todosLosAlimentos(custom, fuentes);
  if (filtro === "mios") lista = lista.filter((x) => x.origen === "mio");
  else if (filtro !== "todo") lista = lista.filter((x) => x.cat === filtro);
  else if (!q) lista = lista.filter((x) => !x.soloBusqueda);
  if (!q) return lista;
  const nombres = (x) => [x.nombre, ...(x.alias || [])].map(normalizar);
  // 2 = el nombre empieza con lo escrito · 1 = alguna palabra empieza · 0 = solo lo contiene
  const rango = (x) => (nombres(x).some((n) => n.startsWith(q)) ? 2 : nombres(x).some((n) => n.split(/\s+/).some((w) => w.startsWith(q))) ? 1 : 0);
  return lista
    .filter((x) => nombres(x).some((n) => n.includes(q)))
    .map((x, i) => ({ x, i, r: rango(x) }))
    .sort((a, b) => b.r - a.r || a.i - b.i)
    .map((o) => o.x);
}
