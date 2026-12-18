// Lectura de etiquetas nutricionales a partir de una foto (lógica PURA, testeada).
//
// 1) preprocesar(): deja la foto en blanco y negro con un umbral ADAPTATIVO (cada zona se compara
//    con su entorno), para que el OCR lea bien aunque haya sombras, reflejos o fondo de color.
// 2) El OCR (src/lib/ocr.js, Tesseract.js) devuelve palabras con su posición (bbox).
// 3) leerEtiqueta(): reconstruye las filas de la tabla por altura, toma la columna "100 g" y
//    corrige errores típicos del OCR (decimales perdidos: "6.3" → "63", "100 g" → "1008").

/**
 * Escala de grises + umbral adaptativo (media local por ventana, como `-lat` de ImageMagick).
 * rgba: Uint8ClampedArray de ancho w y alto h. Devuelve un nuevo RGBA blanco/negro.
 */
export function preprocesar(rgba, w, h, { ventana = Math.max(15, Math.round(w * 0.03)), offset = 0.08, canal = "lum" } = {}) {
  // canal: "lum" = luminancia (por defecto) · "g" = canal verde (sirve con fondos celestes/amarillos)
  //        · "max" = canal más claro de cada píxel.
  const gris = new Float64Array(w * h);
  for (let i = 0, j = 0; i < gris.length; i++, j += 4) {
    gris[i] = canal === "lum"
      ? 0.2126 * rgba[j] + 0.7152 * rgba[j + 1] + 0.0722 * rgba[j + 2]
      : canal === "g" ? rgba[j + 1] : Math.max(rgba[j], rgba[j + 1], rgba[j + 2]);
  }
  // Imagen integral para calcular la media de cualquier ventana en O(1).
  const W = w + 1;
  const integ = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let fila = 0;
    for (let x = 0; x < w; x++) {
      fila += gris[y * w + x];
      integ[(y + 1) * W + (x + 1)] = integ[y * W + (x + 1)] + fila;
    }
  }
  const r = Math.floor(ventana / 2), resta = offset * 255;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r);
      const suma = integ[(y1 + 1) * W + (x1 + 1)] - integ[y0 * W + (x1 + 1)] - integ[(y1 + 1) * W + x0] + integ[y0 * W + x0];
      const media = suma / ((x1 - x0 + 1) * (y1 - y0 + 1));
      const v = gris[y * w + x] > media - resta ? 255 : 0;
      const k = (y * w + x) * 4;
      out[k] = out[k + 1] = out[k + 2] = v; out[k + 3] = 255;
    }
  }
  return out;
}

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Filas que buscamos y cómo reconocer su nombre. */
const FILAS = {
  k: /^(energ|calor|valor\s*energ)/,
  g: /^(grasa|lipid)/,
  c: /^(carbohid|hidrat|carbo)/,
  p: /^prote/,
};

/**
 * "6,3" → 6.3 · "O" → 0 · "12.7g" → 12.7 · "25%" → null (es %VD).
 * `alt`: el OCR suele pegar la unidad "g" como un 9 ("24 g" → "249", "1,5 g" → "1,59"):
 * se guarda la versión sin ese 9 final para probarla si la original no tiene sentido.
 */
function numeroDe(texto) {
  const t = String(texto).trim();
  if (/%$/.test(t)) return null;
  const limpio = t.replace(/[Oo]/g, "0").replace(/[£g]+$/i, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(limpio)) return null;
  const alt = /^\d+(\.\d+)?9$/.test(limpio) && limpio.length >= 2 ? limpio.slice(0, -1).replace(/\.$/, "") : null;
  return { valor: Number(limpio), decimal: limpio.includes("."), alt: alt !== null && alt !== "" ? Number(alt) : null };
}

const centroY = (b) => (b.y0 + b.y1) / 2;
const centroX = (b) => (b.x0 + b.x1) / 2;

/** Tamaño de la porción ("Porción: 200 g (1 vaso)") o null. */
export function porcionDe(texto) {
  // "Porción: 200 g" · "Tamaño de porción: 1 scoop (30 g)" (el OCR puede leer la g como "q" o "9").
  // El OCR suele partir la línea, así que se mira el texto que sigue a "porción" (hasta 3 líneas).
  const zona = (norm(texto).match(/porcion(?!es)[^\n]*(?:\n[^\n]*){0,3}/) || [""])[0];
  const m = zona.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|ml|q)\b/) || zona.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s+9\b/);
  if (m) return Number(m[1].replace(",", "."));
  // "56 g" leído como "569" (unidad pegada): número de 2–3 cifras terminado en 9, solo en la zona de la porción.
  const pegado = zona.match(/(?:^|[\s:])(\d{1,3})9(?=\s|$)/);
  return pegado ? Number(pegado[1]) : null;
}

/** Palabras que marcan el fin de los macros (minerales, vitaminas, notas al pie). */
const FIN_MACROS = /^(calcio|hierro|fosforo|potasio|magnesio|zinc|vitamin|colesterol\b|valor|vrd|%vd|\*)/;
/** Filas conocidas que NO son p/c/g/k (para no confundirlas con la proteína). */
const OTRAS_FILAS = /^(sodio|azucar|fibra|lactosa|grasa|trans|saturad|colesterol|energ|carbo|hidrat)/;

const mediana = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };

/**
 * Descripción de la porción de la etiqueta: cuántas unidades y cuántos gramos.
 *   "Tamaño de Porción: 2 piezas 56 g" → { g: 56, cant: 2, unidad: "piezas" }
 *   "Porción: 200 g (1 vaso)"          → { g: 200, cant: 1, unidad: "vaso" }
 *   "1 scoop (30 g)"                   → { g: 30, cant: 1, unidad: "scoop" }
 * Devuelve null si no hay gramos de porción.
 */
export function describirPorcion(texto) {
  const linea = (norm(texto).match(/porcion(?!es)[^\n]*(?:\n[^\n]*){0,3}/) || [""])[0]
    .replace(/^porcion/, "").replace(/porciones por [^\n]*/g, "");
  const g = porcionDe(texto);
  if (!g) return null;
  // número + palabra que no sea una unidad de peso: "2 piezas", "1 vaso", "6 galletas"
  const m = linea.match(/(\d+(?:[.,]\d+)?)\s*([a-zñ]{3,})/);
  if (!m || /^(g|gr|grs|gramos?|ml|kcal|kj|por|porciones|paquete|envase)$/.test(m[2])) return { g, cant: 1, unidad: "porción" };
  let unidad = m[2];
  if (/^(pie|ple|pza)/.test(unidad)) unidad = Number(m[1]) === 1 ? "pieza" : "piezas"; // OCR: "piegas", "plezos"
  return { g, cant: Number(m[1].replace(",", ".")) || 1, unidad };
}

/**
 * Reconstruye la tabla nutricional.
 * words = [{ text, bbox: { x0, y0, x1, y1 } }] (salida de Tesseract) · texto = texto completo.
 * Devuelve { por100: { p, c, g, k }, encontrados: { p, c, g, k }, deducidos: { p? }, porcion, avisos }.
 */
export function leerEtiqueta(words, texto = "") {
  const ws = words.filter((w) => String(w.text || "").trim()).map((w) => ({ ...w, n: norm(w.text) }));
  const nums = ws.map((w) => ({ w, num: numeroDe(w.text) })).filter((x) => x.num);
  const altoTipico = mediana(nums.map(({ w }) => w.bbox.y1 - w.bbox.y0)) || 30;
  const tol = altoTipico * 0.6;
  const avisos = [];
  // "Cantidad por porción" / "Por porción": la etiqueta trae los valores por porción.
  const dicePorPorcion = /(por|cantidad por)\s+porcion/.test(norm(texto));

  // Encabezado de columnas: "100 g" (el OCR suele leer "1008" o "100£").
  const cab100 = ws.find((w) => /^100(g|8|£|ml)?$/.test(w.n.replace(/\s/g, "")));
  let porcion = porcionDe(texto);
  if (porcion === 100 && cab100) porcion = null; // era el encabezado "100 g", no la porción
  if (!porcion && cab100) {
    // otra columna del encabezado a la misma altura (ej. "200g"/"2008") = porción
    const otro = ws.find((w) => w !== cab100 && Math.abs(centroY(w.bbox) - centroY(cab100.bbox)) < tol * 2 && /^\d{2,4}(g|8|£)$/.test(w.n));
    if (otro) porcion = Number(otro.n.slice(0, -1));
  }
  const yInicio = cab100 ? cab100.bbox.y1 : -Infinity;

  // 1) Agrupar los números en filas por altura.
  const filas = [];
  for (const x of [...nums].sort((a, b) => centroY(a.w.bbox) - centroY(b.w.bbox))) {
    if (centroY(x.w.bbox) <= yInicio) continue;
    const f = filas.find((r) => Math.abs(r.cy - centroY(x.w.bbox)) < tol);
    if (f) { f.nums.push(x); f.cy = mediana(f.nums.map((n) => centroY(n.w.bbox))); } else filas.push({ cy: centroY(x.w.bbox), nums: [x] });
  }
  for (const f of filas) {
    f.nums.sort((a, b) => a.w.bbox.x0 - b.w.bbox.x0);
    const x0 = f.nums[0].w.bbox.x0;
    f.etiqueta = ws.filter((w) => w.bbox.x1 < x0 && !numeroDe(w.text) && Math.abs(centroY(w.bbox) - f.cy) < tol).map((w) => w.n).join(" ");
  }

  /** Altura de la línea de un nombre: promedio con la palabra que lo sigue a la derecha ("Carbohidratos totales"). */
  function alturaDe(label) {
    const cy = centroY(label.bbox);
    const vecina = ws.filter((w) => w !== label && w.bbox.x0 >= label.bbox.x1 - 5 && w.bbox.x0 - label.bbox.x1 < 220 && Math.abs(centroY(w.bbox) - cy) < (label.bbox.y1 - label.bbox.y0))
      .sort((a, b) => a.bbox.x0 - b.bbox.x0)[0];
    return vecina ? (cy + centroY(vecina.bbox)) / 2 : cy;
  }

  /** Valor por 100 g de una fila (columna "100 g", decimales recuperados). Con `{ alt: true }`
   *  usa la versión sin el "9" final (unidad pegada). Devuelve null si no hay alternativa. */
  function valorDe(fila, { alt = false, macro } = {}) {
    let elegido = fila.nums[0], otro = fila.nums[1] || null;
    // Energía "502 kJ / 120 kcal": el número que va justo antes de "kcal".
    const kcalW = macro === "k" && ws.find((w) => /^kcal/.test(w.n) && Math.abs(centroY(w.bbox) - fila.cy) < tol);
    if (kcalW) {
      const antes = fila.nums.filter((x) => x.w.bbox.x1 <= kcalW.bbox.x0 + 5).sort((a, b) => b.w.bbox.x1 - a.w.bbox.x1)[0];
      if (antes) { elegido = antes; otro = null; }
    } else if (cab100) {
      const cx = centroX(cab100.bbox);
      elegido = fila.nums.reduce((m, x) => (Math.abs(centroX(x.w.bbox) - cx) < Math.abs(centroX(m.w.bbox) - cx) ? x : m));
      otro = fila.nums.find((x) => x !== elegido) || null;
    }
    if (alt && elegido.num.alt === null) return null;
    let v = alt ? elegido.num.alt : elegido.num.valor;
    // Decimal perdido: la columna de la porción tiene que ser ≈ valor × porción / 100.
    if (otro && porcion && !elegido.num.decimal && v >= 10) {
      const esperado = (x) => (x * porcion) / 100;
      const cerca = (a, b) => Math.abs(a - b) <= Math.max(1, b * 0.12);
      if (!cerca(esperado(v), otro.num.valor) && cerca(esperado(v / 10), otro.num.valor)) v = v / 10;
    }
    // Sin encabezado "100 g" y con porción: el único número es por porción → pasar a 100 g.
    // (también la energía "kJ / kcal", que trae dos números pero es una sola columna).
    if (!cab100 && porcion && (fila.nums.length === 1 || kcalW)) v = (v * 100) / porcion;
    return Math.round(v * 10) / 10;
  }

  /** Un valor por 100 g posible (descarta notas al pie como "60 g de proteína por envase de 950 g"). */
  const plausible = (macro, v) => v >= 0 && (macro === "k" ? v <= 950 : v <= 100);

  // 2) Cada macro: el primer nombre (de arriba hacia abajo) con una fila de números a su altura.
  //    Así "Grasa total" gana a "Grasa saturada" y a la nota "grasa total menor a 0.5 g".
  const por100 = {}, encontrados = {}, deducidos = {}, filaDeMacro = {}, alternativas = {};
  for (const [macro, re] of Object.entries(FILAS)) {
    const candidatos = ws.filter((w) => re.test(w.n) && w.bbox.y0 > yInicio - tol).sort((a, b) => a.bbox.y0 - b.bbox.y0);
    for (const c of candidatos) {
      const cy = alturaDe(c);
      const fila = filas.filter((f) => f.nums[0].w.bbox.x0 > c.bbox.x1 - 5 && Math.abs(f.cy - cy) < tol)
        .sort((a, b) => Math.abs(a.cy - cy) - Math.abs(b.cy - cy))[0];
      if (!fila || Object.values(filaDeMacro).includes(fila)) continue;
      const v = valorDe(fila, { macro }), va = valorDe(fila, { macro, alt: true });
      if (plausible(macro, v)) { filaDeMacro[macro] = fila; por100[macro] = v; if (va !== null) alternativas[macro] = va; break; }
      if (va !== null && plausible(macro, va)) { filaDeMacro[macro] = fila; por100[macro] = va; break; }
    }
    if (filaDeMacro[macro]) encontrados[macro] = true;
  }

  // 3) Proteína sin nombre legible: en las tablas (Perú / Codex) es la última fila de macros,
  //    después de los carbohidratos y antes de minerales/vitaminas. Se marca como deducida.
  if (!encontrados.p && filaDeMacro.c) {
    const despues = filas.filter((f) => f.cy > filaDeMacro.c.cy).sort((a, b) => a.cy - b.cy);
    let ultima = null;
    for (const f of despues) {
      if (FIN_MACROS.test(f.etiqueta) || f.nums.some(({ w }) => /%/.test(w.text))) break;
      if (!OTRAS_FILAS.test(f.etiqueta)) ultima = f;
    }
    if (ultima && plausible("p", valorDe(ultima))) { por100.p = valorDe(ultima); encontrados.p = true; deducidos.p = true; }
  }

  // Unidad pegada ("249" en vez de "24 g"): si cambiar a la versión sin el 9 hace cuadrar las kcal, se usa.
  const alts = Object.keys(alternativas).filter((m) => m !== "k");
  if (alts.length && por100.k !== undefined) {
    const err = (o) => Math.abs((o.p || 0) * 4 + (o.c || 0) * 4 + (o.g || 0) * 9 - o.k);
    let mejor = { ...por100 };
    for (let mask = 1; mask < 1 << alts.length; mask++) {
      const prueba = { ...por100 };
      alts.forEach((m, i) => { if (mask & (1 << i)) prueba[m] = alternativas[m]; });
      if (err(prueba) < err(mejor)) mejor = prueba;
    }
    Object.assign(por100, mejor);
  }

  // Más de 100 g de macros en 100 g es imposible: el OCR se comió un punto decimal.
  const suma = () => (por100.p || 0) + (por100.c || 0) + (por100.g || 0);
  for (const m of ["p", "c", "g"]) if (suma() > 102 && por100[m] >= 10 && Number.isInteger(por100[m])) por100[m] = por100[m] / 10;

  // kcal: si falta, se calcula; si no cuadra con los macros (×10 o kJ), se corrige o se avisa.
  const k449 = Math.round((por100.p || 0) * 4 + (por100.c || 0) * 4 + (por100.g || 0) * 9);
  if (por100.k === undefined) {
    if (encontrados.p || encontrados.c || encontrados.g) { por100.k = k449; deducidos.k = true; avisos.push("Las kcal no se leyeron: se calcularon con los macros."); }
  } else if (k449 > 0) {
    const cuadra = (x) => Math.abs(x - k449) <= Math.max(15, k449 * 0.2);
    if (!cuadra(por100.k)) {
      if (cuadra(por100.k / 10)) por100.k = Math.round(por100.k) / 10;
      else if (cuadra(por100.k / 4.184)) por100.k = Math.round(por100.k / 4.184);
      else if (encontrados.p && encontrados.c) {
        // Lectura de kcal poco confiable: se usan las calculadas con los macros, marcadas para revisar.
        avisos.push(`Las kcal leídas (${por100.k}) no cuadran con los macros: usé las calculadas (${k449}). Compará con la foto.`);
        por100.k = k449; deducidos.k = true;
      } else avisos.push("Las kcal no cuadran con los macros: revisá los números con la etiqueta.");
    }
  }
  // Grasa sin leer pero kcal ≈ 4P + 4C: la grasa es ~0 (típico de lácteos descremados, bebidas…).
  if (!encontrados.g && encontrados.k && (encontrados.p || encontrados.c)) {
    const resto = (por100.k - (por100.p || 0) * 4 - (por100.c || 0) * 4) / 9;
    // Las etiquetas muestran "0" cuando hay menos de 0.5 g.
    if (resto > -1.5) { por100.g = resto < 0.5 ? 0 : Math.round(resto * 10) / 10; encontrados.g = true; deducidos.g = true; }
  }
  for (const m of ["p", "c", "g", "k"]) if (por100[m] === undefined) { por100[m] = 0; encontrados[m] = false; }

  const nombre = { p: "proteína", c: "carbohidratos", g: "grasa", k: "kcal" };
  const faltan = ["p", "c", "g", "k"].filter((m) => !encontrados[m]);
  if (faltan.length === 4) avisos.unshift("No pude leer la tabla. Probá con más luz, la etiqueta plana y de frente.");
  else if (faltan.length) avisos.unshift("No encontré: " + faltan.map((m) => nombre[m]).join(", ") + ". Completalo a mano.");
  const ded = ["p", "g"].filter((m) => deducidos[m]);
  if (ded.length) avisos.push("Deduje " + ded.map((m) => nombre[m]).join(" y ") + " (no se leía el nombre de la fila): verificalo con la foto.");
  if (!cab100 && !porcion && !dicePorPorcion) avisos.push("No vi la columna “100 g”: confirmá que los valores sean por 100 g.");

  // Cómo viene la etiqueta: por 100 g (columna "100 g") o por porción.
  const base = cab100 ? "100g" : porcion || dicePorPorcion ? "porcion" : "100g";
  const desc = describirPorcion(texto);
  const porcionInfo = porcion ? { g: porcion, cant: desc?.g === porcion ? desc.cant : 1, unidad: desc?.g === porcion ? desc.unidad : "porción" } : null;
  return { por100, encontrados, deducidos, porcion, porcionInfo, base, avisos };
}

/** Puntaje de una lectura (para elegir entre dos variantes de preprocesado): más campos leídos, mejor. */
export function puntajeLectura(r) {
  const leidos = ["p", "c", "g", "k"].filter((m) => r.encontrados[m] && !r.deducidos?.[m]).length;
  const deducidos = ["p", "c", "g", "k"].filter((m) => r.deducidos?.[m]).length;
  const k449 = r.por100.p * 4 + r.por100.c * 4 + r.por100.g * 9;
  const coherente = r.por100.k > 0 && Math.abs(r.por100.k - k449) <= Math.max(15, k449 * 0.2);
  return leidos * 2 + deducidos + (coherente ? 3 : 0);
}

/** De varias lecturas (distintos preprocesados / modos de OCR), la de mejor puntaje. */
export function mejorLectura(lecturas) {
  return lecturas.reduce((m, r) => (puntajeLectura(r) > puntajeLectura(m) ? r : m));
}

const MACROS = ["p", "c", "g", "k"];
const r1 = (x) => Math.round(x * 10) / 10;

/** Valores de la etiqueta (por porción de `porcionG` g, o por 100 g) → por 100 g. */
export function aPor100(valores, base, porcionG) {
  const f = base === "porcion" && porcionG > 0 ? 100 / porcionG : 1;
  return Object.fromEntries(MACROS.map((k) => [k, r1((Number(valores[k]) || 0) * f)]));
}

/** Por 100 g → como en la etiqueta (por porción o por 100 g). */
export function desdePor100(por100, base, porcionG) {
  const f = base === "porcion" && porcionG > 0 ? porcionG / 100 : 1;
  return Object.fromEntries(MACROS.map((k) => [k, r1((por100[k] || 0) * f)]));
}

/** Gramos comidos: `cantidad` de porciones, piezas (unidades de la porción) o gramos. */
export function gramosComidos(cantidad, unidad, porcion) {
  const n = Number(cantidad) || 0;
  if (unidad === "porcion" && porcion?.g) return n * porcion.g;
  if (unidad === "pieza" && porcion?.g && porcion.cant > 0) return (n * porcion.g) / porcion.cant;
  return n;
}

/** Macros de `gramos` de un alimento con `por100`. */
export function macrosDeGramos(por100, gramos) {
  return Object.fromEntries(MACROS.map((k) => [k, Math.round(((por100[k] || 0) * gramos) / 100)]));
}

/** Texto de lo comido: "3 piezas · 84 g", "1 porción · 56 g", "120 g". */
export function textoCantidad(cantidad, unidad, porcion) {
  const n = Number(cantidad) || 0;
  const g = Math.round(gramosComidos(n, unidad, porcion));
  if (unidad === "pieza" && porcion?.g) {
    const u = porcion.unidad || "piezas";
    const nombre = n === 1 ? u.replace(/es$/, "").replace(/s$/, "") : /s$/.test(u) ? u : u + "s";
    return `${n} ${nombre} · ${g} g`;
  }
  if (unidad === "porcion" && porcion?.g) return `${n} ${n === 1 ? "porción" : "porciones"} · ${g} g`;
  return unidad === "ml" ? `${g} ml` : `${g} g`;
}
