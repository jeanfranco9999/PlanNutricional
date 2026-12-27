import { test } from "node:test";
import assert from "node:assert/strict";
import { validarMedida, limpiarRegistro, alturaCm, grasaNavy, composicion, pesoCercano, puntos, lectura } from "../src/lib/cuerpo.js";

test("validarMedida: coma decimal, rangos por campo y vacío", () => {
  assert.equal(validarMedida("84,5", "cintura"), 84.5);
  assert.equal(validarMedida("", "cintura"), null);
  assert.equal(validarMedida("5", "cintura"), null);
  assert.equal(validarMedida("38", "cuello"), 38);
  assert.equal(validarMedida("90", "cuello"), null);
});

test("limpiarRegistro: guarda solo lo válido (todo es opcional); vacío → null", () => {
  assert.deepEqual(limpiarRegistro({ cintura: "88", cuello: "", brazo: "abc", pecho: "100,5" }), { cintura: 88, pecho: 100.5 });
  assert.equal(limpiarRegistro({ cintura: "", cuello: "" }), null);
});

test("alturaCm: acepta metros o centímetros", () => {
  assert.equal(alturaCm("1.78"), 178);
  assert.equal(alturaCm("1,78"), 178);
  assert.equal(alturaCm("178"), 178);
  assert.equal(alturaCm(""), null);
});

test("grasaNavy: valor conocido y casos sin datos", () => {
  // 178 cm, cintura 90, cuello 38 → ~19 %
  const p = grasaNavy({ cintura: 90, cuello: 38 }, "1.78");
  assert.ok(p > 17 && p < 21, String(p));
  assert.equal(grasaNavy({ cintura: 90 }, "1.78"), null);          // sin cuello
  assert.equal(grasaNavy({ cintura: 90, cuello: 38 }, ""), null);  // sin altura
  assert.equal(grasaNavy({ cintura: 35, cuello: 38 }, "1.78"), null);
  assert.ok(grasaNavy({ cintura: 85, cuello: 38 }, "1.78") < p);   // menos cintura → menos grasa
});

test("composicion y pesoCercano", () => {
  assert.deepEqual(composicion(90, 20), { grasaKg: 18, magraKg: 72 });
  assert.equal(composicion(0, 20), null);
  const pesos = { "2026-12-10": 90, "2026-12-14": 89 };
  assert.equal(pesoCercano(pesos, "2026-12-12"), 90);
  assert.equal(pesoCercano(pesos, "2026-12-30"), null);
});

const pts = (a, b, pesoA, pesoB) => puntos({ "2026-12-01": a, "2026-12-22": b }, { "2026-12-01": pesoA, "2026-12-22": pesoB }, "1.78");

test("lectura: sin dos medidas separadas no concluye", () => {
  assert.equal(lectura(puntos({ "2026-12-20": { cintura: 90 } }, {}, "1.78")).ok, false);
  assert.equal(lectura(puntos({ "2026-12-18": { cintura: 90 }, "2026-12-22": { cintura: 89 } }, {}, "1.78")).ok, false);
});

test("lectura: cintura baja con peso que sube → grasa baja y músculo sube", () => {
  const l = lectura(pts({ cintura: 92 }, { cintura: 89 }, 89, 90.2));
  assert.equal(l.ok, true);
  assert.equal(l.cambios.cintura, -3);
  assert.match(l.texto, /grasa/);
  assert.match(l.texto, /músculo/);
});

test("lectura: cintura igual y peso sube → músculo o agua; cintura y peso suben → ojo calorías", () => {
  assert.match(lectura(pts({ cintura: 90 }, { cintura: 90.4 }, 89, 90.5)).texto, /músculo o agua/);
  assert.match(lectura(pts({ cintura: 90 }, { cintura: 92 }, 89, 90.5)).texto, /calorías/);
});

test("lectura: funciona con solo brazo (sin cintura ni cuello)", () => {
  const l = lectura(puntos({ "2026-12-01": { brazo: 35 }, "2026-12-22": { brazo: 36.5 } }, {}, "1.78"));
  assert.equal(l.ok, true);
  assert.match(l.texto, /brazo creció/);
});
