// Peso diario: validación, tendencia (regresión lineal) y ajuste sugerido de las metas.
// Puro y testeado. El objetivo del plan es bajar grasa, así que el ritmo sano se mide como
// % del peso por semana (0.2 %–1 %).
import { sumarDias } from "./fechas.js";

export const MIN_KCAL = 1600;      // las metas no bajan de aquí por sugerencia automática
export const PASO_KCAL = 160;      // cambio por ajuste (conservador): 40 g de carbos
export const MIN_REGISTROS = 5;    // para estimar ritmo
export const MIN_DIAS = 10;        // …repartidos en al menos estos días
export const VENTANA_DIAS = 21;    // solo se mira lo más reciente
const RITMO_MIN = 0.2, RITMO_MAX = 1.0; // % del peso por semana

/** "85,4" / 85.4 → 85.4 (1 decimal) o null si no es un peso razonable (30–300 kg). */
export function validarPeso(x) {
  const n = Number(String(x ?? "").trim().replace(",", "."));
  return Number.isFinite(n) && n >= 30 && n <= 300 ? Math.round(n * 10) / 10 : null;
}

const diasEntre = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);

/** {fecha: kg} → [{fecha, kg}] ascendente, solo de [desde, hasta]. */
export function serieDePesos(pesos = {}, { desde = "0000-00-00", hasta = "9999-99-99" } = {}) {
  return Object.entries(pesos)
    .filter(([f, kg]) => f >= desde && f <= hasta && Number(kg) > 0)
    .map(([fecha, kg]) => ({ fecha, kg: Number(kg) }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Recta de mejor ajuste: { kgSemana (negativo = bajando), actual (kg estimado el último día), n, dias }. */
export function tendencia(serie) {
  const n = serie.length;
  if (n < 2) return null;
  const x = serie.map((s) => diasEntre(serie[0].fecha, s.fecha));
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = serie.reduce((a, s) => a + s.kg, 0) / n;
  const sxx = x.reduce((a, xi) => a + (xi - mx) ** 2, 0);
  if (sxx === 0) return null;
  const sxy = x.reduce((a, xi, i) => a + (xi - mx) * (serie[i].kg - my), 0);
  const pend = sxy / sxx;
  const actual = my + pend * (x[n - 1] - mx);
  return { kgSemana: Math.round(pend * 7 * 100) / 100, actual: Math.round(actual * 10) / 10, n, dias: x[n - 1] };
}

/** Promedio móvil exponencial para suavizar el gráfico (alpha 0.3). */
export function suavizada(serie, alpha = 0.3) {
  let prev = null;
  return serie.map((s) => { prev = prev === null ? s.kg : prev + alpha * (s.kg - prev); return { fecha: s.fecha, kg: Math.round(prev * 10) / 10 }; });
}

/** Ritmo reciente. `desde` = fecha del último ajuste (solo cuenta lo posterior). → { ok, n, dias, kgSemana, actual } */
export function ritmoSemanal(pesos, hoy, desde = "0000-00-00") {
  const ini = sumarDias(hoy, -(VENTANA_DIAS - 1));
  const serie = serieDePesos(pesos, { desde: desde > ini ? desde : ini, hasta: hoy });
  const t = tendencia(serie);
  if (!t) return { ok: false, n: serie.length, dias: 0, kgSemana: 0, actual: serie.at(-1)?.kg ?? null };
  return { ok: t.n >= MIN_REGISTROS && t.dias >= MIN_DIAS, ...t };
}

/** Sube/baja `deltaKcal` repartido en carbos (proteína y grasa quedan). → overrides completos { plan: { act: {p,c,g,k} } } */
export function ajustarMetas(efectivas, deltaKcal) {
  const dc = Math.sign(deltaKcal) * Math.round(Math.abs(deltaKcal) / 4 / 5) * 5;
  const out = {};
  for (const [plan, porAct] of Object.entries(efectivas)) {
    out[plan] = {};
    for (const [act, m] of Object.entries(porAct)) {
      const c = Math.max(50, m.c + dc);
      out[plan][act] = { p: m.p, c, g: m.g, k: m.k + (c - m.c) * 4 };
    }
  }
  return out;
}

/**
 * ¿Hay que tocar las metas? → { tipo: "datos"|"bien"|"lento"|"rapido"|"limite", pct, kgSemana, deltaKcal, texto }
 * pct = % del peso que baja por semana (negativo = subiendo).
 */
export function sugerirAjuste(ritmo, efectivas) {
  if (!ritmo.ok) {
    const faltan = Math.max(0, MIN_REGISTROS - ritmo.n);
    return { tipo: "datos", deltaKcal: 0, pct: 0, kgSemana: 0,
      texto: faltan > 0 ? `Registrá tu peso unos días más (te faltan ${faltan} registros) para ver tu ritmo.`
        : `Necesito registros repartidos en al menos ${MIN_DIAS} días para ver tu ritmo.` };
  }
  const bajaKg = -ritmo.kgSemana;
  const pct = Math.round((bajaKg / ritmo.actual) * 1000) / 10;
  const base = { pct, kgSemana: ritmo.kgSemana };
  const minK = Math.min(...Object.values(efectivas).flatMap((p) => Object.values(p).map((m) => m.k)));
  if (pct < RITMO_MIN) {
    if (minK - PASO_KCAL < MIN_KCAL) {
      return { ...base, tipo: "limite", deltaKcal: 0,
        texto: "Tu peso casi no baja, pero tus metas ya están cerca del mínimo. Antes de bajar más calorías, revisá que estés cumpliendo el plan y sumá actividad." };
    }
    return { ...base, tipo: "lento", deltaKcal: -PASO_KCAL,
      texto: `Tu peso ${pct <= 0 ? "no está bajando" : "baja muy despacio"}. Sugiero bajar ${PASO_KCAL} kcal por día (solo carbos).` };
  }
  if (pct > RITMO_MAX) {
    return { ...base, tipo: "rapido", deltaKcal: PASO_KCAL,
      texto: `Estás bajando rápido (más de ${RITMO_MAX} % por semana): puedes perder músculo. Sugiero subir ${PASO_KCAL} kcal por día (carbos).` };
  }
  return { ...base, tipo: "bien", deltaKcal: 0, texto: "Vas a buen ritmo. Mantené tus metas como están." };
}
