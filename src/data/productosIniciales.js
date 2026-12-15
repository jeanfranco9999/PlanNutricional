// Productos propios de Jean (⭐ Mis productos), macros por 100 g. Se cargan UNA sola vez en un dispositivo nuevo
// (ver lib/respaldo.js → sembrarProductos). Después se editan/borran desde la app y no vuelven.
export const PRODUCTOS_INICIALES = [
  { nombre: "Pro Day Vainilla (Bebida Láctea)", p: 6, c: 6, g: 0, k: 53 },
  { nombre: "Mozarella light laive", p: 29, c: 2, g: 8, k: 195 },
  { nombre: "Cereal life protein", p: 19, c: 69, g: 3, k: 370 },
  { nombre: "Pan blanco", p: 9, c: 50, g: 3, k: 265 },
  { nombre: "Quark vainilla", p: 12, c: 1, g: 0, k: 54, porcion: { g: 100, cant: 1, unidad: "porción" } },
  { nombre: "Rapiditas cero", p: 8.9, c: 42.9, g: 1.8, k: 216, porcion: { g: 56, cant: 2, unidad: "piezas" } },
  { nombre: "Yogurt Griego sabor Natural deslactosado", p: 6, c: 7, g: 0, k: 53 },
  { nombre: "Muslo de pollo", p: 17, c: 0, g: 11, k: 165 },
  { nombre: "Leche descremada", p: 3, c: 5, g: 0, k: 34 },
  { nombre: "Mantequilla de maní", p: 25, c: 20, g: 50, k: 588 },
  { nombre: "Rapiditas", p: 7, c: 57, g: 9, k: 329 },
  { nombre: "Avena", p: 13, c: 67, g: 7, k: 389 },
  { nombre: "Chocochips", p: 8, c: 74, g: 5, k: 401 },
  { nombre: "Carne molida (res)", p: 17, c: 0, g: 14, k: 198 },
];
