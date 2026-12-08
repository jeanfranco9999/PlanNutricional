// Fechas en hora LOCAL (no UTC): el día cambia a la medianoche del usuario.

/** Date → "2026-11-08" */
export function fechaISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "2026-11-08" → "dom 8 nov" */
export function fechaCorta(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-PE", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
}

/** "2026-11-08" + n días → "2026-11-09" (n puede ser negativo). */
export function sumarDias(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  return fechaISO(new Date(y, m - 1, d + n));
}

/** "Hoy", "Ayer" o "Lun 7 dic" relativo a `hoy`. */
export function etiquetaDia(iso, hoy) {
  if (iso === hoy) return "Hoy";
  if (iso === sumarDias(hoy, -1)) return "Ayer";
  const t = fechaCorta(iso);
  return t.charAt(0).toUpperCase() + t.slice(1);
}
