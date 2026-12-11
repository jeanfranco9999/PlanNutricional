// "¿Qué como hoy?": recomienda, para cada comida pendiente, la opción del plan que mejor encaja con
// lo que te queda del día (proteína, carbos, grasa y kcal, según gym/descanso) y que sueles elegir
// según tu historial, más los extras que sueles agregar en esa comida. Puro y testeado.
import { sumar } from "./macros.js";
import { idComida, opcionesDe, nombreCorto, horaCorta, nombreDeClave } from "./comidas.js";

const redondear = (n) => Math.round(n);
const MIN_HISTORIAL = 3; // con menos comidas cerradas no hablamos de "lo que solés elegir"

/**
 * Qué opciones elegiste y qué extras agregaste en cada comida, según los días guardados.
 * → { opciones: { "A:c3": { Pollo: 8, Huevo: 2 } }, extras: { "A:c3": { Palta: { veces, nombre, vals } } } }
 * Una comida cerrada sin elección explícita cuenta como la primera opción (la que se muestra por defecto).
 */
export function historialDeUso(dias, planes) {
  const opciones = {}, extras = {};
  const porId = {};
  for (const [modo, plan] of Object.entries(planes)) for (const c of plan.comidas) porId[idComida(modo, c)] = c;
  for (const fecha of Object.keys(dias || {}).sort()) {
    const reg = dias[fecha];
    for (const [id, hecha] of Object.entries(reg.hechas || {})) {
      const c = porId[id];
      if (!hecha || !c || (reg.omitidas || []).includes(id)) continue;
      const labels = reg.eleccion?.[id]?.length ? reg.eleccion[id] : [c.opciones[0].label];
      for (const l of labels) { opciones[id] ||= {}; opciones[id][l] = (opciones[id][l] || 0) + 1; }
    }
    for (const e of reg.extras || []) {
      if (!reg.checked?.[e.key] || (reg.omitidas || []).includes(e.key.split("::")[0])) continue;
      const id = e.key.split("::")[0], nom = nombreDeClave(e.key);
      extras[id] ||= {};
      const x = extras[id][nom] || { veces: 0 };
      extras[id][nom] = { veces: x.veces + 1, nombre: e.nombre, vals: e.vals }; // queda el más reciente
    }
  }
  return { opciones, extras };
}

/** Desajuste entre una opción y lo que te toca: pasarse de carbos/grasa/kcal pesa más que quedarse corto; de proteína, menos. */
function desajuste(m, objetivo) {
  const pesos = { p: 2, c: 1, g: 1, k: 1 };
  let total = 0;
  for (const k of ["p", "c", "g", "k"]) {
    const piso = k === "k" ? 120 : k === "p" ? 20 : 25;
    const dif = m[k] - objetivo[k];
    const factor = dif > 0 ? (k === "p" ? 0.5 : 1.3) : 1;
    total += pesos[k] * factor * Math.abs(dif) / Math.max(objetivo[k], piso);
  }
  return total;
}

/**
 * Recomendación para cada comida pendiente (no cerrada ni omitida) del día.
 * dia = { act, hechas, omitidas, misPlatos }, meta/consumed = macros del día, uso = historialDeUso().
 * → [{ i, id, nombre, hora, objetivo, opciones: [{ label, emoji, macros, veces, total, solesElegirla }], extras: [{ nombre, veces, vals }] }]
 */
export function recomendarDia({ comidas, modo, dia, meta, consumed, uso }) {
  const pendientes = comidas.map((c, i) => ({ c, i, id: idComida(modo, c) }))
    .filter(({ id }) => !dia.hechas?.[id] && !(dia.omitidas || []).includes(id));
  if (!pendientes.length) return [];

  const restante = Object.fromEntries(["p", "c", "g", "k"].map((k) => [k, Math.max(0, (meta[k] || 0) - (consumed[k] || 0))]));
  const tamano = pendientes.map(({ c }) => {
    const ks = opcionesDe(c, dia.misPlatos, dia.act).map((o) => sumar([...o.plato, ...(o.batido || [])]).k);
    return ks.reduce((a, b) => a + b, 0) / (ks.length || 1);
  });
  const sumaTam = tamano.reduce((a, b) => a + b, 0) || 1;

  return pendientes.map(({ c, i, id }, n) => {
    const parte = tamano[n] / sumaTam;
    const objetivo = Object.fromEntries(Object.entries(restante).map(([k, v]) => [k, redondear(v * parte)]));
    const veces = uso?.opciones?.[id] || {};
    const total = Object.values(veces).reduce((a, b) => a + b, 0);
    const puntuadas = opcionesDe(c, dia.misPlatos, dia.act).map((o) => {
      const macros = Object.fromEntries(Object.entries(sumar([...o.plato, ...(o.batido || [])])).map(([k, v]) => [k, redondear(v)]));
      const v = veces[o.label] || 0;
      const frac = total >= MIN_HISTORIAL ? v / total : 0;
      const puntaje = desajuste(macros, objetivo) - frac + (o.tipo === "warn" ? 0.3 : 0);
      return { label: o.label, emoji: o.emoji, macros, veces: v, total, solesElegirla: frac >= 0.4, puntaje };
    }).sort((a, b) => a.puntaje - b.puntaje).slice(0, 2);

    const top = puntuadas[0];
    const extras = Object.values(uso?.extras?.[id] || {})
      .filter((e) => e.veces >= 2 && top && top.macros.k + (e.vals?.k || 0) <= objetivo.k * 1.15)
      .sort((a, b) => b.veces - a.veces).slice(0, 2)
      .map(({ nombre, veces, vals }) => ({ nombre, veces, vals }));

    return { i, id, nombre: nombreCorto(c), hora: horaCorta(c), objetivo, opciones: puntuadas.map(({ puntaje, ...o }) => o), extras };
  });
}

/**
 * Bebidas para tomar (sin jugo) según lo que te queda del día. `bebidas` = INGREDIENTES_CAT.bebida
 * (macros por 100 ml, `porUnidad` ml por vaso). Si te falta proteína, primero las de más proteína por kcal;
 * si te quedan pocas kcal, solo las livianas. Tu favorita (`favorita`) va primera y siempre hay una opción casi sin calorías.
 * → [{ label, emoji, favorita, receta, macros (por vaso), nombreUnidad }] máx. `n`.
 */
export function recomendarBebidas(bebidas, restante, n = 4) {
  const porVaso = (b) => {
    const f = b.porUnidad / 100;
    return { p: Math.round(b.p * f * 10) / 10, c: Math.round(b.c * f * 10) / 10, g: Math.round(b.g * f * 10) / 10, k: Math.round(b.k * f) };
  };
  const lista = bebidas.map((b) => ({ label: b.label, emoji: b.emoji, nombreUnidad: b.nombreUnidad || "vaso", favorita: !!b.favorita, receta: b.receta || "", macros: porVaso(b) }));
  const tope = Math.max(60, (restante.k || 0) * 0.2);
  const liviana = lista.filter((b) => b.macros.k <= 15).sort((a, b) => a.macros.k - b.macros.k)[0];
  const proteica = (restante.p || 0) > 15;
  const caben = lista.filter((b) => b.macros.k <= tope && b.macros.k > 15)
    .sort((a, b) => proteica
      ? b.macros.p / b.macros.k - a.macros.p / a.macros.k
      : a.macros.k - b.macros.k);
  // La favorita va siempre primera (aunque no sea la que mejor encaja), luego las que más convienen y la liviana.
  const fav = lista.find((b) => b.favorita);
  const resto = caben.filter((b) => b !== fav);
  const base = resto.slice(0, n - (liviana ? 1 : 0) - (fav ? 1 : 0));
  return [...(fav ? [fav] : []), ...base, ...(liviana && liviana !== fav ? [liviana] : [])];
}
