// Líquidos: se miden en ml. Se trata 1 ml ≈ 1 g (la diferencia es chica salvo en aceites, ~8 %).
import { normalizar } from "./texto.js";

const RE_LIQUIDO = /\b(leche|bebida|jugo|agua|caldo|chicha|gaseosa|refresco|aceite|batido|smoothie|cafe|infusion|emoliente|kefir|nectar|limonada|cerveza|vino|sopa)\b/;
const RE_NO = /\b(polvo|condensada|mantequilla|queso|manjar)\b/;

/** ¿Se mide en ml? `ml` explícito (true/false) manda; si no, se deduce del nombre ("Leche UHT", "Bebida láctea"). */
export function esLiquido(it) {
  if (typeof it.ml === "boolean") return it.ml;
  const n = normalizar(it.nombre || "");
  return RE_LIQUIDO.test(n) && !RE_NO.test(n);
}

/** Unidad de medida para mostrar: "ml" o "g". */
export const unidadMedida = (it) => (esLiquido(it) ? "ml" : "g");
