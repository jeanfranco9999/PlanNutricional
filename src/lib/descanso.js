// Ajuste de las comidas del plan para un día de DESCANSO (puro, testeado).
// Regla del plan: la mitad de arroz, camote, pan y avena, y sin plátano en el batido
// (≈ −400 kcal). La proteína no se toca. Los platos propios ("⭐ Mis platos") tampoco.

const MITAD = /\b(arroz|camote|pan|avena)\b/i;
const PLATANO = /pl[aá]tano/i;

const redondear = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const fmt = (n) => String(redondear(n)).replace(".", ",");

/** Escala todos los números de un texto de cantidad: "2 rebanadas ~60g" → "1 rebanadas ~30g". */
export function escalarCantidad(cant, f) {
  return String(cant).replace(/\d+(?:[.,]\d+)?/g, (n) => fmt(Number(n.replace(",", ".")) * f));
}

/** Fila ajustada al día de descanso, o null si se quita (plátano del batido). */
export function ajustarFila(row, enBatido = false) {
  if (enBatido && PLATANO.test(row.ing)) return null;
  if (!MITAD.test(row.ing)) return row;
  return {
    ...row, cant: escalarCantidad(row.cant, 0.5),
    p: redondear(row.p / 2), c: redondear(row.c / 2), g: redondear(row.g / 2), k: Math.round(row.k / 2),
  };
}

/** Opción del plan según el tipo de día ("gym" no cambia nada). */
export function opcionParaDia(op, act) {
  if (act !== "rest" || op.propio) return op;
  const nueva = { ...op, plato: op.plato.map((r) => ajustarFila(r)).filter(Boolean) };
  if (op.batido) nueva.batido = op.batido.map((r) => ajustarFila(r, true)).filter(Boolean);
  return nueva;
}
