// Lo que SOLÉS comer en cada comida (puro, testeado): la comida completa de días anteriores
// = opción(es) del plan + filas marcadas + extras, con tus cantidades de la última vez.
// Dos días son "la misma comida" si llevan las mismas opciones y los mismos alimentos (sin importar la cantidad).
import { nombreDeClave, opcionesDe } from "./comidas.js";
import { sumar, parseCantidad } from "./macros.js";

const RE_FILA = /^(.*)-(plato|batido)::/;

/**
 * dias = estado.dias; id = id de la comida ("A:c3").
 * → [{ veces, ultima, labels:[opción], filas:[{key,vals,cant?}], extras:[{key,nombre,vals}] }]
 * Solo cuentan comidas cerradas ("Listo") y no omitidas, con algo marcado.
 */
export function comidasHabituales(dias = {}, id, { n = 3 } = {}) {
  const grupos = new Map();
  for (const fecha of Object.keys(dias).sort()) {
    const reg = dias[fecha];
    if (!reg?.hechas?.[id] || (reg.omitidas || []).includes(id)) continue;
    const marcadas = Object.keys(reg.checked || {}).filter((k) => reg.checked[k] && k.startsWith(id + "-"));
    const filas = marcadas.filter((k) => !k.includes("::extra::") && RE_FILA.test(k.slice(id.length + 1)))
      .map((key) => {
        const cant = reg.cantidades?.[key.replace("::", "__")];
        return { key, vals: reg.macros?.[key], ...(cant !== undefined ? { cant } : {}) };
      }).filter((f) => f.vals);
    const extras = (reg.extras || []).filter((e) => e.key.startsWith(id + "::extra::") && reg.checked?.[e.key] && e.vals)
      .map((e) => ({ key: e.key, nombre: e.nombre, vals: e.vals }));
    if (!filas.length && !extras.length) continue;
    const labels = [...new Set(filas.map((f) => RE_FILA.exec(f.key.slice(id.length + 1))?.[1]).filter(Boolean))];
    const firma = [labels.slice().sort().join("+"), filas.map((f) => nombreDeClave(f.key)).sort().join(","), extras.map((e) => nombreDeClave(e.key)).sort().join(",")].join("|");
    const g = grupos.get(firma) || { veces: 0 };
    grupos.set(firma, { veces: g.veces + 1, ultima: fecha, labels, filas, extras });
  }
  return [...grupos.values()].sort((a, b) => b.veces - a.veces || b.ultima.localeCompare(a.ultima)).slice(0, n);
}

/** Total de macros de una comida habitual. */
export function totalHabitual(h) {
  const t = [...h.filas.map((f) => f.vals), ...h.extras.map((e) => e.vals)]
    .reduce((a, v) => ({ p: a.p + (v.p || 0), c: a.c + (v.c || 0), g: a.g + (v.g || 0), k: a.k + (v.k || 0) }), { p: 0, c: 0, g: 0, k: 0 });
  return { p: Math.round(t.p), c: Math.round(t.c), g: Math.round(t.g), k: Math.round(t.k) };
}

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

const escalar = (v, r) => ({ p: Math.round(v.p * r * 10) / 10, c: Math.round(v.c * r * 10) / 10, g: Math.round(v.g * r * 10) / 10, k: Math.round(v.k * r) });
const redondear = (n, unidad) => (unidad === "und" ? Math.max(1, Math.round(n)) : Math.max(5, Math.round(n / 5) * 5));

/**
 * Adapta una comida habitual a lo que pide la comida (meta {p,c,g}): multiplica TODAS las cantidades por un mismo factor
 * (entre 0.5 y 2, la proteína pesa el triple) y redondea a cantidades prácticas (unidades enteras, múltiplos de 5 g/ml).
 * baseDeFila(key) → cantidad del plan para filas que no se editaron (o null).
 * → { ...h, filas, extras, total, factor }  (mismos alimentos, otras cantidades)
 */
export function adaptarHabitual(h, meta, baseDeFila = () => null) {
  const total0 = totalHabitual(h);
  const peso = { p: 3, c: 1, g: 1 };
  let num = 0, den = 0;
  for (const m of ["p", "c", "g"]) {
    if (!(meta[m] > 0) || !(total0[m] > 0)) continue;
    const r = total0[m] / meta[m];
    num += peso[m] * r; den += peso[m] * r * r;
  }
  const factor = den ? Math.min(2, Math.max(0.5, num / den)) : 1;
  const filas = h.filas.map((f) => {
    const base = f.cant ?? baseDeFila(f.key);
    if (!(base > 0)) return f;
    const unidad = /\bund\b|huevo/i.test(f.key) ? "und" : "g";
    const nueva = redondear(base * factor, unidad);
    return { ...f, cant: nueva, vals: escalar(f.vals, nueva / base) };
  });
  const extras = h.extras.map((e) => {
    const m = /\((\d+(?:[.,]\d+)?)\s*(g|ml|und)\)\s*$/i.exec(e.nombre);
    if (!m) return e;
    const base = Number(m[1].replace(",", ".")), unidad = m[2].toLowerCase();
    const nueva = redondear(base * factor, unidad);
    return { ...e, nombre: e.nombre.replace(m[0], `(${nueva}${unidad === "und" ? " und" : unidad === "ml" ? "ml" : " g"})`), vals: escalar(e.vals, nueva / base) };
  });
  const r = { ...h, filas, extras, factor };
  return { ...r, total: totalHabitual(r) };
}

export { parseCantidad };
