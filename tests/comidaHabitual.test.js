import { test } from "node:test";
import assert from "node:assert/strict";
import { comidasHabituales, totalHabitual } from "../src/lib/comidaHabitual.js";

const dia = (huevos, extra, hecha = true) => ({
  hechas: hecha ? { "A:c1": true } : {},
  checked: { "A:c1-Huevo-plato::Huevos enteros": true, "A:c1-Huevo-plato::Arroz blanco cocido": true, ...(extra ? { "A:c1::extra::Palta": true } : {}) },
  macros: { "A:c1-Huevo-plato::Huevos enteros": { p: 6 * huevos, c: 0, g: 5 * huevos, k: 70 * huevos }, "A:c1-Huevo-plato::Arroz blanco cocido": { p: 2, c: 21, g: 0, k: 93 } },
  cantidades: { "A:c1-Huevo-plato__Huevos enteros": huevos },
  extras: extra ? [{ key: "A:c1::extra::Palta", nombre: "Palta (50 g)", vals: { p: 1, c: 4, g: 7, k: 80 } }] : [],
});

test("agrupa por mismas opciones y alimentos, cuenta veces y guarda las cantidades de la última vez", () => {
  const dias = { "2026-12-01": dia(2, true), "2026-12-02": dia(3, true), "2026-12-03": dia(2, false), "2026-12-04": dia(2, true, false) };
  const r = comidasHabituales(dias, "A:c1");
  assert.equal(r.length, 2);
  assert.equal(r[0].veces, 2);
  assert.deepEqual(r[0].labels, ["Huevo"]);
  assert.equal(r[0].filas.find((f) => f.key.endsWith("Huevos enteros")).cant, 3);
  assert.equal(r[0].extras.length, 1);
  assert.equal(r[1].extras.length, 0);
});

test("ignora comidas omitidas, abiertas o de otra comida; totalHabitual suma todo", () => {
  const d = dia(2, true);
  assert.equal(comidasHabituales({ a: { ...d, omitidas: ["A:c1"] } }, "A:c1").length, 0);
  assert.equal(comidasHabituales({ a: d }, "A:c2").length, 0);
  assert.deepEqual(totalHabitual(comidasHabituales({ a: d }, "A:c1")[0]), { p: 15, c: 25, g: 17, k: 313 });
});

import { adaptarHabitual } from "../src/lib/comidaHabitual.js";
test("adaptarHabitual: acerca la comida a la meta con cantidades prácticas y macros proporcionales", () => {
  const h = comidasHabituales({ a: dia(2, true) }, "A:c1")[0];
  const a = adaptarHabitual(h, { p: 30, c: 25, g: 17 });
  assert.ok(a.factor > 1.2 && a.factor <= 2);
  const huevos = a.filas.find((f) => f.key.endsWith("Huevos enteros"));
  assert.ok(Number.isInteger(huevos.cant) && huevos.cant >= 2);
  assert.equal(a.extras[0].nombre.startsWith("Palta ("), true);
  assert.ok(Math.abs(a.total.p - 30) < Math.abs(15 - 30));
  const igual = adaptarHabitual(h, { p: 15, c: 25, g: 17 });
  assert.ok(Math.abs(igual.factor - 1) < 0.05);
});
