// Cambiar gym ↔ descanso y Día normal ↔ tardío sin perder lo comido.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cambiarActividad, cambiarHorario, comidaEquivalente, filasDeComida } from "../src/lib/horario.js";
import { consumidoDelPlan, DIA_VACIO } from "../src/state/migracion.js";
import { idComida, itemsMarcados } from "../src/lib/comidas.js";
import { PLANES } from "../src/data/planes.js";

const A = PLANES.A, B = PLANES.B;
const almA = A.comidas.find((c) => c.nombre === "PLATO PERUANO");

/** Registro con todas las filas de la opción `label` de la comida `c` marcadas, con los macros del plan. */
function marcarTodo(modo, c, label, act = "gym", base = { ...DIA_VACIO, modo, act }) {
  const reg = { ...base, checked: { ...base.checked }, macros: { ...base.macros } };
  for (const f of filasDeComida(modo, c, {}, act).filter((x) => x.label === label)) {
    reg.checked[f.key] = true;
    reg.macros[f.key] = { p: f.r.p, c: f.r.c, g: f.r.g, k: f.r.k };
  }
  reg.eleccion = { ...reg.eleccion, [idComida(modo, c)]: [label] };
  return reg;
}

const redondo = (m) => ({ p: Math.round(m.p), c: Math.round(m.c), g: Math.round(m.g), k: Math.round(m.k) });

test("gym → descanso: lo marcado guarda la cantidad que comiste (arroz sigue en 200 g)", () => {
  const reg = marcarTodo("A", almA, "Pollo", "gym");
  const cambio = cambiarActividad(reg, A.comidas, {}, "rest");
  assert.equal(cambio.act, "rest");
  const arroz = filasDeComida("A", almA, {}, "gym").find((f) => f.label === "Pollo" && /arroz/i.test(f.r.ing));
  assert.equal(cambio.cantidades[arroz.keyCant], Number(arroz.r.cant.match(/\d+/)[0]));
  // y al volver, no cambia nada más
  const de_vuelta = cambiarActividad({ ...reg, ...cambio }, A.comidas, {}, "gym");
  assert.deepEqual(de_vuelta.cantidades, cambio.cantidades);
});

test("gym → descanso: no toca cantidades ya editadas ni filas sin marcar", () => {
  const reg = marcarTodo("A", almA, "Pollo", "gym");
  const arroz = filasDeComida("A", almA, {}, "gym").find((f) => f.label === "Pollo" && /arroz/i.test(f.r.ing));
  reg.cantidades = { [arroz.keyCant]: 150 };
  const cambio = cambiarActividad(reg, A.comidas, {}, "rest");
  assert.equal(cambio.cantidades[arroz.keyCant], 150);
  const huevo = filasDeComida("A", almA, {}, "gym").filter((f) => f.label === "Huevo");
  assert.ok(huevo.every((f) => cambio.cantidades[f.keyCant] === undefined));
});

test("comidaEquivalente: mismo nombre, desayuno con desayuno y el snack a la más cercana", () => {
  const eq = (c) => comidaEquivalente(c, B.comidas).nombre;
  assert.equal(eq(almA), "PLATO PERUANO");
  assert.equal(eq(A.comidas.find((c) => c.esDesayuno)), B.comidas[0].nombre);
  assert.equal(comidaEquivalente(B.comidas[0], A.comidas), A.comidas[0]);
  assert.equal(eq(A.comidas.find((c) => c.nombre === "CENA NOCTURNA")), "CENA NOCTURNA");
  assert.equal(eq(A.comidas.find((c) => c.num === "2")), "PLATO PERUANO"); // snack 1:30 pm → almuerzo 3 pm
});

test("Día normal → tardío → normal: el total del día no cambia y el almuerzo sigue marcado", () => {
  let reg = marcarTodo("A", almA, "Pollo", "gym");
  const snack = A.comidas.find((c) => c.num === "2");
  reg = marcarTodo("A", snack, "Huevo", "gym", reg);
  reg.extras = [{ key: "A:c3::extra::Palta", nombre: "Palta (50g)", vals: { p: 1, c: 4, g: 7, k: 80 } }];
  reg.checked["A:c3::extra::Palta"] = true; reg.macros["A:c3::extra::Palta"] = { p: 1, c: 4, g: 7, k: 80 };
  reg.hechas = { [idComida("A", almA)]: true };
  const antes = redondo(consumidoDelPlan(reg.macros, "A"));

  const b = cambiarHorario(reg, A, B, {});
  assert.equal(b.modo, "B");
  assert.deepEqual(redondo(consumidoDelPlan(b.macros, "B")), antes);
  const almB = B.comidas.find((c) => c.nombre === "PLATO PERUANO");
  const idB = idComida("B", almB);
  assert.deepEqual(b.eleccion[idB], ["Pollo"]);
  assert.ok(b.checked["B:" + "c2::extra::Palta"] || b.checked[idB + "::extra::Palta"]);
  assert.ok(Object.keys(b.checked).every((k) => k.startsWith("B:")));
  // lo del almuerzo se ve en "Llevás" del almuerzo tardío
  const filas = filasDeComida("B", almB, {}, "gym").filter((f) => f.label === "Pollo");
  const llevas = itemsMarcados(b, idB, filas);
  assert.ok(llevas.some((it) => /pechuga|pollo/i.test(it.nombre)));

  const a = cambiarHorario(b, B, A, {});
  assert.deepEqual(redondo(consumidoDelPlan(a.macros, "A")), antes);
});

test("cambiarHorario: el snack sin equivalente pasa como extra con su cantidad", () => {
  const snack = A.comidas.find((c) => c.num === "2");
  const reg = marcarTodo("A", snack, "Huevo", "gym");
  const b = cambiarHorario(reg, A, B, {});
  assert.ok(b.extras.length > 0);
  assert.ok(b.extras.every((e) => /\(.+\)$/.test(e.nombre)));
  assert.deepEqual(b.omitidas, []);
});

test("cambiarHorario: una comida omitida no esconde lo que se pasó a su equivalente", () => {
  const snack = A.comidas.find((c) => c.num === "2");
  let reg = marcarTodo("A", almA, "Pollo", "gym");
  reg.omitidas = [idComida("A", snack)];
  const b = cambiarHorario(reg, A, B, {});
  const destino = idComida("B", comidaEquivalente(snack, B.comidas));
  const almB = idComida("B", B.comidas.find((c) => c.nombre === "PLATO PERUANO"));
  if (destino === almB) assert.ok(!b.omitidas.includes(destino));
});
