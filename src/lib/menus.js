// Menús listos por comida (puro, testeado): platos + jugo (o solo comida con agua) con cantidades exactas
// que cierran los macros que pide esa comida. Datos en data/menus.js.
import { DESPENSA, PLANTILLAS, BEBIDA_LIBRE } from "../data/menus.js";
import { opcionesDe } from "./comidas.js";
import { sumar } from "./macros.js";

const mediana = (xs) => {
  const o = [...xs].sort((a, b) => a - b), m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
};

/** Macros que pide una comida del plan: mediana de sus opciones (ya ajustadas a gym/descanso); proteína = metaP si existe. */
export function metaDeComida(c, act = "gym") {
  const tot = opcionesDe(c, {}, act).filter((o) => !o.propio).map((o) => sumar([...o.plato, ...(o.batido || [])]));
  if (!tot.length) return { p: 0, c: 0, g: 0, k: 0 };
  const p = Math.round(c.metaP ?? mediana(tot.map((t) => t.p)));
  const cc = Math.round(mediana(tot.map((t) => t.c)));
  const g = Math.round(mediana(tot.map((t) => t.g)));
  return { p, c: cc, g, k: Math.round(p * 4 + cc * 4 + g * 9) };
}

/** "desayuno" | "snack" | "almuerzo" | "cena" según el nombre de la comida del plan. */
export function tipoDeComida(c) {
  const t = `${c.hora || ""} ${c.nombre || ""}`.toLowerCase();
  if (/desayuno/.test(t)) return "desayuno";
  if (/snack|merienda/.test(t)) return "snack";
  if (/almuerzo/.test(t)) return "almuerzo";
  if (/cena|post-entreno/.test(t)) return "cena";
  return c.esDesayuno ? "desayuno" : "almuerzo";
}

const r1 = (x) => Math.round(x * 10) / 10;

/** Macros de `cant` (unidades si es `und`, si no gramos) de un alimento de la despensa. */
export function macrosDe(clave, cant) {
  const a = DESPENSA[clave];
  const f = (a.und ? cant * a.gUnidad : cant) / 100;
  return { p: r1(a.p * f), c: r1(a.c * f), g: r1(a.g * f), k: Math.round(a.k * f) };
}

/** Cómo se lee una cantidad: "4 huevos", "150 g de arroz cocido". */
export function textoCantidad(clave, cant) {
  const a = DESPENSA[clave];
  if (a.und) {
    const n = Number.isInteger(cant) ? cant : String(cant).replace(".", ",");
    const peso = clave === "atun" || clave === "rapiditas" || clave === "pan" ? ` (${Math.round(cant * a.gUnidad)} g)` : "";
    return `${n} ${cant === 1 ? a.uno : a.varios}${peso}`;
  }
  return `${cant} ${a.ml ? "ml" : "g"} de ${a.etiqueta}`;
}

/** Nombre del extra para guardar: "Huevo entero (4 und)" / "Arroz cocido (150 g)". */
export const nombreExtra = (clave, cant) => `${DESPENSA[clave].nombre} (${DESPENSA[clave].und ? `${cant} und` : `${cant} ${DESPENSA[clave].ml ? "ml" : "g"}`})`;

// Un jugo necesita una base líquida o cremosa: avena, fruta o chía solos no son un jugo.
const BASES_JUGO = new Set(["quark", "yoleit", "yoleitA", "leche"]);
export const jugoCoherente = (slots, cant) => {
  const j = slots.map((s, i) => ({ s, v: cant[i] })).filter((x) => x.s[1] === "jugo" && x.v > 0);
  return !j.length || j.some((x) => BASES_JUGO.has(x.s[0]));
};

const CERO = { p: 0, c: 0, g: 0, k: 0 };
const suma = (a, b) => ({ p: a.p + b.p, c: a.c + b.c, g: a.g + b.g, k: a.k + b.k });

/** Qué tan lejos está un total de la meta (proteína pesa más; grasa y carbos con piso para metas chicas). */
export function desajuste(t, m) {
  const e = (x, meta, piso, w) => w * ((x - meta) / Math.max(meta, piso)) ** 2;
  return e(t.p, m.p, 15, 3) + e(t.c, m.c, 20, 2) + e(t.g, m.g, 10, 1.5);
}

/** Ajusta las cantidades de una plantilla a la meta (descenso por coordenadas desde 3 puntos de partida). */
export function resolverPlantilla(pl, meta) {
  const slots = pl.slots.filter((s) => s[2].length > 1);
  const totalDe = (idx) => pl.slots.reduce((t, s, i) => suma(t, macrosDe(s[0], idx[i])), CERO);
  const costo = (idx) => desajuste(totalDe(idx), meta) + (jugoCoherente(pl.slots, idx) ? 0 : 1000);
  const inicial = (modo) => pl.slots.map((s) => { const p = s[2]; return p.length === 1 ? p[0] : p[modo === 0 ? 0 : modo === 1 ? Math.floor(p.length / 2) : p.length - 1]; });
  let mejor = null;
  for (const modo of [0, 1, 2]) {
    const cant = inicial(modo);
    for (let pasada = 0; pasada < 8; pasada++) {
      let cambio = false;
      for (let i = 0; i < pl.slots.length; i++) {
        if (pl.slots[i][2].length === 1) continue;
        let best = cant[i], bestE = costo(cant);
        for (const v of pl.slots[i][2]) {
          const prueba = cant.slice(); prueba[i] = v;
          const e = costo(prueba);
          if (e < bestE - 1e-9) { bestE = e; best = v; }
        }
        if (best !== cant[i]) { cant[i] = best; cambio = true; }
      }
      if (!cambio) break;
    }
    const e = costo(cant);
    if (!mejor || e < mejor.e) mejor = { cant, e };
  }
  const items = pl.slots.map((s, i) => ({ clave: s[0], grupo: s[1], cant: mejor.cant[i] })).filter((x) => x.cant > 0)
    .map((x) => ({ ...x, nombre: DESPENSA[x.clave].nombre, emoji: DESPENSA[x.clave].emoji, texto: textoCantidad(x.clave, x.cant), extra: nombreExtra(x.clave, x.cant), vals: macrosDe(x.clave, x.cant) }));
  const t = items.reduce((a, x) => suma(a, x.vals), CERO);
  const total = { p: Math.round(t.p), c: Math.round(t.c), g: Math.round(t.g), k: Math.round(t.k) };
  return { id: pl.id, titulo: pl.titulo, emojis: pl.emojis, llena: !!pl.llena, items, total, error: mejor.e, bebida: items.some((x) => x.grupo === "jugo") ? null : BEBIDA_LIBRE,
    conJugo: items.some((x) => x.grupo === "jugo") };
}

/** Menús para una comida: los que mejor cierran sus macros, de distinto estilo (máx. n). */
export function menusDeComida(c, act = "gym", { n = 6, meta = null } = {}) {
  const m = meta || metaDeComida(c, act);
  if (!(m.p > 0)) return { meta: m, menus: [] };
  const tipo = tipoDeComida(c);
  const todos = PLANTILLAS.filter((pl) => pl.tipos.includes(tipo)).map((pl) => resolverPlantilla(pl, m)).filter((x) => x.error < 1000).sort((a, b) => a.error - b.error);
  // Solo los que de verdad cierran (proteína ±12 %, grasa ±10 g); si hay menos de 3, se completan con los mejores que queden.
  const cierra = (x) => Math.abs(x.total.p - m.p) <= Math.max(6, m.p * 0.12) && Math.abs(x.total.g - m.g) <= Math.max(10, m.g * 0.5);
  const buenos = todos.filter(cierra);
  const menus = (buenos.length >= 3 ? buenos : [...buenos, ...todos.filter((x) => !cierra(x))]).slice(0, n);
  return { meta: m, tipo, menus };
}
