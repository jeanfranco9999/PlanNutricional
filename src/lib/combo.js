// Combos: dado lo que falta (de un plato o del día), arma 1–3 alimentos con cantidades prácticas que
// lo cubren lo más exacto posible. Búsqueda en haz (beam search) sobre un conjunto acotado de alimentos
// comunes; pasarse de carbos/grasa pesa más que quedarse corto, pasarse de proteína casi no. Puro y testeado.
import { construirDiccionario, calcular, nombreExtra } from "./texto.js";

// Alimentos permitidos: los del catálogo del plan + algunos de apoyo del catálogo base.
const EXTRA_BASE = ["Avena", "Proteína whey (polvo)", "Leche descremada", "Manzana", "Naranja", "Papaya", "Mandarina", "Pera"];
// Se cuentan en unidades (1 huevo, 1 plátano…); el resto, en gramos.
// No sirven para completar macros (casi no aportan): fuera del pool.
const EXCLUIR = new Set(["Ensalada mixta", "Zanahoria", "Arándanos"]);
const CONTABLES = new Set(["Huevo entero", "Palta", "Plátano", "Manzana", "Naranja", "Mandarina", "Pera"]);

const rango = (desde, hasta, paso) => Array.from({ length: Math.floor((hasta - desde) / paso) + 1 }, (_, i) => desde + i * paso);

/** Cantidades razonables según el tipo de alimento. */
export function pasosDe(ref) {
  if (CONTABLES.has(ref.nombre) && ref.porUnidad) return { unidad: "und", pasos: ref.nombre === "Palta" ? [1] : rango(1, ref.nombre === "Huevo entero" ? 4 : 3, 1) };
  const unidad = ref.ml ? "ml" : "g";
  if (ref.g >= 50) return { unidad, pasos: [5, 10, 15] };                  // aceites
  if (ref.k >= 350) return { unidad, pasos: [10, 15, 20, 30, 40, 50, 60, 80] }; // polvos, avena, mantequilla de maní
  if (ref.ml) return { unidad, pasos: rango(100, 300, 50) };
  return { unidad, pasos: rango(50, 300, 10) };
}

/** Alimentos que pueden entrar en un combo. `plan` = INGREDIENTES_CAT, `base` = CATALOGO_BASE. */
export function poolDeCombos({ plan, base }) {
  const dic = construirDiccionario({ plan, base });
  const deLaPlan = new Set(Object.values(plan).flat().map((i) => i.label));
  return dic.filter((r) => !EXCLUIR.has(r.nombre) && (deLaPlan.has(r.nombre) || EXTRA_BASE.includes(r.nombre)))
    .map((ref) => ({ ref, ...pasosDe(ref) }));
}

// Pesos del desajuste (por gramo / kcal) y penalización por sumar alimentos.
const PESO = { p: 3, c: 1, g: 2, k: 0.12 };
const SOBRA = { p: 0.5, c: 1.6, g: 1.6, k: 1.5 };   // multiplicador cuando se pasa
const POR_ALIMENTO = 5, BONUS_HABITUAL = 2;
// Un alimento sin su compañero (avena sin leche) pesa mucho en el camino; al final se descarta igual.
const PENAL_FALTA = 40, BONUS_PAR = 10;

function desajuste(total, obj) {
  let e = 0;
  for (const k of ["p", "c", "g", "k"]) {
    const d = total[k] - obj[k];
    e += PESO[k] * (d > 0 ? SOBRA[k] : 1) * Math.abs(d);
  }
  return e;
}

const CERO = { p: 0, c: 0, g: 0, k: 0 };
const principalDe = (c) => [...c.items].sort((a, b) => b.vals.k - a.vals.k)[0].nombre;
const suma = (a, b) => ({ p: a.p + b.p, c: a.c + b.c, g: a.g + b.g, k: a.k + b.k });

/**
 * Combos que cubren `objetivo` {p,c,g,k}. `preferidos` = nombres de alimentos que sueles comer (bonus).
 * `evaluar(nombres)` (opcional) → { faltan, pares }: los combos con `faltan > 0` (p. ej. avena sin leche) se descartan
 * y cada pareja bien armada (avena + leche, yogur + fruta) suma un bonus.
 * → [{ items:[{ ref, unidad, cant, gramos, vals, nombre, texto }], total, diff, exacto, puntaje }] (distintos entre sí, mejor primero)
 */
export function armarCombos(objetivo, { pool, preferidos = new Set(), n = 3, maxItems = 3, ancho = 14, evaluar = null } = {}) {
  const obj = Object.fromEntries(["p", "c", "g", "k"].map((k) => [k, Math.max(0, objetivo[k] || 0)]));
  if (obj.p < 3 && obj.c < 8 && obj.g < 3) return [];

  // Todas las (alimento, cantidad) posibles con sus macros ya calculados.
  const opciones = pool.flatMap(({ ref, unidad, pasos }) => pasos.map((cant) => {
    const it = { ref, unidad, cant };
    const { gramos, vals } = calcular(it);
    return { ...it, gramos, vals, nombre: ref.nombre };
  }));

  let haz = [{ items: [], total: CERO, puntaje: desajuste(CERO, obj) }];
  const vistos = [];
  for (let nivel = 1; nivel <= maxItems; nivel++) {
    const nuevos = [];
    for (const b of haz) for (const o of opciones) {
      if (b.items.some((x) => x.nombre === o.nombre)) continue;
      const total = suma(b.total, o.vals);
      const hab = (preferidos.has(o.nombre) ? BONUS_HABITUAL : 0) + b.items.filter((x) => preferidos.has(x.nombre)).length * BONUS_HABITUAL;
      const items = [...b.items, o];
      const ev = evaluar ? evaluar(items.map((x) => x.nombre)) : { faltan: 0, pares: 0 };
      nuevos.push({ items, total, faltan: ev.faltan, puntaje: desajuste(total, obj) + POR_ALIMENTO * nivel - hab + PENAL_FALTA * ev.faltan - BONUS_PAR * ev.pares });
    }
    nuevos.sort((a, b) => a.puntaje - b.puntaje);
    // Diversidad: un solo combo por conjunto de alimentos (el de mejores cantidades) y pocos con el mismo alimento principal.
    const unicos = [], conjuntos = new Set(), porPrincipal = {};
    for (const c of nuevos) {
      const conjunto = c.items.map((i) => i.nombre).sort().join("+");
      const pr = principalDe(c);
      if (conjuntos.has(conjunto) || (porPrincipal[pr] || 0) >= 3) continue;
      conjuntos.add(conjunto); porPrincipal[pr] = (porPrincipal[pr] || 0) + 1;
      unicos.push(c);
      if (unicos.length >= ancho) break;
    }
    haz = unicos;
    vistos.push(...haz);
  }

  // Distintos entre sí: ninguno repite el alimento principal (el de más kcal) de otro.
  const principal = principalDe;
  const elegidos = [], usados = new Set();
  for (const c of vistos.sort((a, b) => a.puntaje - b.puntaje)) {
    if (c.faltan > 0 || usados.has(principal(c))) continue;
    usados.add(principal(c));
    elegidos.push(c);
    if (elegidos.length >= n) break;
  }
  return elegidos.map((c) => {
    const r1 = (x) => Math.round(x * 10) / 10;
    const total = { p: r1(c.total.p), c: r1(c.total.c), g: r1(c.total.g), k: Math.round(c.total.k) };
    const diff = { p: r1(total.p - obj.p), c: r1(total.c - obj.c), g: r1(total.g - obj.g), k: Math.round(total.k - obj.k) };
    const items = [...c.items].sort((a, b) => b.vals.k - a.vals.k)
      .map((i) => ({ ...i, texto: i.unidad === "und" ? `${i.cant} ${i.cant === 1 ? "und" : "und"}` : `${i.cant} ${i.unidad}` }));
    return { items, total, diff, exacto: Math.abs(diff.p) <= 3 && Math.abs(diff.c) <= 4 && Math.abs(diff.g) <= 2, puntaje: Math.round(c.puntaje * 10) / 10 };
  });
}

/** Pasos para agregar un combo como extras de una comida: [{ key, nombre, vals }]. */
export function extrasDeCombo(combo, comidaId) {
  return combo.items.map((it) => ({ key: comidaId + "::extra::" + it.ref.nombre, nombre: nombreExtra(it), vals: it.vals }));
}

/** Nombres de alimentos que sueles agregar (≥2 veces en tu historial). `usoExtras` = historialDeUso().extras */
export function habituales(usoExtras = {}) {
  const veces = {};
  for (const porComida of Object.values(usoExtras)) for (const [nom, x] of Object.entries(porComida)) veces[nom] = (veces[nom] || 0) + x.veces;
  return new Set(Object.entries(veces).filter(([, v]) => v >= 2).map(([n]) => n));
}

/** Alimentos que más agregás como extras (de más a menos veces, hasta `n`). `usoExtras` = historialDeUso().extras */
export function masUsados(usoExtras = {}, n = 14) {
  const veces = {};
  for (const porComida of Object.values(usoExtras)) for (const [nom, x] of Object.entries(porComida)) veces[nom] = (veces[nom] || 0) + x.veces;
  return Object.entries(veces).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([nom]) => nom);
}

/** "Cierra justo" o lo que queda corto/de más: "+2g C · −3g P". */
export function textoDiff(diff) {
  const partes = [["p", "P"], ["c", "C"], ["g", "G"]].filter(([k]) => Math.abs(diff[k]) >= 1.5)
    .map(([k, l]) => `${diff[k] > 0 ? "+" : "−"}${Math.round(Math.abs(diff[k]))}g ${l}`);
  return partes.length ? partes.join(" · ") : "";
}
