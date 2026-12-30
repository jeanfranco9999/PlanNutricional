// Lo que SOLÉS comer en cada comida, según tus días guardados (puro, testeado).
// En vez de inventar combos, se reutilizan los conjuntos de extras que de verdad agregaste JUNTOS en esa comida,
// con las cantidades de la última vez. Ordenados por cuántas veces lo repetiste.
import { nombreDeClave } from "./comidas.js";

/**
 * dias = estado.dias; id = id de la comida ("A:c3"). → [{ veces, ultima, extras:[{key,nombre,vals}] }]
 * Solo cuentan comidas cerradas ("Listo") y no omitidas; dos días son "el mismo" si llevan los mismos alimentos (sin importar la cantidad).
 */
export function platosHabituales(dias = {}, id, { n = 3 } = {}) {
  const grupos = new Map();
  for (const fecha of Object.keys(dias).sort()) {
    const reg = dias[fecha];
    if (!reg?.hechas?.[id] || (reg.omitidas || []).includes(id)) continue;
    const extras = (reg.extras || []).filter((e) => e.key.startsWith(id + "::extra::") && reg.checked?.[e.key] && e.vals);
    if (!extras.length) continue;
    const firma = extras.map((e) => nombreDeClave(e.key)).sort().join("|");
    const g = grupos.get(firma) || { veces: 0 };
    grupos.set(firma, { veces: g.veces + 1, ultima: fecha, extras: extras.map((e) => ({ key: e.key, nombre: e.nombre, vals: e.vals })) });
  }
  return [...grupos.values()].sort((a, b) => b.veces - a.veces || b.ultima.localeCompare(a.ultima)).slice(0, n);
}

/** "Quark vainilla (150 g)" → "150 g" (lo que va entre paréntesis al final) o "". */
export const cantidadDeNombre = (nombre) => /\(([^)]*)\)\s*$/.exec(nombre || "")?.[1] || "";
