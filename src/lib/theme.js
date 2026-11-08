// Paleta de la app. Los mismos valores están como variables CSS en styles.css
// (--green, --blue, --orange, --yellow); si cambiás uno, cambiá ambos.

/** Verde — proteína, estados OK. */
export const V = "#9dbc6e";
/** Naranja — grasa, acentos. */
export const N = "#e07a50";
/** Amarillo — calorías, advertencias. */
export const A = "#efc043";
/** Azul — carbohidratos. */
export const Z = "#5f9fd4";

export const ROJO = "#e05050";
export const LILA = "#c09dc0";

/** Color de cada macro, indexado por su clave corta. */
export const COLOR_MACRO = { p: V, c: Z, g: N, k: A };

/** "#9dbc6e" + 0.15 → "rgba(157,188,110,0.15)" */
export function alpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
