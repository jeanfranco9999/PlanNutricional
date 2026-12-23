// Qué alimentos se comen solos y cuáles necesitan ir con algo (puro, testeado).
// Jean: la avena no la puede comer sola (va en el batido con leche o yogur); el yogur no le gusta solo
// (va con fruta, en el batido); las rapiditas/tortillas/pan van siempre con una proteína (pollo, huevo,
// carne, queso). Camote, arroz, fideos, huevo, pollo, fruta… se comen solos.
// Un combo es válido solo si cada alimento que "necesita algo" tiene su compañero en el mismo plato
// (o en lo que ya comiste en esa comida, o en la proteína elegida).
import { normalizar } from "./texto.js";

const n = (s) => normalizar(s);
const tiene = (palabras) => (nombre) => palabras.some((p) => n(nombre).includes(p));

/** Grupos de alimentos (por palabras del nombre: sirve también para ⭐ productos propios). */
export const GRUPOS = {
  fruta: tiene(["platano", "fresa", "manzana", "papaya", "mandarina", "pera", "pina", "mango", "arandano", "durazno", "kiwi", "naranja", "frutilla", "uva", "melon", "sandia"]),
  baseBatido: tiene(["leche", "yogur", "yoghurt", "kefir"]),
  proteina: tiene(["pollo", "pechuga", "muslo", "huevo", "carne", "lomo", "molida", "queso", "atun", "pescado", "jurel", "bonito", "jamon", "pavo", "cerdo", "tofu"]),
};

/**
 * Qué necesita cada alimento para comerse: lista de grupos (basta UNO de cada lista).
 * [] = se come solo.
 */
export const REGLAS = [
  { es: tiene(["avena"]), necesita: [["baseBatido"]], motivo: "la avena va en el batido (con leche o yogur)" },
  { es: tiene(["whey", "proteina en polvo", "proteina whey"]), necesita: [["baseBatido"]], motivo: "la proteína en polvo va con leche o en el batido" },
  // El yogur con sabor a fruta (Yoleit arándanos) ya la trae: ese sí se puede comer solo.
  { es: (nom) => tiene(["yogur", "yoghurt"])(nom) && !GRUPOS.fruta(nom), necesita: [["fruta"]], motivo: "el yogur natural va con fruta" },
  { es: tiene(["rapidita", "tortilla", "wrap", "pan ", "pan integral", "pan blanco", "tostada", "galleta"]), necesita: [["proteina"]], motivo: "las rapiditas y el pan van con pollo, huevo, carne o queso" },
];

/** Requisitos de un alimento: [[grupo, …], …] (vacío si se come solo). */
export function requisitos(nombre) {
  const nom = n(nombre) + " ";
  return REGLAS.filter((r) => r.es(nom)).flatMap((r) => r.necesita);
}

/** ¿Algún nombre de `otros` pertenece a alguno de los grupos? */
const cubre = (grupos, otros) => grupos.some((g) => otros.some((o) => GRUPOS[g](o)));

/**
 * Cuántos requisitos quedan sin cubrir y cuántas parejas quedan bien armadas.
 * nombres = alimentos del combo; contexto = nombres que ya acompañan (lo comido en la comida, la proteína elegida).
 */
export function evaluarCombo(nombres, contexto = []) {
  let faltan = 0, pares = 0;
  for (const nom of nombres) {
    const otros = [...nombres.filter((x) => x !== nom), ...contexto];
    for (const grupos of requisitos(nom)) {
      if (cubre(grupos, otros)) pares++;
      else faltan++;
    }
  }
  return { faltan, pares };
}

/** Explicación corta de por qué un alimento no puede ir solo (o null). */
export function motivoDe(nombre) {
  const nom = n(nombre) + " ";
  return REGLAS.find((r) => r.es(nom))?.motivo || null;
}
