// Registro de planes, metas diarias y textos fijos.
// Para agregar un plan nuevo: crear src/data/planX.js y registrarlo en PLANES.
import { comidasA } from "./planA.js";
import { comidasB } from "./planB.js";
import { V, A } from "../lib/theme.js";

/** Perfil por defecto; el usuario lo puede cambiar en Ajustes. */
export const PERFIL_DEFECTO = { altura: "1.78", peso: "84", diasGym: "4-5", entreno: "Entreno nocturno" };

/** Metas diarias por defecto, por plan y tipo de día (gym / rest). Editables en Ajustes. */
export const METAS = {
  A: { gym: { p:178, c:290, g:88, k:2800 }, rest: { p:178, c:220, g:88, k:2400 } },
  B: { gym: { p:175, c:280, g:85, k:2750 }, rest: { p:175, c:215, g:85, k:2350 } },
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
