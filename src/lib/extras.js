// Extras (productos agregados fuera del plan): sumar cuando se agrega de nuevo el mismo producto.

const RE_CANT = /\((\d+(?:[.,]\d+)?)([^\d()]*)\)\s*$/;

/** "Papa amarilla (100g)" + "Papa amarilla (200g)" → "Papa amarilla (300g)". Si las unidades no coinciden: "(a + b)". */
export function sumarNombre(viejo, nuevo) {
  const a = viejo.match(RE_CANT), b = nuevo.match(RE_CANT);
  if (!a || !b) return nuevo;
  const base = viejo.slice(0, a.index).trimEnd();
  if (a[2].trim() === b[2].trim()) {
    const n = Number(a[1].replace(",", ".")) + Number(b[1].replace(",", "."));
    return `${base} (${Math.round(n * 10) / 10}${a[2]})`;
  }
  return `${base} (${a[1]}${a[2]} + ${b[1]}${b[2]})`;
}

/** Suma dos conjuntos de macros {p,c,g,k}. */
export function sumarVals(a, b) {
  const s = (x) => Math.round(((a[x] || 0) + (b[x] || 0)) * 10) / 10;
  return { p: s("p"), c: s("c"), g: s("g"), k: Math.round((a.k || 0) + (b.k || 0)) };
}

/** Devuelve extras actualizados: si la clave existe suma macros y cantidad; si no, agrega. */
export function agregarOSumar(extras, key, nombre, vals) {
  const i = extras.findIndex((x) => x.key === key);
  if (i < 0) return { extras: [...extras, { key, nombre, vals }], vals };
  const prev = extras[i];
  const total = sumarVals(prev.vals, vals);
  const nuevos = extras.slice();
  nuevos[i] = { ...prev, nombre: sumarNombre(prev.nombre, nombre), vals: total };
  return { extras: nuevos, vals: total };
}
