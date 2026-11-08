// Tests de la lógica pura. Correr con: npm test  (Node 18+, sin dependencias)
import { test } from "node:test";
import assert from "node:assert/strict";
import { sumar, porCantidad, parseCantidad, buscarIngrediente, macrosFila, cantidadParaCubrir, perteneceA, unidadFila } from "../src/lib/macros.js";
import { INGREDIENTES_CAT, COMPLEMENTOS_PROT, ingredientePorLabel } from "../src/data/catalogo.js";
import { migrar } from "../src/state/migracion.js";

test("sumar ignora campos faltantes", () => {
  assert.deepEqual(sumar([{ p: 1, c: 2, g: 3, k: 4 }, { p: 1 }]), { p: 2, c: 2, g: 3, k: 4 });
});

test("1 huevo = 6 g de proteína (porUnidad)", () => {
  const huevo = ingredientePorLabel("Huevo entero");
  assert.equal(porCantidad(huevo, 1).p, 6);
  assert.equal(porCantidad(huevo, 4).p, 24);
});

test("parseCantidad entiende g, ml, und y texto libre", () => {
  assert.deepEqual(parseCantidad("150 g"), { valor: 150, unidad: "g" });
  assert.deepEqual(parseCantidad("1 taza ~150g"), { valor: 150, unidad: "g" });
  assert.deepEqual(parseCantidad("3 und"), { valor: 3, unidad: "und" });
  assert.deepEqual(parseCantidad("120 ml"), { valor: 120, unidad: "ml" });
  assert.deepEqual(parseCantidad("1 und ~100g"), { valor: 1, unidad: "und" });
  assert.deepEqual(parseCantidad("libre + 1 cdta"), { valor: null, unidad: null });
  assert.equal(unidadFila({ cant: "2 rebanadas" }), "g");
});

test("buscarIngrediente encuentra por primera palabra", () => {
  assert.equal(buscarIngrediente("Huevos sancochados", INGREDIENTES_CAT).label, "Huevo entero");
  assert.equal(buscarIngrediente("Arroz cocido o camote", INGREDIENTES_CAT).label, "Arroz cocido");
  assert.equal(buscarIngrediente("Jurel / caballa / bonito", INGREDIENTES_CAT), null);
});

test("macrosFila sin edición devuelve la fila original", () => {
  const r = { ing: "Arroz blanco cocido", cant: "150 g", p: 4, c: 42, g: 0, k: 185 };
  assert.deepEqual(macrosFila(r, "", INGREDIENTES_CAT), { p: 4, c: 42, g: 0, k: 185 });
  assert.deepEqual(macrosFila(r, "0", INGREDIENTES_CAT), { p: 4, c: 42, g: 0, k: 185 });
});

test("macrosFila usa el catálogo cuando la unidad coincide", () => {
  const r = { ing: "Arroz blanco cocido", cant: "150 g", p: 4, c: 42, g: 0, k: 185 };
  assert.deepEqual(macrosFila(r, "200", INGREDIENTES_CAT), { p: 6, c: 56, g: 0, k: 260 });
});

test("macrosFila: plátano en 'und' escala proporcional (no como 1 gramo)", () => {
  const r = { ing: "Plátano mediano", cant: "1 und", p: 1, c: 23, g: 0, k: 89 };
  assert.deepEqual(macrosFila(r, "2", INGREDIENTES_CAT), { p: 2, c: 46, g: 0, k: 178 });
});

test("macrosFila: leche en ml escala proporcional", () => {
  const r = { ing: "Leche entera", cant: "120 ml", p: 4, c: 6, g: 4, k: 76 };
  assert.deepEqual(macrosFila(r, "240", INGREDIENTES_CAT), { p: 8, c: 12, g: 8, k: 152 });
});

test("cantidadParaCubrir redondea al paso y nunca da 0", () => {
  assert.equal(cantidadParaCubrir(23, 23, 10), 100);
  assert.equal(cantidadParaCubrir(1, 100, 5), 5);
});

test("perteneceA no confunde c1 con c10", () => {
  assert.ok(perteneceA("A:c1-Pollo-plato::Arroz", "A:c1-Pollo"));
  assert.ok(perteneceA("A:d1::extra::Palta", "A:d1"));
  assert.ok(!perteneceA("A:c10-Pollo-plato::Arroz", "A:c1"));
});

test("todos los complementos apuntan a un ingrediente existente", () => {
  for (const c of COMPLEMENTOS_PROT) assert.ok(ingredientePorLabel(c.ref), c.ref);
});

test("migrar v1 → v2 prefija las claves con el plan guardado", () => {
  const v1 = { modo: "B", checked: { "c2-Pollo-plato::Arroz": true }, macros: { "c2-Pollo-plato::Arroz": { p: 1 } }, cantidades: { "c2-Pollo-plato__Arroz": "100" }, extras: [{ key: "d1::extra::Palta", nombre: "Palta", vals: {} }] };
  const v2 = migrar(v1);
  assert.equal(v2.version, 2);
  assert.ok(v2.checked["B:c2-Pollo-plato::Arroz"]);
  assert.equal(v2.cantidades["B:c2-Pollo-plato__Arroz"], "100");
  assert.equal(v2.extras[0].key, "B:d1::extra::Palta");
});
