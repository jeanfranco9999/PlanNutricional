import { test } from "node:test";
import assert from "node:assert/strict";
import { migrar, cerrarDiaSiCambio, consumidoDelPlan, resumenHistorial, VERSION } from "../src/state/migracion.js";
import { metasEfectivas, textoPerfil, proteinaPorKg, kcalSegunMacros } from "../src/lib/metas.js";
import { fechaISO } from "../src/lib/fechas.js";
import { METAS } from "../src/data/planes.js";

const metaFija = () => ({ p: 100, c: 200, g: 50, k: 2000 });

test("migrar v1 → actual prefija claves con el plan y conserva lo del día", () => {
  const v1 = { modo: "B", checked: { "c2-Pollo-plato::Arroz": true }, macros: { "c2-Pollo-plato::Arroz": { p: 1 } }, cantidades: { "c2-Pollo-plato__Arroz": "100" }, extras: [{ key: "d1::extra::Palta", nombre: "Palta", vals: {} }] };
  const s = migrar(v1, "2026-11-08");
  assert.equal(s.version, VERSION);
  assert.ok(s.checked["B:c2-Pollo-plato::Arroz"]);
  assert.equal(s.cantidades["B:c2-Pollo-plato__Arroz"], "100");
  assert.equal(s.extras[0].key, "B:d1::extra::Palta");
  assert.equal(s.fecha, "2026-11-08");
  assert.deepEqual(s.historial, []);
});

test("migrar v2 → actual no toca las claves de filas", () => {
  const s = migrar({ version: 2, modo: "A", checked: { "A:c1-x::y": true }, macros: {}, extras: [], cantidades: {} }, "2026-11-08");
  assert.ok(s.checked["A:c1-x::y"]);
  assert.equal(s.version, VERSION);
});

test("consumidoDelPlan solo suma el plan pedido", () => {
  const macros = { "A:c1::x": { p: 10, c: 0, g: 0, k: 40 }, "B:c1::x": { p: 99, c: 0, g: 0, k: 0 } };
  assert.deepEqual(consumidoDelPlan(macros, "A"), { p: 10, c: 0, g: 0, k: 40 });
});

test("cerrarDiaSiCambio: mismo día no cambia nada", () => {
  const e = { fecha: "2026-11-08", modo: "A", act: "gym", macros: { "A:c1::x": { p: 5 } } };
  assert.equal(cerrarDiaSiCambio(e, "2026-11-08", metaFija), e);
});

test("cerrarDiaSiCambio: día nuevo guarda historial y vacía el tracking", () => {
  const e = { fecha: "2026-11-07", modo: "A", act: "rest", checked: { "A:c1::x": true }, macros: { "A:c1::x": { p: 30, c: 10, g: 5, k: 205 } }, extras: [], cantidades: { "A:c1__x": "50" }, historial: [] };
  const n = cerrarDiaSiCambio(e, "2026-11-08", metaFija);
  assert.equal(n.fecha, "2026-11-08");
  assert.deepEqual(n.checked, {});
  assert.deepEqual(n.cantidades, {});
  assert.equal(n.historial.length, 1);
  assert.deepEqual(n.historial[0], { fecha: "2026-11-07", modo: "A", act: "rest", consumido: { p: 30, c: 10, g: 5, k: 205 }, meta: metaFija() });
});

test("cerrarDiaSiCambio: un día sin marcas no se registra", () => {
  const n = cerrarDiaSiCambio({ fecha: "2026-11-07", modo: "A", act: "gym", macros: {}, historial: [] }, "2026-11-08", metaFija);
  assert.equal(n.historial.length, 0);
});

test("resumenHistorial", () => {
  const h = [
    { consumido: { p: 95 }, meta: { p: 100 } },
    { consumido: { p: 50 }, meta: { p: 100 } },
  ];
  assert.deepEqual(resumenHistorial(h), { dias: 2, diasMetaP: 1, promP: 73 });
  assert.deepEqual(resumenHistorial([]), { dias: 0, diasMetaP: 0, promP: 0 });
});

test("metasEfectivas aplica overrides válidos y conserva el resto", () => {
  const m = metasEfectivas(METAS, { A: { gym: { p: "190", c: "", k: "-5" } } });
  assert.equal(m.A.gym.p, 190);
  assert.equal(m.A.gym.c, METAS.A.gym.c);
  assert.equal(m.A.gym.k, METAS.A.gym.k);
  assert.deepEqual(m.B, METAS.B);
});

test("perfil y helpers", () => {
  assert.equal(textoPerfil({ altura: "1.78", peso: "84", diasGym: "4-5", entreno: "Entreno nocturno" }), "1.78 m · 84 kg · 4-5 días gym · Entreno nocturno");
  assert.equal(textoPerfil({ peso: "80" }), "80 kg");
  assert.equal(proteinaPorKg(178, 84), 2.1);
  assert.equal(proteinaPorKg(178, 0), null);
  assert.equal(kcalSegunMacros({ p: 100, c: 100, g: 10 }), 890);
});

test("fechaISO usa hora local", () => {
  assert.equal(fechaISO(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
});
