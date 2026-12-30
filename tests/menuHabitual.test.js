import { test } from "node:test";
import assert from "node:assert/strict";
import { platosHabituales, cantidadDeNombre } from "../src/lib/menuHabitual.js";

const ex = (id, nom, cant, p = 10) => ({ key: `${id}::extra::${nom}`, nombre: `${nom} (${cant})`, vals: { p, c: 5, g: 1, k: 80 } });
const dia = (id, extras, extra = {}) => ({ hechas: { [id]: true }, extras, checked: Object.fromEntries(extras.map((e) => [e.key, true])), ...extra });

test("platosHabituales: agrupa por los mismos alimentos, cuenta veces y usa la última cantidad", () => {
  const id = "A:c1";
  const dias = {
    "2026-12-10": dia(id, [ex(id, "Quark", "150 g"), ex(id, "Pasas", "20 g")]),
    "2026-12-11": dia(id, [ex(id, "Quark", "200 g"), ex(id, "Pasas", "20 g")]),
    "2026-12-12": dia(id, [ex(id, "Palta", "1 und")]),
    "2026-12-13": dia(id, [ex(id, "Pasas", "20 g"), ex(id, "Quark", "250 g")]),
  };
  const r = platosHabituales(dias, id);
  assert.equal(r.length, 2);
  assert.equal(r[0].veces, 3);
  assert.deepEqual(r[0].extras.map((e) => e.nombre), ["Pasas (20 g)", "Quark (250 g)"]);
  assert.equal(r[1].veces, 1);
});

test("platosHabituales: ignora otras comidas, comidas sin cerrar u omitidas y extras sin marcar", () => {
  const id = "A:c1";
  const dias = {
    "2026-12-10": dia("A:c2", [ex("A:c2", "Quark", "150 g")]),
    "2026-12-11": { hechas: {}, extras: [ex(id, "Quark", "150 g")], checked: { [`${id}::extra::Quark`]: true } },
    "2026-12-12": dia(id, [ex(id, "Quark", "150 g")], { omitidas: [id] }),
    "2026-12-13": { hechas: { [id]: true }, extras: [ex(id, "Quark", "150 g")], checked: {} },
  };
  assert.deepEqual(platosHabituales(dias, id), []);
});

test("platosHabituales: desempata por el más reciente y respeta n", () => {
  const id = "A:c3";
  const dias = {
    "2026-12-10": dia(id, [ex(id, "Palta", "1 und")]),
    "2026-12-11": dia(id, [ex(id, "Huevo entero", "2 und")]),
  };
  const r = platosHabituales(dias, id, { n: 1 });
  assert.equal(r.length, 1);
  assert.equal(r[0].extras[0].nombre, "Huevo entero (2 und)");
});

test("cantidadDeNombre", () => {
  assert.equal(cantidadDeNombre("Quark vainilla (150 g)"), "150 g");
  assert.equal(cantidadDeNombre("Leche (250ml)"), "250ml");
  assert.equal(cantidadDeNombre("Palta"), "");
});
