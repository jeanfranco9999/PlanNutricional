import { test } from "node:test";
import assert from "node:assert/strict";
import { menusDeComida, metaDeComida, tipoDeComida, resolverPlantilla, textoCantidad, nombreExtra } from "../src/lib/menus.js";
import { PLANES } from "../src/data/planes.js";
import { PLANTILLAS, DESPENSA } from "../src/data/menus.js";

test("tipoDeComida reconoce desayuno, snack, almuerzo y cena en los dos planes", () => {
  const tipos = (m) => PLANES[m].comidas.map(tipoDeComida);
  assert.deepEqual(tipos("A"), ["desayuno", "snack", "almuerzo", "cena"]);
  assert.deepEqual(tipos("B"), ["desayuno", "almuerzo", "cena"]);
});

test("cada comida de cada plan, gym y descanso, tiene menús que cierran sus macros (proteína ±10 %, carbos ±20 %, grasa ±8 g)", () => {
  for (const modo of ["A", "B"]) for (const act of ["gym", "rest"]) for (const c of PLANES[modo].comidas) {
    const { meta, menus } = menusDeComida(c, act);
    assert.ok(menus.length >= 3, `${modo} ${c.nombre} ${act}: ${menus.length} menús`);
    const mejor = menus[0];
    assert.ok(Math.abs(mejor.total.p - meta.p) <= Math.max(5, meta.p * 0.1), `${modo} ${c.nombre} ${act} P ${mejor.total.p} vs ${meta.p} (${mejor.id})`);
    assert.ok(Math.abs(mejor.total.c - meta.c) <= Math.max(10, meta.c * 0.2), `${modo} ${c.nombre} ${act} C ${mejor.total.c} vs ${meta.c} (${mejor.id})`);
    assert.ok(Math.abs(mejor.total.g - meta.g) <= 8, `${modo} ${c.nombre} ${act} G ${mejor.total.g} vs ${meta.g} (${mejor.id})`);
  }
});

test("el snack nunca lleva jugo y los menús con jugo traen sus ingredientes del jugo", () => {
  const snack = PLANES.A.comidas[1];
  assert.ok(menusDeComida(snack, "gym", { n: 10 }).menus.every((m) => !m.conJugo && m.bebida));
  const des = menusDeComida(PLANES.A.comidas[0], "gym", { n: 10 }).menus;
  assert.ok(des.some((m) => m.conJugo && m.items.some((i) => i.grupo === "jugo")));
  assert.ok(des.some((m) => !m.conJugo && m.bebida));
});

test("textos y nombres de extras", () => {
  assert.equal(textoCantidad("huevo", 4), "4 huevos");
  assert.equal(textoCantidad("huevo", 1), "1 huevo");
  assert.equal(textoCantidad("arroz", 150), "150 g de arroz cocido");
  assert.equal(textoCantidad("atun", 1.5), "1,5 latas de atún (210 g)");
  assert.equal(nombreExtra("huevo", 4), "Huevo entero (4 und)");
  assert.equal(nombreExtra("arroz", 150), "Arroz cocido (150 g)");
});

test("las plantillas solo usan alimentos de la despensa", () => {
  for (const pl of PLANTILLAS) for (const s of pl.slots) assert.ok(DESPENSA[s[0]], `${pl.id}: ${s[0]}`);
});

import { jugoCoherente } from "../src/lib/menus.js";
test("ningún menú trae un jugo sin base (avena, fruta o chía solas no son un jugo)", () => {
  for (const modo of ["A", "B"]) for (const act of ["gym", "rest"]) for (const c of PLANES[modo].comidas) {
    for (const m of menusDeComida(c, act, { n: 20 }).menus) {
      const j = m.items.filter((x) => x.grupo === "jugo");
      assert.ok(!j.length || j.some((x) => ["quark", "yoleit", "yoleitA", "leche"].includes(x.clave)), `${m.id}: jugo sin base`);
    }
  }
  assert.equal(jugoCoherente([["avena", "jugo", [0, 30]]], [30]), false);
  assert.equal(jugoCoherente([["leche", "jugo", [200]], ["avena", "jugo", [30]]], [200, 30]), true);
});
