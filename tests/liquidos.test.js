import { test } from "node:test";
import assert from "node:assert/strict";
import { esLiquido, unidadMedida } from "../src/lib/liquidos.js";

test("esLiquido: por nombre, con tildes y con exclusiones", () => {
  for (const n of ["Leche UHT", "Pro Day Vainilla (Bebida Láctea)", "Leche descremada", "Jugo de naranja", "Aceite de oliva", "Café"]) assert.equal(esLiquido({ nombre: n }), true, n);
  for (const n of ["Pan blanco", "Mantequilla de maní", "Queso fresco", "Leche en polvo", "Avena", "Yogur Quark"]) assert.equal(esLiquido({ nombre: n }), false, n);
});

test("esLiquido: el campo ml explícito manda sobre el nombre", () => {
  assert.equal(esLiquido({ nombre: "Leche en polvo", ml: true }), true);
  assert.equal(esLiquido({ nombre: "Leche UHT", ml: false }), false);
  assert.equal(unidadMedida({ nombre: "Agua" }), "ml");
  assert.equal(unidadMedida({ nombre: "Arroz" }), "g");
});
