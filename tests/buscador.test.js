import { test } from "node:test";
import assert from "node:assert/strict";
import { listaUnificada, todosLosAlimentos } from "../src/lib/buscador.js";

const catalogo = {
  proteina: [{ label: "Pechuga de pollo", emoji: "🍗", p: 23, c: 0, g: 2, k: 110 }, { label: "Huevo entero", emoji: "🥚", p: 10, c: 1, g: 8, k: 123, porUnidad: 60 }],
  carbo: [{ label: "Arroz cocido", emoji: "🍚", p: 3, c: 28, g: 0, k: 130 }],
};
const base = [{ nombre: "Papaya", p: 0.5, c: 11, g: 0, k: 43, alias: ["lechosa"] }, { nombre: "Pechuga de pollo", p: 23, c: 0, g: 2, k: 110 }];
const custom = [{ nombre: "Rapiditas", p: 7, c: 57, g: 9, k: 329 }, { nombre: "Pechuga de pollo", p: 24, c: 0, g: 3, k: 120 }];
const F = { catalogo, base };

test("unifica sin duplicados: ⭐ mío gana sobre catálogo y base", () => {
  const t = todosLosAlimentos(custom, F);
  assert.equal(t.filter((x) => x.nombre === "Pechuga de pollo").length, 1);
  assert.equal(t.find((x) => x.nombre === "Pechuga de pollo").origen, "mio");
  assert.equal(t.find((x) => x.nombre === "Huevo entero").porcion.esUnidad, true);
});

test("sin búsqueda: 'todo' = míos + catálogo del plan (sin el catálogo base)", () => {
  const nombres = listaUnificada(custom, "todo", "", F).map((x) => x.nombre);
  assert.deepEqual(nombres.slice(0, 2), ["Rapiditas", "Pechuga de pollo"]);
  assert.ok(!nombres.includes("Papaya"));
});

test("buscar incluye el catálogo base, sin tildes y con alias", () => {
  assert.deepEqual(listaUnificada([], "todo", "PAPAYA", F).map((x) => x.nombre), ["Papaya"]);
  assert.deepEqual(listaUnificada([], "todo", "lechosa", F).map((x) => x.nombre), ["Papaya"]);
});

test("filtros: míos y categoría", () => {
  assert.deepEqual(listaUnificada(custom, "mios", "", F).map((x) => x.nombre), ["Rapiditas", "Pechuga de pollo"]);
  assert.deepEqual(listaUnificada(custom, "carbo", "", F).map((x) => x.nombre), ["Arroz cocido"]);
});

test("al buscar, los que empiezan con lo escrito van primero", () => {
  const r = listaUnificada([{ nombre: "Salsa de huevo", p: 1, c: 1, g: 1, k: 1 }], "todo", "huevo", F).map((x) => x.nombre);
  assert.deepEqual(r, ["Huevo entero", "Salsa de huevo"]);
});
