// Catálogo de ingredientes. Macros por cada 100 g.
// Si `porUnidad` existe, el ingrediente se cuenta en unidades ("und") y cada
// unidad pesa `porUnidad` gramos (ej. 1 huevo = 60 g).

export const INGREDIENTES_CAT = {
  proteina: [
    { label:"Pechuga de pollo",      emoji:"🍗", p:23, c:0,   g:2,    k:110 },
    { label:"Pierna/muslo pollo",    emoji:"🍖", p:17, c:0,   g:11,   k:165 },
    { label:"Carne de res",          emoji:"🥩", p:20, c:0,   g:8,    k:150 },
    { label:"Atún en lata (agua)",   emoji:"🐟", p:26, c:0,   g:1,    k:116 },
    { label:"Huevo entero",          emoji:"🥚", p:10, c:0.8, g:8.3,  k:123, porUnidad:60 },
    { label:"Pescado (jurel/bonito)",emoji:"🐠", p:20, c:0,   g:4,    k:115 },
    { label:"Queso fresco",          emoji:"🧀", p:18, c:2,   g:14,   k:210 },
    { label:"Yogur Quark",           emoji:"🥛", p:12, c:3.7, g:0.25, k:66 },
    // Etiqueta Yoleit griego (P&D Andina): por 100 g → 53 kcal, 6.3 P, 6.6 C, 0 G. Porción = 200 g (1 vaso).
    { label:"Yogur griego Yoleit",   emoji:"🥛", p:6.3, c:6.6, g:0,   k:53 },
    // Etiqueta Yoleit griego arándanos (P&D Andina): por 100 g → 59 kcal, 6.1 P, 8.3 C (azúcar de la mermelada), 0 G.
    { label:"Yogur griego Yoleit arándanos", emoji:"🫐", p:6.1, c:8.3, g:0, k:59, alias:["yoleit arandano","yogur arandanos","yoleit frutos del bosque"] },
  ],
  carbo: [
    { label:"Arroz cocido",   emoji:"🍚", p:3, c:28, g:0, k:130 },
    { label:"Papa amarilla",  emoji:"🥔", p:2, c:18, g:0, k:80 },
    { label:"Fideos cocidos", emoji:"🍝", p:4, c:28, g:1, k:131 },
    { label:"Camote cocido",  emoji:"🍠", p:1, c:23, g:0, k:90 },
    { label:"Pan integral",   emoji:"🍞", p:8, c:42, g:3, k:220 },
    { label:"Yuca cocida",    emoji:"🌿", p:1, c:30, g:0, k:125 },
  ],
  verdura: [
    { label:"Ensalada mixta",      emoji:"🥗", p:1, c:3,  g:0, k:20 },
    { label:"Menestra (lentejas)", emoji:"🫘", p:8, c:19, g:0, k:110 },
    { label:"Frejoles cocidos",    emoji:"🫘", p:7, c:20, g:0, k:110 },
    { label:"Zanahoria",           emoji:"🥕", p:1, c:10, g:0, k:41 },
    { label:"Arándanos",           emoji:"🫐", p:1, c:14, g:0, k:57 },
    { label:"Plátano",             emoji:"🍌", p:1, c:23, g:0, k:89 },
  ],
  grasa: [
    { label:"Aceite (oliva/vegetal)", emoji:"🫒", p:0,  c:0,  g:100, k:884 },
    { label:"Palta",                  emoji:"🥑", p:2,  c:9,  g:15,  k:160 },
    { label:"Mantequilla de maní",    emoji:"🥜", p:25, c:20, g:50,  k:597 },
  ],
};

/**
 * Catálogo base de ingredientes comunes (macros por 100 g). Lo usan la búsqueda por nombre y el registro por voz/texto.
 * Campos opcionales: `porUnidad` (g de 1 unidad: 1 huevo = 60), `medidas` (g de cucharada, taza, vaso… para ese
 * alimento), `ml` (se mide en ml) y `alias` (otras formas de nombrarlo al dictar).
 */
export const CATALOGO_BASE = [
  { nombre:"Carne molida (res)",       p:17, c:0,  g:14, k:198 },
  { nombre:"Pechuga de pollo",         p:23, c:0,  g:2,  k:110, porUnidad:150, alias:["pollo"] },
  { nombre:"Muslo de pollo",           p:17, c:0,  g:11, k:165, porUnidad:120 },
  { nombre:"Lomo de res",              p:21, c:0,  g:7,  k:149 },
  { nombre:"Atún en agua",             p:26, c:0,  g:1,  k:116 },
  { nombre:"Salmón",                   p:20, c:0,  g:13, k:208 },
  { nombre:"Huevo entero",             p:13, c:1,  g:10, k:143, porUnidad:60, alias:["huevo"] },
  { nombre:"Claras de huevo",          p:11, c:0,  g:0,  k:52, porUnidad:33, alias:["clara"] },
  { nombre:"Leche entera",             p:3,  c:5,  g:4,  k:63, ml:true, medidas:{ vaso:250, taza:240 } },
  { nombre:"Leche descremada",         p:3,  c:5,  g:0,  k:34, ml:true, medidas:{ vaso:250, taza:240 } },
  { nombre:"Yogur griego",             p:9,  c:4,  g:0,  k:59, medidas:{ vaso:200 } },
  { nombre:"Queso fresco",             p:18, c:2,  g:14, k:210 },
  { nombre:"Arroz blanco cocido",      p:3,  c:28, g:0,  k:130, medidas:{ taza:160, plato:250 }, alias:["arroz"] },
  { nombre:"Arroz integral cocido",    p:3,  c:23, g:1,  k:112, medidas:{ taza:160, plato:250 } },
  { nombre:"Papa amarilla cocida",     p:2,  c:18, g:0,  k:80, porUnidad:120, alias:["papa"] },
  { nombre:"Camote cocido",            p:1,  c:23, g:0,  k:90, porUnidad:150 },
  { nombre:"Fideos cocidos",           p:4,  c:28, g:1,  k:131, medidas:{ taza:140, plato:250 } },
  { nombre:"Pan blanco",               p:9,  c:50, g:3,  k:265, porUnidad:45, alias:["pan frances"], medidas:{ rebanada:30 } },
  { nombre:"Pan integral",             p:8,  c:42, g:3,  k:220, porUnidad:30, medidas:{ rebanada:30 } },
  { nombre:"Avena",                    p:13, c:67, g:7,  k:389, medidas:{ cucharada:10, taza:90 } },
  { nombre:"Palta / Aguacate",         p:2,  c:9,  g:15, k:160, porUnidad:150, alias:["palta","aguacate"] },
  { nombre:"Aceite de oliva",          p:0,  c:0,  g:100,k:884, ml:true, medidas:{ cucharada:14, cucharadita:5 }, alias:["aceite"] },
  { nombre:"Mantequilla de maní",      p:25, c:20, g:50, k:588, medidas:{ cucharada:16, cucharadita:5 } },
  { nombre:"Plátano",                  p:1,  c:23, g:0,  k:89, porUnidad:120, alias:["platano","banana"] },
  { nombre:"Manzana",                  p:0,  c:14, g:0,  k:52, porUnidad:180 },
  { nombre:"Naranja",                  p:1,  c:12, g:0,  k:47, porUnidad:150 },
  // Frutas (valores aproximados de USDA, por 100 g de pulpa)
  { nombre:"Papaya",                   p:0.5, c:11, g:0.3, k:43 },
  { nombre:"Mango",                    p:0.8, c:15, g:0.4, k:60 },
  { nombre:"Piña",                     p:0.5, c:13, g:0.1, k:50, alias:["pina"] },
  { nombre:"Uva",                      p:0.7, c:18, g:0.2, k:69 },
  { nombre:"Sandía",                   p:0.6, c:8,  g:0.2, k:30, alias:["sandia"] },
  { nombre:"Melón",                    p:0.8, c:8,  g:0.2, k:34, alias:["melon"] },
  { nombre:"Mandarina",                p:0.8, c:13, g:0.3, k:53, porUnidad:90 },
  { nombre:"Pera",                     p:0.4, c:15, g:0.1, k:57, porUnidad:180 },
  { nombre:"Durazno",                  p:0.9, c:10, g:0.3, k:39, porUnidad:150 },
  { nombre:"Kiwi",                     p:1.1, c:15, g:0.5, k:61, porUnidad:75 },
  { nombre:"Maracuyá",                 p:2.2, c:23, g:0.7, k:97, alias:["maracuya"] },
  { nombre:"Chirimoya",                p:1.6, c:18, g:0.7, k:75 },
  { nombre:"Fresa",                    p:1,  c:8,  g:0,  k:32  },
  { nombre:"Arándanos",                p:1,  c:14, g:0,  k:57  },
  { nombre:"Lenteja cocida",           p:9,  c:20, g:0,  k:116 },
  { nombre:"Frejoles cocidos",         p:7,  c:20, g:0,  k:110 },
  { nombre:"Zanahoria",                p:1,  c:10, g:0,  k:41, porUnidad:80 },
  { nombre:"Brócoli",                  p:3,  c:7,  g:0,  k:34  },
  { nombre:"Espinaca",                 p:2,  c:4,  g:0,  k:23  },
  { nombre:"Proteína whey (polvo)",    p:80, c:5,  g:5,  k:385, medidas:{ scoop:30, medida:30, cucharada:10 }, alias:["whey","proteina"] },
  { nombre:"Chocolate negro 70%",      p:8,  c:46, g:43, k:598 },
  { nombre:"Chocochips",               p:8,  c:74, g:5,  k:401 },
  { nombre:"Miel",                     p:0,  c:82, g:0,  k:304, medidas:{ cucharada:21, cucharadita:7 } },
  { nombre:"Mayonesa",                 p:1,  c:1,  g:75, k:680, medidas:{ cucharada:15 } },
  { nombre:"Ketchup",                  p:1,  c:27, g:0,  k:112, medidas:{ cucharada:17 } },
  { nombre:"Cebolla",                  p:1,  c:9,  g:0,  k:40  },
  { nombre:"Tomate",                   p:1,  c:4,  g:0,  k:18, porUnidad:120 },
  { nombre:"Lechuga",                  p:1,  c:3,  g:0,  k:15  },
  { nombre:"Quinua cocida",            p:4,  c:21, g:2,  k:120, medidas:{ taza:180 } },
  { nombre:"Cereal de maíz",           p:7,  c:84, g:1,  k:370, medidas:{ taza:30, plato:50 } },
  { nombre:"Galletas de soda",         p:9,  c:71, g:11, k:430, porUnidad:6 },
  { nombre:"Atún en lata (agua)",      p:26, c:0,  g:1,  k:116, porUnidad:140, alias:["atun"] },
  { nombre:"Queso mozzarella",         p:22, c:2,  g:22, k:300, alias:["mozzarella"] },
  { nombre:"Jamón",                    p:18, c:1,  g:5,  k:120, porUnidad:15, alias:["jamon"] },
  { nombre:"Café",                     p:0,  c:0,  g:0,  k:1,   ml:true, alias:["cafe"], medidas:{ taza:200 } },
];

/**
 * Bebidas sin fruta ni jugo, como RECETAS con ingredientes editables (lib/bebidas.js calcula los macros).
 * `BASE_BEBIDAS`: macros APROXIMADOS por 100 g o 100 ml de cada ingrediente (`u` = unidad en que se mide).
 */
export const BASE_BEBIDAS = {
  "Avena cruda":                 { u:"g",  p:10,  c:67.5, g:5,    k:382 },
  "Leche descremada":            { u:"ml", p:3.4, c:5,    g:0.1,  k:35 },
  "Agua":                        { u:"ml", p:0,   c:0,    g:0,    k:0 },
  "Jugo de limón":               { u:"ml", p:0.4, c:6.9,  g:0.2,  k:22 },
  "Café fuerte":                 { u:"ml", p:0.1, c:0,    g:0,    k:1 },
  "Té o infusión":               { u:"ml", p:0,   c:0.1,  g:0,    k:0 },
  "Quark":                       { u:"g",  p:12,  c:3.7,  g:0.25, k:66 },
  "Cacao en polvo sin azúcar":   { u:"g",  p:20,  c:58,   g:14,   k:230 },
  "Whey":                        { u:"g",  p:80,  c:6.7,  g:5,    k:400 },
  "Chicha morada sin azúcar":    { u:"ml", p:0,   c:2.5,  g:0,    k:10 },
  "Emoliente sin azúcar":        { u:"ml", p:0,   c:2,    g:0,    k:8 },
};

/** `favorita:true` = la preferida del usuario: va primera. `ingredientes[].cant` = cantidad de la receta base. */
export const BEBIDAS = [
  { label:"Bebida de avena con leche descremada", emoji:"🥣", favorita:true,
    ingredientes:[{ ing:"Avena cruda", cant:30 }, { ing:"Leche descremada", cant:125 }, { ing:"Agua", cant:125 }],
    preparacion:"Hervir 5 min y licuar. 30 g de avena ≈ ⅓ de taza." },
  { label:"Bebida de avena con agua", emoji:"🥣",
    ingredientes:[{ ing:"Avena cruda", cant:30 }, { ing:"Agua", cant:250 }],
    preparacion:"Hervir 5 min y licuar." },
  { label:"Leche descremada", emoji:"🥛",
    ingredientes:[{ ing:"Leche descremada", cant:250 }], preparacion:"Un vaso." },
  { label:"Café con leche descremada", emoji:"☕",
    ingredientes:[{ ing:"Leche descremada", cant:200 }, { ing:"Café fuerte", cant:50 }], preparacion:"Sin azúcar." },
  { label:"Batido de Quark con cacao y agua", emoji:"🍫",
    ingredientes:[{ ing:"Quark", cant:150 }, { ing:"Agua", cant:100 }, { ing:"Cacao en polvo sin azúcar", cant:5 }],
    preparacion:"Licuar con hielo; stevia al gusto. 5 g de cacao ≈ 1 cdta." },
  { label:"Whey con agua", emoji:"💪",
    ingredientes:[{ ing:"Whey", cant:30 }, { ing:"Agua", cant:250 }], preparacion:"1 scoop de 30 g." },
  { label:"Limonada sin azúcar", emoji:"🍋",
    ingredientes:[{ ing:"Jugo de limón", cant:60 }, { ing:"Agua", cant:200 }], preparacion:"60 ml ≈ 2 limones. Stevia al gusto." },
  { label:"Chicha morada sin azúcar", emoji:"🍇",
    ingredientes:[{ ing:"Chicha morada sin azúcar", cant:250 }], preparacion:"Hecha sin azúcar; endulzá con stevia." },
  { label:"Emoliente sin azúcar", emoji:"🌿",
    ingredientes:[{ ing:"Emoliente sin azúcar", cant:250 }], preparacion:"Sin azúcar; endulzá con stevia." },
  { label:"Té, infusión o café negro", emoji:"☕",
    ingredientes:[{ ing:"Té o infusión", cant:250 }], preparacion:"Sin azúcar." },
];

/** Pestañas de categoría que usan los selectores de ingredientes. */
export const CATEGORIAS = [
  { key:"proteina", label:"Proteína", emoji:"🍗", defecto:150 },
  { key:"carbo",    label:"Carbo",    emoji:"🍚", defecto:200 },
  { key:"verdura",  label:"Verdura",  emoji:"🥗", defecto:100 },
  { key:"grasa",    label:"Grasa",    emoji:"🫒", defecto:20 },
  { key:"bebida",   label:"Bebida",   emoji:"🥤", defecto:250 },
];

/** Partes del pollo para la calculadora "¿No tenés pechuga?". Por 100 g. */
export const PARTES_POLLO = [
  { label:"Pechuga sin piel",      emoji:"🍗", pPor100:23, gPor100:2,  kPor100:110 },
  { label:"Pierna sin hueso/piel", emoji:"🦵", pPor100:18, gPor100:9,  kPor100:155 },
  { label:"Muslo sin hueso/piel",  emoji:"🍖", pPor100:17, gPor100:11, kPor100:165 },
  { label:"Ala sin piel",          emoji:"🍗", pPor100:18, gPor100:8,  kPor100:145 },
  { label:"Pechuga con piel",      emoji:"🐔", pPor100:20, gPor100:9,  kPor100:165 },
  { label:"Pierna+muslo con piel", emoji:"🍖", pPor100:16, gPor100:15, kPor100:200 },
];

/** Complementos cuando a un plato le falta proteína. `ref` = label en INGREDIENTES_CAT. */
export const COMPLEMENTOS_PROT = [
  { label:"Huevo duro",    ref:"Huevo entero",        emoji:"🥚", nota:"Fácil de tener listo. 1 huevo ≈ 6g P." },
  { label:"Atún en lata",  ref:"Atún en lata (agua)", emoji:"🐟", nota:"Abrís la lata y listo. 80g ≈ 21g P." },
  { label:"Yogur Quark",   ref:"Yogur Quark",         emoji:"🥛", nota:"Postre proteico. 150g ≈ 18g P." },
  { label:"Pechuga extra", ref:"Pechuga de pollo",    emoji:"🍗", nota:"Pedí más del mismo pollo del plato." },
  { label:"Queso fresco",  ref:"Queso fresco",        emoji:"🧀", nota:"Rápido, sin cocción. 50g ≈ 9g P." },
];

/** Busca un ingrediente del catálogo por label exacto. */
export function ingredientePorLabel(label) {
  for (const lista of Object.values(INGREDIENTES_CAT)) {
    const f = lista.find((x) => x.label === label);
    if (f) return f;
  }
  return null;
}

/**
 * Sugerencias del tracker cuando falta un macro al final del día.
 * `por100` = macros por 100 g; `paso` = redondeo de la cantidad sugerida.
 * Con `porUnidad` la sugerencia se da en unidades (huevos).
 */
export const SUGERENCIAS_FALTANTES = {
  p: { umbral:5, titulo:"💪 Faltan {n}g de proteína — elegí uno:", items:[
    { emoji:"🍗", alimento:"Pechuga de pollo",   por100:{p:23,c:0,g:2},      paso:10, nota:"Agregar al plato principal o hervida aparte" },
    { emoji:"🥚", alimento:"Huevos sancochados", porUnidad:{p:6,c:0.5,g:5}, nombreUnidad:"huevos", nota:"Fácil y sin cocción extra" },
    { emoji:"🐟", alimento:"Atún en lata (agua)",por100:{p:26,c:0,g:1},      paso:5,  nota:"Abrís la lata y listo" },
    { emoji:"🥛", alimento:"Yogur Quark",        por100:{p:12,c:3.7,g:0.25}, paso:10, nota:"Como postre o merienda" },
  ]},
  c: { umbral:10, titulo:"⚡ Faltan {n}g de carbos — elegí uno:", items:[
    { emoji:"🍚", alimento:"Arroz blanco cocido", por100:{p:3,c:28,g:0},  paso:10, nota:"Agregar al almuerzo o cena" },
    { emoji:"🍠", alimento:"Camote cocido",       por100:{p:1,c:23,g:0},  paso:10, nota:"Cocido de la noche anterior" },
    { emoji:"🍌", alimento:"Plátano",             por100:{p:1,c:23,g:0},  paso:10, nota:"Rápido, sin cocción" },
    { emoji:"🥣", alimento:"Avena cruda",         por100:{p:11,c:54,g:5}, paso:10, nota:"80g avena cruda ≈ 44g C" },
  ]},
  g: { umbral:8, titulo:"🥑 Faltan {n}g de grasa — agregá uno:", items:[
    { emoji:"🥑", alimento:"Palta",               por100:{p:2,c:9,g:15},   paso:10, nota:"Perfecta en cualquier plato" },
    { emoji:"🥜", alimento:"Mantequilla de maní", por100:{p:25,c:20,g:50}, paso:5,  nota:"Agregar al batido o tostadas" },
    { emoji:"🫒", alimento:"Aceite de oliva",     por100:{p:0,c:0,g:100},  paso:5,  nota:"Rociar sobre ensalada o plato" },
  ]},
};
