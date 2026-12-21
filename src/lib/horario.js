// Cambiar el tipo de día SIN perder lo que ya comiste (puro, testeado).
//
//  · Gym ↔ Descanso: las filas del plan cambian de cantidad (descanso = mitad de arroz, camote…).
//    Lo ya marcado guarda la cantidad que comiste: congelarCantidades() la fija en `cantidades`
//    para que la fila siga mostrando lo que comiste (y no la cantidad del otro tipo de día).
//  · Día normal ↔ Día tardío (plan A ↔ B): cambiarHorario() pasa lo registrado a la comida
//    equivalente del otro plan (mismo nombre → desayuno ↔ desayuno → la más cercana en hora).
//    Si la opción y el ingrediente existen allá, sigue marcado como fila del plan con la misma
//    cantidad; si no, pasa como extra de esa comida (nombre con cantidad y los mismos macros).
import { idComida, opcionesDe, minutosInicio } from "./comidas.js";
import { parseCantidad, perteneceA } from "./macros.js";
import { agregarOSumar } from "./extras.js";

/** Filas de las opciones de una comida con sus claves: [{ id, label, seccion, r, key, keyCant }]. */
export function filasDeComida(modo, c, misPlatos, act) {
  const id = idComida(modo, c);
  return opcionesDe(c, misPlatos, act).flatMap((op) => {
    const secciones = [["plato", op.plato || []], ...(op.batido ? [["batido", op.batido]] : [])];
    return secciones.flatMap(([seccion, rows]) => rows.map((r) => {
      const base = `${id}-${op.label}-${seccion}`;
      return { id, label: op.label, seccion, r, key: `${base}::${r.ing}`, keyCant: `${base}__${r.ing}` };
    }));
  });
}

const vacio = (v) => v === undefined || v === null || v === "";

/**
 * Fija en `cantidades` la cantidad de cada fila MARCADA que no tenga una cantidad editada,
 * con la cantidad del plan para el tipo de día `act` (el de cuando se marcó).
 * → cantidades nuevas (mismo objeto si no hay nada que fijar).
 */
export function congelarCantidades(reg, comidas, misPlatos, act) {
  const cantidades = { ...(reg.cantidades || {}) };
  let cambio = false;
  for (const c of comidas) {
    for (const f of filasDeComida(reg.modo, c, misPlatos, act)) {
      if (!reg.checked?.[f.key] || !vacio(cantidades[f.keyCant])) continue;
      const { valor } = parseCantidad(f.r.cant);
      if (valor > 0) { cantidades[f.keyCant] = valor; cambio = true; }
    }
  }
  return cambio ? cantidades : reg.cantidades || {};
}

/** Pasa de un tipo de actividad a otro (gym/rest) manteniendo lo comido. → campos a cambiar. */
export function cambiarActividad(reg, comidas, misPlatos, act) {
  if (reg.act === act) return {};
  return { act, cantidades: congelarCantidades(reg, comidas, misPlatos, reg.act) };
}

/** Comida de `destino` que corresponde a `c`: mismo nombre → desayuno ↔ desayuno → la más cercana en hora (empate: la más tarde). */
export function comidaEquivalente(c, destino) {
  const mismo = destino.find((d) => d.nombre === c.nombre);
  if (mismo) return mismo;
  if (c.esDesayuno) { const d = destino.find((x) => x.esDesayuno); if (d) return d; }
  const t = minutosInicio(c.hora) ?? 0;
  let mejor = destino[0], dist = Infinity;
  for (const d of destino) {
    const x = Math.abs((minutosInicio(d.hora) ?? 0) - t);
    if (x <= dist) { mejor = d; dist = x; }
  }
  return mejor;
}

const nombreConCantidad = (ing, valor, unidad) => `${ing} (${String(valor).replace(".", ",")}${unidad === "und" ? " und" : unidad})`;

/**
 * Pasa el registro del día del plan `desde` al plan `hasta` ({ id, comidas }).
 * → registro nuevo (con `modo` = hasta.id). No se pierde nada: lo que no tiene lugar como
 * fila del plan pasa como extra de la comida equivalente.
 */
export function cambiarHorario(reg, desde, hasta, misPlatos = {}) {
  if (!desde || !hasta || desde.id === hasta.id) return { ...reg, modo: hasta?.id ?? reg.modo };
  const act = reg.act || "gym";
  const cantOrig = congelarCantidades({ ...reg, modo: desde.id }, desde.comidas, misPlatos, act);
  const nuevo = { checked: {}, macros: {}, extras: [], cantidades: {}, eleccion: {}, hechas: {}, omitidas: [] };

  // Lo que no es de este plan (no debería haber) se deja tal cual.
  const ajeno = (k) => !k.startsWith(desde.id + ":");
  for (const k of Object.keys(reg.checked || {})) if (ajeno(k)) { nuevo.checked[k] = reg.checked[k]; if (reg.macros?.[k]) nuevo.macros[k] = reg.macros[k]; }
  for (const k of Object.keys(cantOrig)) if (ajeno(k)) nuevo.cantidades[k] = cantOrig[k];
  for (const e of reg.extras || []) if (ajeno(e.key)) nuevo.extras.push(e);

  const destinoDe = new Map(desde.comidas.map((c) => [c, comidaEquivalente(c, hasta.comidas)]));
  const omitidasOrig = new Set(reg.omitidas || []);
  const fuentesPorDestino = new Map();

  // Si varias comidas caen en la misma (el snack en el almuerzo), la "principal" es la del mismo
  // nombre (o la única): solo ella pasa como filas del plan y define la opción elegida; el resto, como extras.
  const principalDe = new Map();
  for (const d of hasta.comidas) {
    const fuentes = desde.comidas.filter((c) => destinoDe.get(c) === d);
    principalDe.set(d, fuentes.length === 1 ? fuentes[0] : fuentes.find((c) => c.nombre === d.nombre) || null);
  }

  for (const c of desde.comidas) {
    const idO = idComida(desde.id, c);
    const d = destinoDe.get(c);
    const principal = principalDe.get(d) === c;
    const idD = idComida(hasta.id, d);
    fuentesPorDestino.set(idD, [...(fuentesPorDestino.get(idD) || []), idO]);

    const filasO = filasDeComida(desde.id, c, misPlatos, act);
    const filasD = new Map(filasDeComida(hasta.id, d, misPlatos, act).map((f) => [`${f.label}|${f.seccion}|${f.r.ing}`, f]));
    const usadas = new Set();

    // Filas del plan marcadas.
    for (const f of filasO) {
      if (!reg.checked?.[f.key]) continue;
      const vals = reg.macros?.[f.key] || { p: 0, c: 0, g: 0, k: 0 };
      const cant = cantOrig[f.keyCant];
      const uO = parseCantidad(f.r.cant).unidad;
      const fd = filasD.get(`${f.label}|${f.seccion}|${f.r.ing}`);
      const uD = fd ? parseCantidad(fd.r.cant).unidad : null;
      if (principal && fd && !nuevo.checked[fd.key] && (vacio(cant) || uO === uD)) {
        nuevo.checked[fd.key] = true;
        nuevo.macros[fd.key] = vals;
        if (!vacio(cant)) nuevo.cantidades[fd.keyCant] = cant;
        usadas.add(f.label);
      } else {
        const nombre = !vacio(cant) && uO ? nombreConCantidad(f.r.ing, cant, uO) : `${f.r.ing} (${f.r.cant})`;
        const key = `${idD}::extra::${f.r.ing}`;
        const r = agregarOSumar(nuevo.extras, key, nombre, vals);
        nuevo.extras = r.extras; nuevo.macros[key] = r.vals; nuevo.checked[key] = true;
      }
    }

    // Cantidades editadas de filas sin marcar: se mantienen si la fila existe allá.
    for (const f of filasO) {
      if (reg.checked?.[f.key] || vacio(reg.cantidades?.[f.keyCant])) continue;
      const fd = filasD.get(`${f.label}|${f.seccion}|${f.r.ing}`);
      if (principal && fd && vacio(nuevo.cantidades[fd.keyCant])) nuevo.cantidades[fd.keyCant] = reg.cantidades[f.keyCant];
    }

    // Marcas sueltas de esta comida que no son filas conocidas (p. ej. una opción que ya no existe).
    const conocidas = new Set(filasO.map((f) => f.key));
    for (const k of Object.keys(reg.checked || {})) {
      if (!reg.checked[k] || !perteneceA(k, idO) || conocidas.has(k) || k.includes("::extra::")) continue;
      const ing = k.split("::").pop();
      const key = `${idD}::extra::${ing}`;
      const r = agregarOSumar(nuevo.extras, key, ing, reg.macros?.[k] || {});
      nuevo.extras = r.extras; nuevo.macros[key] = r.vals; nuevo.checked[key] = true;
    }

    // Extras de la comida.
    for (const e of reg.extras || []) {
      if (!e.key.startsWith(idO + "::extra::")) continue;
      const key = idD + e.key.slice(idO.length);
      const vals = reg.macros?.[e.key] || e.vals;
      const r = agregarOSumar(nuevo.extras, key, e.nombre, vals);
      nuevo.extras = r.extras; nuevo.macros[key] = r.vals; nuevo.checked[key] = true;
    }

    // Opciones elegidas (las que existen allá) y comida cerrada.
    const labelsD = new Set(opcionesDe(d, misPlatos, act).map((o) => o.label));
    const elegidas = [...(reg.eleccion?.[idO] || []), ...usadas].filter((l) => labelsD.has(l));
    if (principal && elegidas.length) {
      const previas = nuevo.eleccion[idD] || [];
      nuevo.eleccion[idD] = d.esDesayuno ? [...new Set([...previas, ...elegidas])] : [elegidas[0]];
    }
  }

  // Cerrada allá solo si todas las comidas que caen en ella estaban cerradas.
  for (const [idD, fuentes] of fuentesPorDestino) if (fuentes.every((f) => reg.hechas?.[f])) nuevo.hechas[idD] = true;

  // Omitida allá solo si TODAS las comidas que caen en ella estaban omitidas y nada se pasó ahí.
  for (const [idD, fuentes] of fuentesPorDestino) {
    const tieneAlgo = Object.keys(nuevo.checked).some((k) => perteneceA(k, idD));
    if (fuentes.every((f) => omitidasOrig.has(f)) && !tieneAlgo) nuevo.omitidas.push(idD);
  }
  nuevo.omitidas.push(...[...omitidasOrig].filter((id) => !id.startsWith(desde.id + ":")));

  return { ...reg, ...nuevo, modo: hasta.id };
}
