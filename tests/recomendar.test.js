// Día de descanso (cantidades del plato) y recomendaciones según historial y lo que falta del día.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ajustarFila, opcionParaDia, escalarCantidad } from "../src/lib/descanso.js";
import { opcionesDe, idComida } from "../src/lib/comidas.js";
import { sumar } from "../src/lib/macros.js";
import { historialDeUso, recomendarDia, recomendarBebidas } from "../src/lib/recomendar.js";
import { PLANES } from "../src/data/planes.js";
import { INGREDIENTES_CAT, CATEGORIAS, BEBIDAS, BASE_BEBIDAS } from "../src/data/catalogo.js";
import { macrosBebida, lineasBebida, textoReceta, modificada, claveBebida } from "../src/lib/bebidas.js";

test("escalarCantidad escala todos los números del texto", () => {
  assert.equal(escalarCantidad("100 g", 0.5), "50 g");
  assert.equal(escalarCantidad("2 rebanadas ~60g", 0.5), "1 rebanadas ~30g");
  assert.equal(escalarCantidad("1 taza ~150g", 0.5), "0,5 taza ~75g");
});

test("descanso: mitad de arroz/camote/pan/avena, sin plátano en el batido, proteína intacta", () => {
  const arroz = { ing: "Arroz blanco cocido", cant: "100 g", p: 3, c: 28, g: 0, k: 123 };
  assert.deepEqual(ajustarFila(arroz), { ing: arroz.ing, cant: "50 g", p: 1.5, c: 14, g: 0, k: 62 });
  const pollo = { ing: "Pechuga a la plancha", cant: "200 g", p: 46, c: 0, g: 4, k: 220 };
  assert.equal(ajustarFila(pollo), pollo);
  const platano = { ing: "Plátano (congelar)", cant: "1 und", p: 1, c: 23, g: 0, k: 89 };
  assert.equal(ajustarFila(platano, true), null);
  assert.equal(ajustarFila(platano, false), platano); // en el plato (panqueques) se queda
  const op = { label: "X", plato: [arroz], batido: [platano, pollo] };
  assert.equal(opcionParaDia(op, "gym"), op);
  assert.deepEqual(opcionParaDia(op, "rest").batido, [pollo]);
  assert.equal(opcionParaDia({ ...op, propio: true }, "rest").plato[0], arroz); // "Mis platos" no se tocan
});

test("descanso baja las kcal de todas las comidas del plan y no cambia la proteína de la pechuga", () => {
  for (const [modo, plan] of Object.entries(PLANES)) {
    let gym = 0, rest = 0;
    for (const c of plan.comidas) {
      const g = opcionesDe(c, {}, "gym"), r = opcionesDe(c, {}, "rest");
      assert.equal(g.length, r.length);
      const kcal = (os) => os.reduce((a, o) => a + sumar([...o.plato, ...(o.batido || [])]).k, 0);
      gym += kcal(g); rest += kcal(r);
      for (const [i, o] of g.entries()) {
        const pech = o.plato.find((f) => /pechuga/i.test(f.ing));
        if (pech) assert.equal(r[i].plato.find((f) => /pechuga/i.test(f.ing)).p, pech.p);
      }
    }
    assert.ok(rest < gym, `${modo}: descanso debe tener menos kcal`);
  }
});

const comidasA = PLANES.A.comidas;
const base = { act: "gym", hechas: {}, omitidas: [], misPlatos: {} };
const meta = { p: 180, c: 250, g: 65, k: 2300 };
const cero = { p: 0, c: 0, g: 0, k: 0 };

test("historialDeUso cuenta opciones (la primera si no hubo elección) y extras marcados", () => {
  const id3 = idComida("A", comidasA[2]);
  const dias = {
    "2026-12-01": { hechas: { [id3]: true }, eleccion: { [id3]: ["Huevo"] }, extras: [{ key: `${id3}::extra::Palta`, nombre: "Palta (50g)", vals: { p: 1, c: 4, g: 8, k: 90 } }], checked: { [`${id3}::extra::Palta`]: true } },
    "2026-12-02": { hechas: { [id3]: true }, eleccion: {}, extras: [], checked: {} },
    "2026-12-03": { hechas: { [id3]: true }, eleccion: { [id3]: ["Huevo"] }, omitidas: [id3], extras: [], checked: {} },
  };
  const u = historialDeUso(dias, PLANES);
  assert.deepEqual(u.opciones[id3], { Huevo: 1, [comidasA[2].opciones[0].label]: 1 }); // la omitida no cuenta
  assert.equal(u.extras[id3].Palta.veces, 1);
});

test("recomendarDia: solo comidas pendientes y respeta el tipo de día", () => {
  const id1 = idComida("A", comidasA[0]);
  const recs = recomendarDia({ comidas: comidasA, modo: "A", dia: { ...base, hechas: { [id1]: true } }, meta, consumed: cero, uso: {} });
  assert.equal(recs.length, comidasA.length - 1);
  assert.ok(recs.every((r) => r.id !== id1 && r.opciones.length > 0 && r.objetivo.p > 0));
  const gym = recomendarDia({ comidas: comidasA, modo: "A", dia: base, meta, consumed: cero, uso: {} });
  const rest = recomendarDia({ comidas: comidasA, modo: "A", dia: { ...base, act: "rest" }, meta: { ...meta, c: 150, k: 1900 }, consumed: cero, uso: {} });
  assert.ok(rest[0].objetivo.k < gym[0].objetivo.k);
  assert.deepEqual(recomendarDia({ comidas: comidasA, modo: "A", dia: { ...base, hechas: Object.fromEntries(comidasA.map((c) => [idComida("A", c), true])) }, meta, consumed: cero, uso: {} }), []);
});

test("recomendarDia: el historial desempata y los extras habituales aparecen si caben", () => {
  const c = comidasA[2], id = idComida("A", c);
  const sin = recomendarDia({ comidas: comidasA, modo: "A", dia: base, meta, consumed: cero, uso: {} }).find((r) => r.id === id);
  const peor = sin.opciones[1].label; // la que NO ganaba
  const uso = { opciones: { [id]: { [peor]: 20, [sin.opciones[0].label]: 0 } }, extras: { [id]: { Palta: { veces: 3, nombre: "Palta (30g)", vals: { p: 1, c: 3, g: 5, k: 55 } } } } };
  const con = recomendarDia({ comidas: comidasA, modo: "A", dia: base, meta, consumed: cero, uso }).find((r) => r.id === id);
  assert.equal(con.opciones[0].label, peor);
  assert.equal(con.opciones[0].solesElegirla, true);
  assert.equal(con.extras[0].nombre, "Palta (30g)");
});

test("bebidas: todos los ingredientes existen en la base y la favorita es única y va primera", () => {
  for (const b of BEBIDAS) for (const i of b.ingredientes) assert.ok(BASE_BEBIDAS[i.ing], `${b.label}: falta ${i.ing}`);
  assert.equal(BEBIDAS.filter((b) => b.favorita).length, 1);
  assert.equal(BEBIDAS[0].favorita, true);
  // "bebida" es pestaña pero sus datos son recetas: el resto de pestañas sí están en INGREDIENTES_CAT
  assert.deepEqual(CATEGORIAS.map((c) => c.key).filter((k) => k !== "bebida").sort(), Object.keys(INGREDIENTES_CAT).sort());
});

test("macrosBebida: receta base y cantidades personalizadas", () => {
  const fav = BEBIDAS[0];
  assert.deepEqual(macrosBebida(fav), { p: 7.3, c: 26.5, g: 1.6, k: 158 }); // 30 g avena + 125 ml leche desc.
  const mas = macrosBebida(fav, { "Avena cruda": 50, "Leche descremada": 200 });
  assert.ok(mas.k > 158 && mas.p > 7.3);
  assert.deepEqual(macrosBebida(fav, { "Avena cruda": 0, "Leche descremada": 0, Agua: 0 }), { p: 0, c: 0, g: 0, k: 0 });
  assert.equal(macrosBebida(fav, { Agua: 500 }).k, 158);                   // el agua no suma
  assert.equal(modificada(fav, {}), false);
  assert.equal(modificada(fav, { "Avena cruda": 40 }), true);
  assert.equal(textoReceta(fav), "30 g avena cruda + 125 ml leche descremada + 125 ml agua");
  assert.equal(textoReceta(fav, { "Avena cruda": 40 }, false), "40 g avena cruda + 125 ml leche descremada");
  assert.equal(lineasBebida(fav, { "Avena cruda": "" })[0].cant, 30);       // vacío = receta base
});

test("claveBebida: una segunda igual en la misma comida no pisa la primera", () => {
  assert.equal(claveBebida([], "A:c1", "Whey"), "A:c1::extra::Whey");
  assert.equal(claveBebida([{ key: "A:c1::extra::Whey" }], "A:c1", "Whey"), "A:c1::extra::Whey (2)");
});

test("recomendarBebidas: con proteína pendiente prioriza las proteicas y siempre hay una casi sin calorías", () => {
  const r = recomendarBebidas(BEBIDAS, { p: 60, k: 900 });
  assert.ok(r.length <= 4 && r.length >= 2);
  assert.equal(r[0].label, "Bebida de avena con leche descremada"); // la favorita siempre primero
  assert.equal(r[0].favorita, true);
  assert.equal(r[1].label, "Whey con agua");                        // luego, más proteína por kcal
  assert.equal(new Set(r.map((b) => b.label)).size, r.length);      // sin repetidas
  assert.ok(r.at(-1).macros.k <= 15);                                // la liviana va al final
  const justo = recomendarBebidas(BEBIDAS, { p: 0, k: 100 });
  assert.ok(justo.filter((b) => !b.favorita).every((b) => b.macros.k <= 60)); // con pocas kcal, solo las livianas (salvo la favorita)
});

import { agregarOSumar, sumarNombre } from "../src/lib/extras.js";
test("extras: agregar de nuevo el mismo producto suma cantidad y macros", () => {
  let r = agregarOSumar([], "A:c3::extra::Papa", "Papa amarilla (100g)", { p: 2, c: 18, g: 0, k: 80 });
  r = agregarOSumar(r.extras, "A:c3::extra::Papa", "Papa amarilla (200g)", { p: 4, c: 36, g: 0, k: 160 });
  assert.equal(r.extras.length, 1);
  assert.equal(r.extras[0].nombre, "Papa amarilla (300g)");
  assert.deepEqual(r.vals, { p: 6, c: 54, g: 0, k: 240 });
  assert.equal(sumarNombre("Pan (2 und)", "Pan (1 und)"), "Pan (3 und)");
});

import { nombreDeClave } from "../src/lib/comidas.js";
test("sumar redondea sin ruido de coma flotante y nombreDeClave quita sellos de tiempo", () => {
  assert.equal(sumar([{ p: 0.1 }, { p: 0.2 }, { p: 143.4 }]).p, 143.7);
  assert.equal(nombreDeClave("A:c3::extra::foto::Cereal life protein1797013488719"), "Cereal life protein");
});

import { faltante, gramos } from "../src/lib/macros.js";
test("faltante y gramos no dejan decimales sueltos", () => {
  assert.equal(faltante({ p: 180, c: 0, g: 0, k: 1900 }, { p: 143.7, c: 0, g: 0, k: 1710.4 }).p, 36.3);
  assert.equal(gramos(143.7), "144");
});
