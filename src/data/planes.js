// Registro de planes, metas diarias y textos fijos.
// Para agregar un plan nuevo: crear src/data/planX.js y registrarlo en PLANES.
import { comidasA } from "./planA.js";
import { comidasB } from "./planB.js";
import { V, A } from "../lib/theme.js";

/** Perfil por defecto; el usuario lo puede cambiar en Ajustes. */
export const PERFIL_DEFECTO = { altura: "1.78", peso: "89", diasGym: "4-5", entreno: "Entreno nocturno" };

/** Metas diarias por defecto, por plan y tipo de día (gym / rest). Editables en Ajustes. */
export const METAS = {
  // 28 años · 1.78 m · 89 kg · trabajo sentado + gym 4–5×/semana → gasto estimado ~2,450–2,600 kcal/día.
  // Objetivo: bajar grasa conservando/ganando músculo → déficit moderado (~15%, promedio ~2,150 kcal/día).
  // Proteína 180 g (~2 g/kg) · grasa 65 g (~0.75 g/kg) · carbos = el resto (más en días de gym).
  A: { gym: { p:180, c:250, g:65, k:2300 }, rest: { p:180, c:150, g:65, k:1900 } },
  B: { gym: { p:180, c:250, g:65, k:2300 }, rest: { p:180, c:150, g:65, k:1900 } },
};

export const PLANES = {
  A: {
    id: "A", emoji: "☀️", nombre: "Día normal", resumen: "4 comidas · desde 10am", color: V,
    titulo: ["4 COMIDAS ", "· 3 OPCIONES"], comidas: comidasA,
  },
  B: {
    id: "B", emoji: "🌙", nombre: "Día tardío", resumen: "3 comidas · desde 11am", color: A,
    titulo: ["3 COMIDAS ", "· TARDÍO"], comidas: comidasB,
  },
};

export const REGLAS_DE_ORO = [
  "100g pollo (23g P) = 4 huevos enteros = 80g atún en lata",
  "150g arroz = 200g camote = 200g papa amarilla (intercambiables)",
  "Yogur Quark (Vakimu) en la cena es obligatorio — proteína lenta mientras dormís",
  "Creatina 5g al día en cualquier comida. Lo más rentable del gym",
  "Hambre entre comidas: 2-3 huevos duros no rompen el plan",
  "Tomá 3.5L de agua al día. En días de gym: 4L",
];
