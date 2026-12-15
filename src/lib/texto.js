// Registro por voz o texto: "comí 2 huevos, 200 g de arroz y una palta" → alimentos con cantidad y macros.
// Puro y testeado. El dictado (Web Speech API) vive en el componente; aquí solo se interpreta el texto.
// Todo lo interpretado pasa por una pantalla de revisión: nada se agrega sin que el usuario lo confirme.

export const normalizar = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const NUMEROS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, medio: 0.5, media: 0.5 };

// Unidades de peso/volumen → factor a g (o ml). Los ml se tratan como g.
const PESO = { g: 1, gr: 1, grs: 1, gramo: 1, gramos: 1, kg: 1000, kilo: 1000, kilos: 1000, ml: 1, mililitro: 1, mililitros: 1, l: 1000, lt: 1000, litro: 1000, litros: 1000 };
const ES_ML = new Set(["ml", "mililitro", "mililitros", "l", "lt", "litro", "litros"]);
// Medidas caseras → nombre canónico; el peso sale de `ref.medidas` o de MEDIDA_DEFECTO.
const MEDIDAS = { taza: "taza", tazas: "taza", vaso: "vaso", vasos: "vaso", cucharada: "cucharada", cucharadas: "cucharada", cucharadita: "cucharadita", cucharaditas: "cucharadita",
  plato: "plato", platos: "plato", rebanada: "rebanada", rebanadas: "rebanada", scoop: "scoop", scoops: "scoop", medida: "medida", medidas: "medida", punado: "punado", punados: "punado" };
const MEDIDA_DEFECTO = { taza: 200, vaso: 250, cucharada: 15, cucharadita: 5, plato: 250, rebanada: 30, scoop: 30, medida: 30, punado: 30 };
const UNIDADES = new Set(["und", "unidad", "unidades", "pieza", "piezas", "porcion", "porciones"]);
const RELLENO = new Set(["de", "del", "la", "el", "los", "las", "un", "una", "unos", "unas", "al", "en", "mi", "poco", "algo", "cocido", "cocida", "cocidos", "cocidas"]);
const VERBOS = /^(?:hoy\s+)?(?:(?:me\s+)?(?:he\s+)?(?:comi|comido|desayune|desayunado|almorce|almorzado|cene|cenado|tome|tomado|merende|consumi|agregue|agrega|anota|registra|acabo de comer|acabo de tomar)(?:\s+|$))+/;

const sing = (t) => (t.length > 4 && t.endsWith("es") ? t.slice(0, -2) : t.length > 3 && t.endsWith("s") ? t.slice(0, -1) : t);
const tokensDe = (s) => normalizar(s).replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((t) => t && !RELLENO.has(t)).map(sing);

/**
 * Diccionario de alimentos para reconocer lo dictado. Orden de prioridad (gana en empates):
 * ⭐ productos del usuario → ingredientes del plan → catálogo base. Si un mismo alimento está en varias fuentes,
 * se usan los macros de la de mayor prioridad y se completan `porUnidad`, `medidas`, `alias` y `ml` con las otras.
 * `custom` = [{ nombre, p, c, g, k (por 100 g), porcion?: { g, cant, unidad } }]
 */
export function construirDiccionario({ plan = {}, base = [], custom = [] } = {}) {
  const lista = [];
  const poner = (it) => {
    const clave = normalizar(it.nombre).replace(/[^a-z0-9]/g, "");
    const previo = lista.find((x) => x.clave === clave);
    if (previo) {
      for (const k of ["porUnidad", "medidas", "alias", "ml", "emoji"]) if (previo[k] === undefined && it[k] !== undefined) previo[k] = it[k];
      return;
    }
    lista.push({ ...it, clave });
  };
  for (const c of custom) {
    const porUnidad = c.porcion?.g > 0 && c.porcion?.cant > 0 ? c.porcion.g / c.porcion.cant : undefined;
    poner({ nombre: c.nombre, p: c.p, c: c.c, g: c.g, k: c.k, porUnidad, propio: true });
  }
  for (const items of Object.values(plan)) for (const it of items) {
    poner({ nombre: it.label, p: it.p, c: it.c, g: it.g, k: it.k, porUnidad: it.porUnidad, emoji: it.emoji });
  }
  for (const it of base) poner(it);
  const conSets = lista.map((it, prioridad) => ({
    ...it, prioridad,
    sets: [it.nombre, ...(it.alias || [])].map((n) => new Set(tokensDe(n))),
  }));
  // "Arroz cocido" (plan) no trae medidas pero "Arroz blanco cocido" (base) sí: si todas las palabras de uno están
  // en el otro (o en un alias), se completan porUnidad, medidas y ml con el de menor prioridad que los tenga.
  for (const it of conSets) {
    for (const campo of ["porUnidad", "medidas", "ml"]) {
      if (it[campo] !== undefined) continue;
      const mia = it.sets[0];
      const otro = conSets.find((o) => o !== it && o[campo] !== undefined && o.sets.some((s) => mia.size > 0 && [...mia].every((t) => s.has(t))));
      if (otro) it[campo] = otro[campo];
    }
  }
  return conSets;
}

/** Mejor alimento para las palabras `tokens`, o null. → { ref, cobertura } */
function buscarAlimento(tokens, dic) {
  if (!tokens.length) return null;
  let mejor = null;
  for (const ref of dic) {
    for (const set of ref.sets) {
      const hit = tokens.filter((q) => set.has(q) || [...set].some((i) => i.length >= 4 && q.length >= 4 && (i.startsWith(q) || q.startsWith(i)))).length;
      if (!hit) continue;
      const cobertura = hit / tokens.length;
      const sobran = set.size - hit;
      const cand = { ref, cobertura, sobran };
      if (!mejor || cobertura > mejor.cobertura || (cobertura === mejor.cobertura && (sobran < mejor.sobran || (sobran === mejor.sobran && ref.prioridad < mejor.ref.prioridad)))) mejor = cand;
    }
  }
  return mejor && mejor.cobertura >= 0.5 ? mejor : null;
}

/** Gramos que pesa lo comido y macros resultantes. `cant` en la unidad del item (g/ml o und). */
export function calcular(it) {
  const { ref, unidad, cant } = it;
  const gramos = unidad === "und" ? cant * (ref.porUnidad || 100) : cant;
  const f = gramos / 100, r1 = (x) => Math.round(x * 10) / 10;
  return { gramos: Math.round(gramos), vals: { p: r1(ref.p * f), c: r1(ref.c * f), g: r1(ref.g * f), k: Math.round(ref.k * f) } };
}

/** Cambia la cantidad de un item ya interpretado y recalcula sus macros. */
export function conCantidad(it, cant) {
  const n = Math.max(0, Number(cant) || 0);
  return { ...it, cant: n, aprox: false, ...calcular({ ...it, cant: n }) };
}

/** Texto de cantidad compatible con extras.js ("2 und" / "200g" / "250ml"). */
export const textoCantidad = (it) => `${Math.round(it.cant * 10) / 10}${it.unidad === "und" ? " und" : it.unidad}`;

/** Nombre del extra tal como se muestra en "Lo que llevás": "Huevo entero (2 und)". */
export const nombreExtra = (it) => `${it.ref.nombre} (${textoCantidad(it)})`;

/** Prepara el texto: minúsculas, sin tildes, números en dígitos y sin verbos al inicio. */
function preparar(texto) {
  let t = normalizar(texto)
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/(\d+)\s+(\d+)\s*\/\s*(\d+)/g, (_, a, b, c) => String(Number(a) + Number(b) / Number(c)))
    .replace(/(\d+)\s*\/\s*(\d+)/g, (_, a, b) => String(Number(a) / Number(b)))
    .replace(/[^a-z0-9.\s,;+]/g, " ")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/\s+/g, " ").trim();
  t = t.split(" ").map((w) => (w in NUMEROS ? String(NUMEROS[w]) : w)).join(" ");
  t = t.replace(/\b(taza|vaso|cucharada|plato|scoop|rebanada|punado)(s?)\s+y\s+0\.5\b/g, "1.5 $1$2");
  t = t.replace(/(\d+(?:\.\d+)?)\s+y\s+0\.5\b/g, (_, n) => String(Number(n) + 0.5));
  return t.replace(VERBOS, "");
}

/** Interpreta un trozo ("200 g de arroz", "2 huevos", "palta"). */
function interpretarTrozo(trozo, dic, id) {
  const toks = trozo.split(/\s+/).filter(Boolean);
  const iNum = toks.findIndex((t) => /^\d+(\.\d+)?$/.test(t));
  let qty = null, unidadTok = null, resto = toks;
  if (iNum >= 0) {
    qty = parseFloat(toks[iNum]);
    const sig = toks[iNum + 1];
    const esUnidad = sig && (sig in PESO || sig in MEDIDAS || UNIDADES.has(sig));
    if (esUnidad) unidadTok = sig;
    resto = toks.filter((_, i) => i !== iNum && !(esUnidad && i === iNum + 1));
  }
  const palabras = resto.filter((t) => !RELLENO.has(t)).map(sing);
  const hallado = buscarAlimento(palabras, dic);
  const base = { id, texto: trozo };
  if (!hallado) return { ...base, estado: "no-encontrado", busqueda: resto.filter((t) => !RELLENO.has(t)).join(" ") || trozo };

  const { ref, cobertura } = hallado;
  let unidad, cant, aprox = false;
  if (unidadTok && unidadTok in PESO) {
    unidad = ES_ML.has(unidadTok) || ref.ml ? "ml" : "g"; cant = qty * PESO[unidadTok];
  } else if (unidadTok && unidadTok in MEDIDAS) {
    const m = MEDIDAS[unidadTok];
    unidad = ref.ml ? "ml" : "g"; cant = qty * (ref.medidas?.[m] ?? MEDIDA_DEFECTO[m]); aprox = true;
  } else if (qty !== null) {          // "2 huevos", "2 piezas de cereal"
    if (ref.porUnidad) { unidad = "und"; cant = qty; }
    else { unidad = ref.ml ? "ml" : "g"; cant = qty * 100; aprox = true; }
  } else {                            // sin cantidad: una unidad o 100 g, marcado como estimado
    if (ref.porUnidad) { unidad = "und"; cant = 1; } else { unidad = ref.ml ? "ml" : "g"; cant = 100; }
    aprox = true;
  }
  const it = { ...base, estado: qty === null ? "sin-cantidad" : "ok", ref, unidad, cant, aprox, dudoso: cobertura < 1 };
  return { ...it, ...calcular(it) };
}

/** Texto libre → lista de items (reconocidos o no). Separa por "y", "con", comas, "+" y "más". */
export function interpretarTexto(texto, dic) {
  const t = preparar(texto);
  if (!t) return [];
  return t.split(/\s*(?:,|;|\+|\by\b|\bcon\b|\bmas\b)\s*/).map((s) => s.trim()).filter(Boolean)
    .map((trozo, i) => interpretarTrozo(trozo, dic, i));
}
