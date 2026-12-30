import { test } from "node:test";
import assert from "node:assert/strict";
import { poolDeCombos, armarCombos, extrasDeCombo } from "../src/lib/combo.js";
import { INGREDIENTES_CAT, CATALOGO_BASE } from "../src/data/catalogo.js";

const pool = poolDeCombos({ plan: INGREDIENTES_CAT, base: CATALOGO_BASE });

test("el pool trae alimentos del plan y de apoyo, con cantidades prácticas", () => {
  const nombres = pool.map((x) => x.ref.nombre);
  for (const n of ["Arroz cocido", "Huevo entero", "Palta", "Avena", "Papaya"]) assert.ok(nombres.includes(n), n);
  assert.deepEqual(pool.find((x) => x.ref.nombre === "Palta").pasos, [1]);
  assert.equal(pool.find((x) => x.ref.nombre === "Aceite (oliva/vegetal)").pasos.at(-1), 15);
});

test("faltan 53 g de carbos (y nada más): cierra casi exacto sin proteína de más", () => {
  const [mejor] = armarCombos({ p: 0, c: 53, g: 0, k: 215 }, { pool });
  assert.ok(Math.abs(mejor.diff.c) <= 3, JSON.stringify(mejor.diff));
  assert.ok(mejor.total.p <= 8, "no debe pasarse de proteína");
  assert.ok(mejor.total.g <= 4, "no debe sumar grasa");
  assert.ok(mejor.items.length <= 3);
});

test("cierra proteína, carbos y grasa a la vez", () => {
  const obj = { p: 25, c: 40, g: 10, k: 360 };
  const [mejor] = armarCombos(obj, { pool });
  assert.ok(Math.abs(mejor.diff.p) <= 5 && Math.abs(mejor.diff.c) <= 6 && Math.abs(mejor.diff.g) <= 4, JSON.stringify(mejor.diff));
});

test("devuelve combos distintos y nada si ya está todo cubierto", () => {
  const combos = armarCombos({ p: 20, c: 50, g: 8, k: 380 }, { pool, n: 3 });
  assert.equal(combos.length, 3);
  const principales = combos.map((c) => c.items[0].nombre);
  assert.equal(new Set(principales).size, 3);
  assert.deepEqual(armarCombos({ p: 0, c: 2, g: 0, k: 8 }, { pool }), []);
  assert.deepEqual(armarCombos({ p: -5, c: -9, g: 0, k: -100 }, { pool }), []);
});

test("los alimentos que sueles comer tienen preferencia", () => {
  const obj = { p: 0, c: 53, g: 0, k: 215 };
  const sin = armarCombos(obj, { pool, n: 1 })[0];
  assert.ok(!sin.items.some((i) => i.nombre === "Yuca cocida"));
  const con = armarCombos(obj, { pool, n: 1, preferidos: new Set(["Yuca cocida"]) })[0];
  assert.ok(con.items.some((i) => i.nombre === "Yuca cocida"));
  assert.ok(Math.abs(con.diff.c) <= 4);
});

test("extrasDeCombo usa las claves de extras de la comida y suma con lo ya agregado", () => {
  const [c] = armarCombos({ p: 0, c: 53, g: 0, k: 215 }, { pool, n: 1 });
  const ex = extrasDeCombo(c, "A:c4");
  assert.ok(ex.every((e) => e.key.startsWith("A:c4::extra::") && /\(\d+(\.\d+)?( und|g|ml)\)$/.test(e.nombre)));
});

import { habituales, textoDiff } from "../src/lib/combo.js";
test("habituales: alimentos agregados 2+ veces; textoDiff solo marca lo que se nota", () => {
  const h = habituales({ "A:c3": { Palta: { veces: 2 }, Yuca: { veces: 1 } }, "A:c4": { Palta: { veces: 1 } } });
  assert.deepEqual([...h], ["Palta"]);
  assert.equal(textoDiff({ p: 0.4, c: 0.9, g: 0, k: 5 }), "");
  assert.equal(textoDiff({ p: -3.2, c: 2, g: 0, k: 5 }), "−3g P · +2g C");
});

import { masUsados } from "../src/lib/combo.js";
test("masUsados: ordena por veces entre todas las comidas y recorta", () => {
  const uso = { "A:c1": { Palta: { veces: 2 }, Quark: { veces: 5 } }, "A:c3": { Palta: { veces: 4 }, Pasas: { veces: 1 } } };
  assert.deepEqual(masUsados(uso), ["Palta", "Quark", "Pasas"]);
  assert.deepEqual(masUsados(uso, 2), ["Palta", "Quark"]);
  assert.deepEqual(masUsados({}), []);
});
