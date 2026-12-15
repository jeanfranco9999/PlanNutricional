import { test } from "node:test";
import assert from "node:assert/strict";
import { armarRespaldo, leerRespaldo } from "../src/lib/respaldo.js";

const falso = (m) => { const ks = Object.keys(m); return { length: ks.length, key: (i) => ks[i], getItem: (k) => m[k] }; };
const estado = { version: 5, fecha: "2026-12-14", checked: { a: true }, dias: { "2026-12-13": {} }, pesos: { "2026-12-14": 88.5 } };

test("armarRespaldo: solo claves plannut* y se puede leer de vuelta", () => {
  const txt = armarRespaldo(falso({ plannut_v1: JSON.stringify(estado), plannut_ingredientes_custom: '[{"nombre":"X"}]', otra: "no" }));
  const r = leerRespaldo(txt);
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.datos).sort(), ["plannut_ingredientes_custom", "plannut_v1"]);
  assert.deepEqual(r.resumen, { dias: 1, pesos: 1, productos: 1, fecha: "2026-12-14" });
});

test("leerRespaldo acepta JSON.stringify(localStorage) y valores ya parseados", () => {
  assert.equal(leerRespaldo(JSON.stringify({ plannut_v1: JSON.stringify(estado), x: "1" })).ok, true);
  assert.equal(leerRespaldo(JSON.stringify({ plannut_v1: estado })).ok, true);
});

test("leerRespaldo rechaza texto inválido o sin datos", () => {
  assert.equal(leerRespaldo("hola").ok, false);
  assert.equal(leerRespaldo("[]").ok, false);
  assert.equal(leerRespaldo("{}").ok, false);
  assert.equal(leerRespaldo(JSON.stringify({ plannut_v1: "{roto" })).ok, false);
});
