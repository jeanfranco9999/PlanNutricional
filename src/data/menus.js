// Despensa de Jean y plantillas de menús (SOLO datos). Macros por 100 g.
// lib/menus.js ajusta las cantidades de cada plantilla para que cierre los macros de la comida.
// `und`: se cuenta por unidades de `gUnidad` gramos; `uno`/`varios` = cómo se dice ("1 huevo", "4 huevos").

export const DESPENSA = {
  huevo:    { nombre: "Huevo entero", emoji: "🥚", p: 10, c: 0.8, g: 8.3, k: 123, und: true, gUnidad: 60, uno: "huevo", varios: "huevos" },
  pollo:    { nombre: "Pechuga de pollo", emoji: "🍗", p: 23, c: 0, g: 2, k: 110, etiqueta: "pechuga de pollo" },
  res:      { nombre: "Carne de res", emoji: "🥩", p: 20, c: 0, g: 8, k: 150, etiqueta: "carne de res" },
  pescado:  { nombre: "Pescado (jurel/bonito)", emoji: "🐠", p: 20, c: 0, g: 4, k: 115, etiqueta: "pescado" },
  atun:     { nombre: "Atún en lata (agua)", emoji: "🐟", p: 26, c: 0, g: 1, k: 116, und: true, gUnidad: 140, uno: "lata de atún", varios: "latas de atún" },
  arroz:    { nombre: "Arroz cocido", emoji: "🍚", p: 3, c: 28, g: 0, k: 130, etiqueta: "arroz cocido" },
  camote:   { nombre: "Camote cocido", emoji: "🍠", p: 1, c: 23, g: 0, k: 90, etiqueta: "camote cocido" },
  papa:     { nombre: "Papa amarilla", emoji: "🥔", p: 2, c: 18, g: 0, k: 80, etiqueta: "papa cocida" },
  fideos:   { nombre: "Fideos cocidos", emoji: "🍝", p: 4, c: 28, g: 1, k: 131, etiqueta: "fideos cocidos" },
  rapiditas:{ nombre: "Rapiditas cero", emoji: "🫓", p: 8.9, c: 42.9, g: 1.8, k: 216, und: true, gUnidad: 28, uno: "rapidita", varios: "rapiditas" },
  pan:      { nombre: "Pan integral", emoji: "🍞", p: 8, c: 42, g: 3, k: 220, und: true, gUnidad: 30, uno: "rebanada de pan integral", varios: "rebanadas de pan integral" },
  quark:    { nombre: "Quark natural", emoji: "🥛", p: 11.8, c: 1.1, g: 0.3, k: 54, etiqueta: "Quark natural" },
  yoleit:   { nombre: "Yogur griego Yoleit", emoji: "🥛", p: 6.3, c: 6.6, g: 0, k: 53, etiqueta: "Yoleit natural" },
  yoleitA:  { nombre: "Yogur griego Yoleit arándanos", emoji: "🫐", p: 6.1, c: 8.3, g: 0, k: 59, etiqueta: "Yoleit de arándanos" },
  platano:  { nombre: "Plátano", emoji: "🍌", p: 1, c: 23, g: 0, k: 89, und: true, gUnidad: 120, uno: "plátano", varios: "plátanos" },
  manzana:  { nombre: "Manzana", emoji: "🍎", p: 0.3, c: 14, g: 0.2, k: 52, und: true, gUnidad: 180, uno: "manzana", varios: "manzanas" },
  arandanos:{ nombre: "Arándanos", emoji: "🫐", p: 0.7, c: 14, g: 0.3, k: 57, etiqueta: "arándanos" },
  sandia:   { nombre: "Sandía", emoji: "🍉", p: 0.6, c: 7.6, g: 0.2, k: 30, etiqueta: "sandía" },
  pasas:    { nombre: "Pasas", emoji: "🍇", p: 3, c: 79, g: 0.5, k: 299, etiqueta: "pasas" },
  avena:    { nombre: "Avena", emoji: "🌾", p: 13, c: 67, g: 7, k: 389, etiqueta: "avena" },
  chia:     { nombre: "Chía", emoji: "🌱", p: 17, c: 42, g: 31, k: 486, etiqueta: "chía" },
  cacao:    { nombre: "Cacao en polvo sin azúcar", emoji: "🍫", p: 20, c: 58, g: 14, k: 230, etiqueta: "cacao en polvo" },
  palta:    { nombre: "Palta", emoji: "🥑", p: 2, c: 9, g: 15, k: 160, etiqueta: "palta" },
  leche:    { nombre: "Leche descremada", emoji: "🥛", p: 3.4, c: 5, g: 0.1, k: 35, ml: true, etiqueta: "leche descremada" },
  molida:   { nombre: "Carne molida (res)", emoji: "🍔", p: 17, c: 0, g: 14, k: 198, etiqueta: "carne molida (hamburguesa)" },
  queso:    { nombre: "Mozarella light laive", emoji: "🧀", p: 29, c: 2, g: 8, k: 195, etiqueta: "queso Laive light sin lactosa" },
  ensalada: { nombre: "Ensalada mixta", emoji: "🥗", p: 1, c: 3, g: 0, k: 20, etiqueta: "ensalada" },
};

const r = (a, b, s) => { const o = []; for (let x = a; x <= b + 1e-9; x += s) o.push(Math.round(x * 100) / 100); return o; };

/** Bebida libre cuando el menú no lleva jugo. */
export const BEBIDA_LIBRE = "💧 Agua, limonada sin azúcar, té o gaseosa zero (0 kcal)";

/**
 * Plantillas. `tipos`: en qué comidas salen. Slots: [comida, grupo, pasos]; `fijo` = cantidad fija (g) que no se ajusta.
 * grupo "plato" = lo que se come; "jugo" = lo que se licúa (con agua y hielo, endulzá con stevia si querés).
 */
export const PLANTILLAS = [
  // ── Desayuno ──
  { id: "d-huevos-arroz-jugo", tipos: ["desayuno"], titulo: "Huevos, arroz y jugo de Quark", emojis: "🥚🍚🥛",
    slots: [["huevo", "plato", r(2, 6, 1)], ["arroz", "plato", r(75, 250, 25)], ["quark", "jugo", r(100, 250, 25)], ["platano", "jugo", [1, 2]], ["avena", "jugo", [0, 20, 30, 40]]] },
  { id: "d-rapiditas-yoleit", tipos: ["desayuno"], titulo: "Rapiditas con huevos y jugo de Yoleit", emojis: "🫓🥚🫐",
    slots: [["rapiditas", "plato", [2, 4, 6, 8]], ["huevo", "plato", r(2, 5, 1)], ["yoleitA", "jugo", r(150, 300, 50)], ["platano", "jugo", [0, 1]], ["chia", "jugo", [0, 5, 10]]] },
  { id: "d-pollo-camote-jugo", tipos: ["desayuno"], titulo: "Pollo, camote y jugo de manzana", emojis: "🍗🍠🍎",
    slots: [["pollo", "plato", r(80, 220, 20)], ["camote", "plato", r(100, 300, 50)], ["quark", "jugo", r(100, 200, 25)], ["manzana", "jugo", [1]], ["pasas", "jugo", [0, 15, 30]]] },
  { id: "d-todo-plato", tipos: ["desayuno"], titulo: "Todo en el plato (sin jugo)", emojis: "🥚🍚🥑",
    slots: [["huevo", "plato", r(3, 8, 1)], ["arroz", "plato", r(100, 300, 25)], ["palta", "plato", [0, 50, 75, 100]]], libre: true },
  // ── Desayuno que llena (hamburguesa / pollo con rapiditas y huevos + jugo) ──
  { id: "d-hamburguesa-rapiditas-jugo", tipos: ["desayuno"], titulo: "Hamburguesa con rapiditas, huevos y jugo", emojis: "🍔🫓🥚🥛", llena: true,
    slots: [["molida", "plato", [150]], ["rapiditas", "plato", [2, 4, 6]], ["huevo", "plato", [0, 1, 2, 3]], ["queso", "plato", [0, 20, 30]], ["ensalada", "plato", [150]],
      ["quark", "jugo", [0, 100, 150, 200]], ["platano", "jugo", [0, 1]], ["avena", "jugo", [0, 20, 30]]] },
  { id: "d-hamburguesa-huevos", tipos: ["desayuno"], titulo: "Hamburguesa con rapiditas, 2–3 huevos y licuado de avena", emojis: "🍔🫓🥚", llena: true,
    slots: [["molida", "plato", [150]], ["rapiditas", "plato", [2, 4, 6, 8]], ["huevo", "plato", [2, 3]], ["queso", "plato", [0, 20, 30]], ["ensalada", "plato", [150]], ["leche", "jugo", [150, 200, 250]], ["platano", "jugo", [0, 1]], ["avena", "jugo", [0, 20, 30]]] },
  { id: "d-pollo-rapiditas-huevos", tipos: ["desayuno"], titulo: "Pollo con rapiditas y huevos (con agua)", emojis: "🍗🫓🥚", llena: true,
    slots: [["pollo", "plato", r(100, 200, 25)], ["rapiditas", "plato", [2, 4, 6, 8]], ["huevo", "plato", [2, 3, 4]], ["queso", "plato", [0, 20, 30]], ["ensalada", "plato", [150]]], libre: true },
  // ── Snack (solo comida) ──
  { id: "s-atun-pan", tipos: ["snack"], titulo: "Atún con pan integral", emojis: "🐟🍞",
    slots: [["atun", "plato", [0.5, 1, 1.5, 2]], ["pan", "plato", [2, 3, 4, 5, 6]], ["palta", "plato", [0, 30, 50]]], libre: true },
  { id: "s-huevos-rapiditas", tipos: ["snack"], titulo: "Huevos con rapiditas", emojis: "🥚🫓",
    slots: [["huevo", "plato", r(2, 5, 1)], ["rapiditas", "plato", [2, 4, 6]]], libre: true },
  { id: "s-bowl-quark", tipos: ["snack"], titulo: "Bowl de Quark con arándanos", emojis: "🥛🫐🌾",
    slots: [["quark", "plato", r(150, 300, 25)], ["arandanos", "plato", [50, 100, 150]], ["avena", "plato", [0, 20, 30]], ["pasas", "plato", [0, 10, 20]], ["cacao", "plato", [0, 5]]], libre: true },
  { id: "s-pollo-camote", tipos: ["snack"], titulo: "Pollo con camote", emojis: "🍗🍠",
    slots: [["pollo", "plato", r(80, 160, 20)], ["camote", "plato", r(100, 250, 50)]], libre: true },
  // ── Almuerzo ──
  { id: "a-pollo-arroz-jugo", tipos: ["almuerzo"], titulo: "Pollo, arroz y jugo de Yoleit", emojis: "🍗🍚🥗🥛",
    slots: [["pollo", "plato", r(100, 250, 25)], ["arroz", "plato", r(100, 300, 25)], ["ensalada", "plato", [120]], ["yoleit", "jugo", r(150, 250, 50)], ["platano", "jugo", [0, 1]]] },
  { id: "a-pollo-papa", tipos: ["almuerzo"], titulo: "Pollo, papa y ensalada (con agua)", emojis: "🍗🥔🥗",
    slots: [["pollo", "plato", r(100, 250, 25)], ["papa", "plato", r(150, 400, 50)], ["ensalada", "plato", [120]], ["palta", "plato", [0, 50, 75]]], libre: true },
  { id: "a-pescado-arroz", tipos: ["almuerzo"], titulo: "Pescado, arroz y palta", emojis: "🐠🍚🥑",
    slots: [["pescado", "plato", r(120, 250, 25)], ["arroz", "plato", r(100, 300, 25)], ["ensalada", "plato", [120]], ["palta", "plato", [0, 50, 75]]], libre: true },
  { id: "a-res-fideos-jugo", tipos: ["almuerzo"], titulo: "Carne, fideos y jugo de Quark", emojis: "🥩🍝🥛",
    slots: [["res", "plato", r(100, 200, 25)], ["fideos", "plato", r(100, 300, 25)], ["quark", "jugo", [100, 150, 200]], ["arandanos", "jugo", [0, 50, 100]]] },
  { id: "a-huevos-arroz", tipos: ["almuerzo"], titulo: "Huevos, arroz y ensalada", emojis: "🥚🍚🥗",
    slots: [["huevo", "plato", r(3, 7, 1)], ["arroz", "plato", r(100, 300, 25)], ["ensalada", "plato", [120]], ["palta", "plato", [0, 50]]], libre: true },
  { id: "a-hamburguesa-arroz", tipos: ["almuerzo"], titulo: "Hamburguesa con arroz, queso y ensalada grande", emojis: "🍔🍚🧀🥗", llena: true,
    slots: [["molida", "plato", [150]], ["arroz", "plato", r(100, 300, 25)], ["queso", "plato", [0, 20, 30]], ["huevo", "plato", [0, 1, 2]], ["ensalada", "plato", [200]], ["quark", "jugo", [0, 100, 150, 200]]] },
  { id: "a-pollo-arroz-llena", tipos: ["almuerzo"], titulo: "Pollo con arroz, ensalada grande y jugo", emojis: "🍗🍚🥗🥛", llena: true,
    slots: [["pollo", "plato", r(100, 250, 25)], ["arroz", "plato", r(100, 300, 25)], ["ensalada", "plato", [250]], ["quark", "jugo", [100, 150, 200]], ["manzana", "jugo", [0, 1]]] },
  // ── Cena (post-entreno) ──
  { id: "c-pollo-camote", tipos: ["cena"], titulo: "Pollo, camote y ensalada", emojis: "🍗🍠🥗",
    slots: [["pollo", "plato", r(100, 220, 20)], ["camote", "plato", r(100, 300, 50)], ["ensalada", "plato", [120]]], libre: true },
  { id: "c-atun-papa", tipos: ["cena"], titulo: "Atún, papa y ensalada", emojis: "🐟🥔🥗",
    slots: [["atun", "plato", [1, 1.5, 2]], ["papa", "plato", r(150, 350, 50)], ["ensalada", "plato", [120]], ["palta", "plato", [0, 50]]], libre: true },
  { id: "c-huevos-arroz", tipos: ["cena"], titulo: "Huevos con arroz", emojis: "🥚🍚",
    slots: [["huevo", "plato", r(3, 6, 1)], ["arroz", "plato", r(75, 225, 25)], ["ensalada", "plato", [120]]], libre: true },
  { id: "c-pollo-arroz-llena", tipos: ["cena"], titulo: "Pollo con arroz y ensalada grande", emojis: "🍗🍚🥗", llena: true,
    slots: [["pollo", "plato", r(100, 250, 25)], ["arroz", "plato", r(75, 250, 25)], ["ensalada", "plato", [250]], ["quark", "jugo", [0, 100, 150]]] },
  { id: "c-tazon-quark", tipos: ["cena"], titulo: "Tazón de Quark con avena (pre-sueño)", emojis: "🥛🌾🫐",
    slots: [["quark", "plato", r(200, 350, 25)], ["avena", "plato", [0, 20, 30, 40]], ["arandanos", "plato", [50, 100, 150]], ["cacao", "plato", [0, 5, 10]], ["chia", "plato", [0, 5, 10]]], libre: true },
  { id: "c-pollo-arroz-jugo", tipos: ["cena"], titulo: "Pollo, arroz y jugo de Quark", emojis: "🍗🍚🥛",
    slots: [["pollo", "plato", r(100, 220, 20)], ["arroz", "plato", r(75, 250, 25)], ["quark", "jugo", [100, 150, 200]], ["platano", "jugo", [0, 1]]] },
];
