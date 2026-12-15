import { test } from "node:test";
import assert from "node:assert/strict";
import { armarRespaldo, leerRespaldo, fusionarProductos, sembrarProductos } from "../src/lib/respaldo.js";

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

test("solo productos: se acepta y se fusiona sin perder los actuales", () => {
  const r = leerRespaldo(JSON.stringify({ plannut_ingredientes_custom: [{ nombre: "Avena", p: 13, c: 67, g: 7, k: 389 }] }));
  assert.equal(r.ok, true);
  assert.equal(r.soloProductos, true);
  const f = fusionarProductos([{ nombre: "avena", p: 1, c: 1, g: 1, k: 1 }, { nombre: "Pan", p: 9, c: 50, g: 3, k: 265 }], r.productos);
  assert.deepEqual(f.map((x) => x.nombre), ["Avena", "Pan"]);
  assert.equal(f[0].p, 13);
});

test("sembrarProductos: una sola vez, sin pisar los que ya hay y sin resucitar borrados", () => {
  const semilla = [{ nombre: "Avena", p: 13, c: 67, g: 7, k: 389 }, { nombre: "Pan", p: 9, c: 50, g: 3, k: 265 }];
  const a = sembrarProductos([{ nombre: "avena", p: 1, c: 1, g: 1, k: 1 }], semilla, false);
  assert.equal(a.sembrado, true);
  assert.deepEqual(a.productos.map((x) => x.nombre), ["avena", "Pan"]);
  const b = sembrarProductos([], semilla, true); // ya se sembró y los borraste
  assert.equal(b.sembrado, false);
  assert.deepEqual(b.productos, []);
});
