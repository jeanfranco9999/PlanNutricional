// Medidas del cuerpo (todas OPCIONALES) para distinguir grasa de músculo cuando la balanza no alcanza.
// Puro y testeado. Se guardan en localStorage `plannut_medidas`: { "2026-12-26": { cintura, cuello, brazo, pecho, muslo } } (cm).
// La grasa se estima con la fórmula de la Marina de EE. UU. (hombres): necesita cintura + cuello + altura; error típico ±3–4 %.

export const CAMPOS = [
  { k: "cintura", label: "Cintura", ayuda: "a la altura del ombligo, sin meter la panza", min: 40, max: 200 },
  { k: "cuello", label: "Cuello", ayuda: "justo debajo de la nuez", min: 20, max: 70 },
  { k: "brazo", label: "Brazo", ayuda: "bíceps flexionado, en lo más grueso", min: 15, max: 70 },
  { k: "pecho", label: "Pecho", ayuda: "a la altura de los pezones", min: 60, max: 200 },
  { k: "muslo", label: "Muslo", ayuda: "en lo más grueso, de pie", min: 30, max: 100 },
];

/** "84,5" → 84.5 (cm, 1 decimal) o null si está vacío o fuera de rango para ese campo. */
export function validarMedida(x, campo) {
  const c = CAMPOS.find((f) => f.k === campo);
  const n = Number(String(x ?? "").trim().replace(",", "."));
  return c && Number.isFinite(n) && n >= c.min && n <= c.max ? Math.round(n * 10) / 10 : null;
}

/** Deja solo los campos válidos; null si no queda ninguno (así se puede guardar con lo que tengas). */
export function limpiarRegistro(r = {}) {
  const out = {};
  for (const { k } of CAMPOS) { const v = validarMedida(r[k], k); if (v != null) out[k] = v; }
  return Object.keys(out).length ? out : null;
}

/** Altura del perfil ("1.78" m o "178" cm) → cm, o null. */
export function alturaCm(altura) {
  const n = Number(String(altura ?? "").replace(",", "."));
  if (!(n > 0)) return null;
  const cm = n < 3 ? n * 100 : n;
  return cm >= 120 && cm <= 230 ? cm : null;
}

/** % de grasa (Marina de EE. UU., hombres). Necesita cintura y cuello (cm) y la altura; si falta algo → null. */
export function grasaNavy({ cintura, cuello } = {}, altura) {
  const h = alturaCm(altura);
  if (!(cintura > 0) || !(cuello > 0) || !h || cintura <= cuello) return null;
  const pct = 495 / (1.0324 - 0.19077 * Math.log10(cintura - cuello) + 0.15456 * Math.log10(h)) - 450;
  return Number.isFinite(pct) ? Math.round(Math.min(60, Math.max(3, pct)) * 10) / 10 : null;
}

/** Peso → kg de grasa y de masa magra (músculo + huesos + agua + órganos). */
export function composicion(pesoKg, pct) {
  if (!(pesoKg > 0) || !(pct > 0)) return null;
  const grasaKg = Math.round(pesoKg * pct) / 100;
  return { grasaKg, magraKg: Math.round((pesoKg - grasaKg) * 10) / 10 };
}

const dias = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);

/** Peso registrado el día de la medida o el más cercano dentro de ±`margen` días. */
export function pesoCercano(pesos = {}, fecha, margen = 4) {
  let mejor = null;
  for (const [f, kg] of Object.entries(pesos)) {
    const d = Math.abs(dias(f, fecha));
    if (Number(kg) > 0 && d <= margen && (!mejor || d < mejor.d)) mejor = { d, kg: Number(kg) };
  }
  return mejor ? mejor.kg : null;
}

/** Registros ordenados con peso cercano, % de grasa y composición cuando se puede calcular. */
export function puntos(medidas = {}, pesos = {}, altura) {
  return Object.entries(medidas)
    .map(([fecha, r]) => ({ fecha, ...r }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map((p) => {
      const kg = pesoCercano(pesos, p.fecha);
      const pct = grasaNavy(p, altura);
      return { ...p, kg, pct, comp: kg && pct ? composicion(kg, pct) : null };
    });
}

const MIN_DIAS = 14;   // dos medidas tienen que estar separadas al menos 2 semanas para sacar conclusiones
const UMBRAL_CM = 1;   // menos que esto es error de medición

/**
 * Lectura de la evolución: compara la primera y la última medida (de cada campo, aunque no estén todas).
 * → { ok, cambios: {campo: Δcm}, kgPeso, texto } . `ok` = hay datos suficientes para concluir.
 */
export function lectura(pts) {
  const cambios = {};
  let desde = null, hasta = null;
  for (const { k } of CAMPOS) {
    const con = pts.filter((p) => p[k] > 0);
    if (con.length >= 2 && dias(con[0].fecha, con.at(-1).fecha) >= MIN_DIAS) {
      cambios[k] = Math.round((con.at(-1)[k] - con[0][k]) * 10) / 10;
      desde = !desde || con[0].fecha < desde ? con[0].fecha : desde;
      hasta = !hasta || con.at(-1).fecha > hasta ? con.at(-1).fecha : hasta;
    }
  }
  if (!Object.keys(cambios).length) {
    return { ok: false, cambios, kgPeso: null, texto: "Cuando tengas dos medidas separadas por 2 semanas o más, te digo qué está pasando. Con una sola cinta métrica ya alcanza." };
  }
  const a = pts.find((p) => p.fecha === desde)?.kg, b = pts.find((p) => p.fecha === hasta)?.kg;
  const kgPeso = a && b ? Math.round((b - a) * 10) / 10 : null;
  const cin = cambios.cintura;
  const musculo = ["brazo", "pecho", "muslo"].filter((k) => cambios[k] >= UMBRAL_CM);
  const partes = [];
  if (cin != null) {
    const sube = kgPeso != null && kgPeso > 0.3, baja = kgPeso != null && kgPeso < -0.3;
    if (cin <= -UMBRAL_CM) partes.push(sube || (kgPeso != null && !baja) ? "La cintura bajó aunque el peso no: eso suele ser grasa que se pierde y músculo que se gana." : "La cintura bajó: estás perdiendo grasa.");
    else if (cin >= UMBRAL_CM) partes.push(sube ? "La cintura y el peso subieron: puede ser grasa. Revisá que no te estés pasando de calorías." : "La cintura subió: puede ser grasa o hinchazón. Mirala una semana más.");
    else partes.push(sube ? "El peso subió y la cintura sigue igual: lo más probable es músculo o agua, no grasa." : "La cintura sigue igual.");
  }
  if (musculo.length) partes.push(`${musculo.map((k) => CAMPOS.find((c) => c.k === k).label.toLowerCase()).join(", ")} ${musculo.length > 1 ? "crecieron" : "creció"} (≥ 1 cm): señal de músculo.`);
  if (!partes.length) partes.push("Los cambios son menores a 1 cm: puede ser error de medición. Seguí midiendo.");
  return { ok: true, cambios, kgPeso, texto: partes.join(" ") };
}
