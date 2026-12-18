import { test } from "node:test";
import assert from "node:assert/strict";
import { itemsDeExtras, macrosCombo, extraDeItem, alternativas, nombreSugerido, cantidadDe, conCantidad, unidadInicial, conUnidad } from "../src/lib/misCombos.js";
import { todosLosAlimentos } from "../src/lib/buscador.js";

const custom = [
  { nombre: "Quark vainilla", p: 12, c: 1, g: 0, k: 54 },
  { nombre: "Pasas", p: 2, c: 79, g: 1, k: 290 },
  { nombre: "Durazno", p: 0.9, c: 10, g: 0, k: 39 },
  { nombre: "Yogurt Griego natural", p: 6, c: 7, g: 0, k: 53 },
];
const alimentos = todosLosAlimentos(custom);
const extras = [
  { key: "A:c3::extra::mio::Quark vainilla", nombre: "Quark vainilla (150 g)", vals: { p: 18, c: 1.5, g: 0, k: 81 } },
  { key: "A:c3::extra::mio::Pasas", nombre: "Pasas (20 g)", vals: { p: 0.4, c: 15.8, g: 0.2, k: 58 } },
  { key: "A:c3::extra::Huevo entero", nombre: "Huevo entero (2 und)", vals: { p: 12, c: 1, g: 10, k: 148 } },
  { key: "A:c1::extra::mio::Pasas", nombre: "Pasas (50 g)", vals: { p: 1, c: 40, g: 0.5, k: 145 } }, // otra comida
];

test("itemsDeExtras: solo la comida pedida, con gramos, unidades y origen", () => {
  const it = itemsDeExtras(extras, "A:c3", alimentos);
  assert.deepEqual(it.map((x) => [x.nombre, x.gramos, x.origen]), [["Quark vainilla", 150, "mio"], ["Pasas", 20, "mio"], ["Huevo entero", 120, "cat"]]);
  assert.equal(it[2].porUnidad, 60);
  assert.equal(cantidadDe(it[2]), 2);
});

test("itemsDeExtras: producto ya borrado → macros deducidos de lo registrado; sin cantidad → se omite", () => {
  const it = itemsDeExtras([{ key: "A:c3::extra::libre::Raro", nombre: "Raro (50g)", vals: { p: 5, c: 10, g: 2, k: 80 } },
    { key: "A:c3::extra::libre::Sin", nombre: "Sin cantidad", vals: { p: 1, c: 1, g: 1, k: 1 } }], "A:c3", []);
  assert.equal(it.length, 1);
  assert.deepEqual(it[0].por100, { p: 10, c: 20, g: 4, k: 160 });
});

test("macrosCombo, extraDeItem (misma clave que la lista) y cambio de cantidad", () => {
  const it = itemsDeExtras(extras, "A:c3", alimentos);
  assert.equal(macrosCombo(it.slice(0, 2)).k, 81 + 58);
  assert.deepEqual(extraDeItem(it[0], "A:c5"), { key: "A:c5::extra::mio::Quark vainilla", nombre: "Quark vainilla (150g)", vals: { p: 18, c: 1.5, g: 0, k: 81 } });
  assert.equal(extraDeItem(it[2], "A:c5").nombre, "Huevo entero (2 und)");
  assert.equal(extraDeItem(it[2], "A:c5").key, "A:c5::extra::Huevo entero");
  assert.equal(conCantidad(it[2], 3).gramos, 180);
  assert.equal(nombreSugerido(it.slice(0, 2)), "Quark vainilla + Pasas");
});

test("alternativas: parecidas en perfil y densidad, con cantidad que iguala el macro principal", () => {
  const q = itemsDeExtras(extras, "A:c3", alimentos)[0]; // Quark 150 g → 18 g P
  const alt = alternativas(q, alimentos, { n: 4 });
  assert.ok(alt.length > 0);
  assert.ok(!alt.some((a) => a.nombre === "Quark vainilla"));
  const quark = alt.find((a) => a.nombre === "Yogur Quark"); // 12 g P/100 g igual que el original → misma cantidad
  assert.ok(quark && quark.gramos === 150);
  assert.ok(alt.every((a) => a.por100.p * a.gramos / 100 > 15 && a.por100.p * a.gramos / 100 < 21), "todas aportan ~18 g de proteína");
  const pasas = itemsDeExtras(extras, "A:c3", alimentos)[1];
  assert.ok(!alternativas(pasas, alimentos, { n: 20 }).some((a) => a.nombre === "Durazno"), "una fruta fresca no reemplaza a las pasas (densidad muy distinta)");
});

test("alternativas excluye lo que ya está en el combo", () => {
  const q = itemsDeExtras(extras, "A:c3", alimentos)[0];
  const alt = alternativas(q, alimentos, { excluir: ["Yogur Quark"], n: 20 });
  assert.ok(!alt.some((a) => a.nombre === "Yogur Quark"));
});

test("líquidos: un combo con leche guarda y agrega en ml", () => {
  const al = todosLosAlimentos([{ nombre: "Leche descremada", p: 3, c: 5, g: 0, k: 34 }]);
  const it = itemsDeExtras([{ key: "A:c1::extra::mio::Leche descremada", nombre: "Leche descremada (250ml)", vals: { p: 8, c: 12, g: 0, k: 85 } }], "A:c1", al);
  assert.equal(it[0].gramos, 250);
  assert.equal(it[0].ml, true);
  assert.equal(extraDeItem(it[0], "A:c2").nombre, "Leche descremada (250ml)");
});

test("conUnidad: de unidades a g/ml y entre g y ml", () => {
  const huevo = { nombre: "Huevo entero", gramos: 120, por100: { p: 10, c: 1, g: 8, k: 123 }, origen: "cat", porUnidad: 60 };
  assert.equal(unidadInicial(huevo), "und");
  const enG = conUnidad(huevo, 90, "g");
  assert.equal(enG.gramos, 90);
  assert.equal(enG.porUnidad, undefined);
  assert.equal(extraDeItem(enG, "A:c1").nombre, "Huevo entero (90g)");
  assert.equal(conUnidad(huevo, 3, "und").gramos, 180);
  const leche = { nombre: "Leche", gramos: 100, por100: { p: 3, c: 5, g: 0, k: 34 }, origen: "cat" };
  assert.equal(extraDeItem(conUnidad(leche, 250, "ml"), "A:c1").nombre, "Leche (250ml)");
  assert.equal(extraDeItem(conUnidad({ ...leche, ml: true }, 250, "g"), "A:c1").nombre, "Leche (250g)");
});
