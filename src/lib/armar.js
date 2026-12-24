// 🧑‍🍳 Armar una comida con lo que tengo (puro, testeado).
// Elegís la proteína y cuánto vas a comer; con lo que tenés en casa ("🏠 Lo que tengo", localStorage
// `plannut_despensa` = [nombres]) se arman combos que completan los macros de ESA comida del plan.
import { opcionesDe } from "./comidas.js";
import { sumar } from "./macros.js";
import { calcular, normalizar } from "./texto.js";
import { armarCombos, pasosDe } from "./combo.js";
import { evaluarCombo, GRUPOS } from "./combinar.js";

const mediana = (xs) => {
  const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Macros objetivo de una comida: la mediana de sus opciones del plan (ya ajustadas a gym/descanso);
 * la proteína es `metaP` si la comida la tiene. Las kcal salen de los macros.
 */
export function metaDeComida(c, act = "gym") {
  const tot = opcionesDe(c, {}, act).filter((o) => !o.propio).map((o) => sumar([...o.plato, ...(o.batido || [])]));
  if (!tot.length) return { p: 0, c: 0, g: 0, k: 0 };
  const p = Math.round(c.metaP ?? mediana(tot.map((t) => t.p)));
  const cc = Math.round(mediana(tot.map((t) => t.c)));
  const g = Math.round(mediana(tot.map((t) => t.g)));
  return { p, c: cc, g, k: Math.round(p * 4 + cc * 4 + g * 9) };
}

/** ¿Sirve como proteína principal? (≥ 30 % de sus kcal vienen de proteína) */
export const esProteina = (ref) => ref.k > 0 && (ref.p * 4) / ref.k >= 0.3;

const clave = (n) => normalizar(n).replace(/[^a-z0-9]/g, "");

/** Busca un alimento del diccionario por nombre (sin tildes ni mayúsculas). */
export function buscarRef(dic, nombre) {
  const k = clave(nombre);
  return dic.find((r) => clave(r.nombre) === k) || null;
}

/** Se cuenta en unidades si es chico (huevo, pan, jamón: ≤ 100 g c/u) o viene en lata; la pechuga o el muslo, en gramos. */
export const enUnidades = (ref) => !!ref.porUnidad && (ref.porUnidad <= 100 || /\blata\b/i.test(ref.nombre));

/** Unidad y cantidad inicial para la proteína elegida: 2 und (1 lata) si se cuenta por unidad, si no 100 g (100 ml si es líquido). */
export function cantidadInicial(ref) {
  if (enUnidades(ref)) return { unidad: "und", cant: ref.porUnidad > 100 ? 1 : 2 };
  return { unidad: ref.ml ? "ml" : "g", cant: 100 };
}

const minimo = (x, desde) => (x.unidad === "und" || x.pasos.every((v) => v < desde) ? x : { ...x, pasos: x.pasos.filter((v) => v >= desde) });

/** Alimentos de la despensa para completar (sin la proteína elegida), con cantidades prácticas. */
export function poolDespensa(despensa, dic, sin = null) {
  const out = [];
  for (const nombre of despensa || []) {
    const ref = buscarRef(dic, nombre);
    if (!ref || (sin && clave(ref.nombre) === clave(sin))) continue;
    if (out.some((x) => x.ref === ref)) continue;
    // Lo que se cuenta por unidad (huevos, rapiditas, pan…) va en unidades, aunque sea un ⭐ producto propio.
    // Leche y yogur en medidas de batido (100–300); el queso, en tajadas razonables (30–120 g).
    const pasos = enUnidades(ref) && ref.porUnidad <= 100 ? { unidad: "und", pasos: [1, 2, 3, 4, 5, 6].filter((x) => x * ref.porUnidad <= 300) }
      : GRUPOS.baseBatido(ref.nombre) ? { unidad: ref.ml ? "ml" : "g", pasos: [100, 150, 200, 250, 300] }
      : /queso/i.test(ref.nombre) ? { unidad: "g", pasos: [30, 60, 90, 120] }
      : minimo(pasosDe(ref), 30); // sin "10 g de avena" de adorno
    out.push({ ref, ...pasos });
  }
  return out;
}

/**
 * Lo que falta para la meta de la comida (descontando lo que `ya` comiste en ella y la proteína elegida, si hay)
 * y combos con la despensa que lo completan.
 * proteina = { ref, unidad, cant } | null → { proteina:{...,gramos,vals}|null, falta, combos }
 */
export function armarComida({ proteina = null, meta, ya = null, yaNombres = [], despensa, dic, preferidos }) {
  const prot = proteina ? { ...proteina, ...calcular(proteina), nombre: proteina.ref.nombre } : null;
  const resta = (k) => (ya?.[k] || 0) + (prot?.vals[k] || 0);
  const r1 = (x) => Math.round(x * 10) / 10;
  const falta = { p: r1(meta.p - resta("p")), c: r1(meta.c - resta("c")), g: r1(meta.g - resta("g")), k: Math.round(meta.k - resta("k")) };
  const pool = poolDespensa(despensa, dic, proteina?.ref.nombre);
  // Lo que ya acompaña: lo comido en la comida y la proteína elegida (que también puede necesitar algo: el yogur, fruta).
  const contexto = [...yaNombres];
  const evaluar = (nombres) => evaluarCombo(prot ? [...nombres, prot.nombre] : nombres, contexto);
  const combos = pool.length ? armarCombos(falta, { pool, preferidos, n: 3, maxItems: Math.min(4, pool.length), ancho: 30, evaluar }) : [];
  return { proteina: prot, falta, combos };
}

/** Despensa: agregar (sin repetir, con el nombre del catálogo) y quitar. */
export function agregarADespensa(despensa, nombre) {
  const lista = despensa || [];
  return lista.some((n) => clave(n) === clave(nombre)) ? lista : [...lista, nombre];
}
export const quitarDeDespensa = (despensa, nombre) => (despensa || []).filter((n) => clave(n) !== clave(nombre));

/** Lo más común en casa, para llenar la despensa con un toque la primera vez. */
export const DESPENSA_SUGERIDA = ["Arroz blanco cocido", "Fideos cocidos", "Huevo entero", "Papa amarilla", "Camote cocido", "Avena", "Pan integral", "Aceite (oliva/vegetal)", "Palta", "Plátano", "Arándanos", "Fresa", "Leche descremada", "Menestra (lentejas)"];

/** Cuánto de la proteína elegida haría falta para llegar SOLO con ella a `metaP` (redondeado a 10 g o a 1 und). */
export function cantidadParaProteina(ref, metaP) {
  if (!(ref.p > 0) || !(metaP > 0)) return null;
  const gramos = (metaP / ref.p) * 100;
  if (enUnidades(ref)) return { unidad: "und", cant: Math.max(1, Math.round(gramos / ref.porUnidad)) };
  return { unidad: ref.ml ? "ml" : "g", cant: Math.max(10, Math.round(gramos / 10) * 10) };
}
