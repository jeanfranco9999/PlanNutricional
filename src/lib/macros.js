// Lógica nutricional PURA (sin React, sin DOM). Todo cálculo de macros vive
// aquí para que sea único y testeable con `npm test`.
//
// Un objeto "macros" siempre tiene la forma { p, c, g, k }:
//   p = proteína (g), c = carbohidratos (g), g = grasa (g), k = kcal.
// Los ingredientes del catálogo expresan sus macros por cada 100 g; si tienen
// `porUnidad`, la cantidad se mide en unidades y cada unidad pesa `porUnidad` g.

export const CERO = Object.freeze({ p: 0, c: 0, g: 0, k: 0 });

/** Suma una lista de objetos macros (los campos faltantes cuentan 0). */
export function sumar(lista) {
  const t = lista.reduce(
    (t, m) => ({ p: t.p + (m.p || 0), c: t.c + (m.c || 0), g: t.g + (m.g || 0), k: t.k + (m.k || 0) }),
    { ...CERO },
  );
  // Redondeo a 1 decimal: evita 36.3000000000001 por error de coma flotante.
  const r = (x) => Math.round(x * 10) / 10;
  return { p: r(t.p), c: r(t.c), g: r(t.g), k: Math.round(t.k) };
}

/** Multiplica cada macro por `ratio` y redondea. */
export function escalar(m, ratio) {
  return { p: Math.round(m.p * ratio), c: Math.round(m.c * ratio), g: Math.round(m.g * ratio), k: Math.round(m.k * ratio) };
}

/** Macros de `cantidad` (g, o unidades si el ingrediente tiene porUnidad) de un ingrediente del catálogo. */
export function porCantidad(ing, cantidad) {
  const gramos = ing.porUnidad ? cantidad * ing.porUnidad : cantidad;
  return escalar({ p: ing.p, c: ing.c, g: ing.g, k: ing.k }, gramos / 100);
}

/** kcal estimadas a partir de macros (4/4/9). */
export function kcalDeMacros(p, c, g) {
  return Math.round(p * 4 + c * 4 + g * 9);
}

/**
 * Extrae la primera cantidad con unidad de un texto libre del plan.
 *   "150 g" → {valor:150, unidad:"g"}      "1 taza ~150g" → {valor:150, unidad:"g"}
 *   "3 und" → {valor:3, unidad:"und"}      "120 ml"       → {valor:120, unidad:"ml"}
 *   "1 cdta" → {valor:null, unidad:null}
 */
export function parseCantidad(cant) {
  const m = String(cant || "").match(/(\d+(?:[.,]\d+)?)\s*(g|ml|und)(?![a-záéíóúñ])/i);
  return m ? { valor: Number(m[1].replace(",", ".")), unidad: m[2].toLowerCase() } : { valor: null, unidad: null };
}

/** Unidad que se muestra junto al input de una fila del plan. */
export function unidadFila(row) {
  return parseCantidad(row.cant).unidad || "g";
}

const palabras = (s) => s.toLowerCase().split(/[\s/()+,~]+/).filter(Boolean);

/**
 * Busca en el catálogo el ingrediente que corresponde a un nombre del plan.
 * Coincide por nombre exacto, o si alguna palabra del nombre empieza con la
 * primera palabra del ingrediente ("Huevos sancochados" → "Huevo entero").
 */
export function buscarIngrediente(nombre, catalogo) {
  const listas = Object.values(catalogo);
  // 1) nombre exacto en cualquier categoría (ej. "Yogur griego Yoleit" no debe caer en "Yogur Quark")
  for (const lista of listas) {
    const f = lista.find((x) => x.label === nombre);
    if (f) return f;
  }
  // 2) aproximado por primera palabra
  const ws = palabras(nombre);
  for (const lista of listas) {
    const f = lista.find((x) => ws.some((w) => w.startsWith(palabras(x.label)[0])));
    if (f) return f;
  }
  return null;
}

/**
 * Macros de una fila del plan cuando el usuario editó la cantidad.
 * - Sin edición válida → los valores originales de la fila.
 * - Si el catálogo tiene el ingrediente en la misma unidad → se calcula exacto.
 * - Si no → se escala proporcionalmente desde la cantidad original de la fila.
 */
export function macrosFila(row, editado, catalogo) {
  const base = { p: row.p, c: row.c, g: row.g, k: row.k };
  const cant = Number(editado);
  if (editado === undefined || editado === "" || !(cant > 0)) return base;

  const { valor, unidad } = parseCantidad(row.cant);
  const ing = buscarIngrediente(row.ing, catalogo);
  const mismaUnidad = ing && (unidad === "und" ? !!ing.porUnidad : unidad === "ml" ? false : !ing.porUnidad);
  if (mismaUnidad) return porCantidad(ing, cant);
  if (valor > 0) return escalar(base, cant / valor);
  return base;
}

/** Cantidad (redondeada a `paso`) de un alimento con `por100` g de macro para cubrir `falta` g. */
export function cantidadParaCubrir(falta, por100, paso = 10) {
  if (!(por100 > 0)) return 0;
  return Math.max(paso, Math.round((falta / por100) * 100 / paso) * paso);
}

/** true si `clave` pertenece a la comida `id` (evita que "A:c1" capture "A:c10"). */
export function perteneceA(clave, id) {
  return clave.startsWith(id + "-") || clave.startsWith(id + "::");
}

/** Lo que falta para la meta (negativo = te pasaste). */
export function faltante(meta, consumido) {
  const r = (x) => Math.round(x * 10) / 10;
  return { p: r(meta.p - consumido.p), c: r(meta.c - consumido.c), g: r(meta.g - consumido.g), k: Math.round(meta.k - consumido.k) };
}

/** Gramos para mostrar: enteros (sin decimales sueltos). */
export const gramos = (x) => Math.round(x || 0).toLocaleString("es-PE");

/**
 * Macros en que te pasaste de la meta (carbos, grasa y, solo si no es por ellos, kcal).
 * `f` = faltante(meta, consumido) (negativo = de más). → [{ k, exceso }]. La proteína no cuenta.
 */
export function macrosExcedidos(f) {
  const lista = ["c", "g"].filter((k) => f[k] < -5).map((k) => ({ k, exceso: Math.round(-f[k]) }));
  if (!lista.length && f.k < -25) lista.push({ k: "k", exceso: Math.round(-f.k) });
  return lista;
}
