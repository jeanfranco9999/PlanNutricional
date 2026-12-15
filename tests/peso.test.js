import { test } from "node:test";
import assert from "node:assert/strict";
import { validarPeso, serieDePesos, tendencia, ritmoSemanal, sugerirAjuste, ajustarMetas, MIN_KCAL } from "../src/lib/peso.js";
import { metasEfectivas } from "../src/lib/metas.js";
import { METAS } from "../src/data/planes.js";
import { sumarDias } from "../src/lib/fechas.js";
import { migrar, VERSION } from "../src/state/migracion.js";

const HOY = "2026-12-14";
/** Serie de n días terminando hoy, bajando `porSemana` kg/semana desde `inicio` kg. */
const pesosQueBajan = (n, inicio, porSemana) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [sumarDias(HOY, -(n - 1 - i)), Math.round((inicio - (porSemana / 7) * i) * 10) / 10]));

test("validarPeso: acepta coma, redondea y rechaza lo absurdo", () => {
  assert.equal(validarPeso("85,44"), 85.4);
  assert.equal(validarPeso(86), 86);
  assert.equal(validarPeso("8"), null);
  assert.equal(validarPeso(""), null);
  assert.equal(validarPeso("abc"), null);
  assert.equal(validarPeso("500"), null);
});

test("tendencia: pendiente en kg/semana y peso estimado actual", () => {
  const s = serieDePesos(pesosQueBajan(15, 90, 0.7));
  const t = tendencia(s);
  assert.ok(Math.abs(t.kgSemana + 0.7) < 0.05, String(t.kgSemana));
  assert.equal(t.n, 15);
  assert.equal(tendencia(s.slice(0, 1)), null);
});

test("ritmoSemanal: pide al menos 5 registros en 10 días", () => {
  assert.equal(ritmoSemanal(pesosQueBajan(4, 90, 0.5), HOY).ok, false);
  assert.equal(ritmoSemanal(pesosQueBajan(12, 90, 0.5), HOY).ok, true);
  // solo cuenta lo posterior al último ajuste
  assert.equal(ritmoSemanal(pesosQueBajan(12, 90, 0.5), HOY, sumarDias(HOY, -3)).ok, false);
});

const ef = metasEfectivas(METAS, {});

test("sugerirAjuste: estancado → baja 150 kcal; muy rápido → sube; buen ritmo → nada", () => {
  const lento = sugerirAjuste(ritmoSemanal(pesosQueBajan(14, 88, 0.05), HOY), ef);
  assert.equal(lento.tipo, "lento"); assert.equal(lento.deltaKcal, -160);
  const rapido = sugerirAjuste(ritmoSemanal(pesosQueBajan(14, 90, 1.5), HOY), ef);
  assert.equal(rapido.tipo, "rapido"); assert.equal(rapido.deltaKcal, 160);
  const bien = sugerirAjuste(ritmoSemanal(pesosQueBajan(14, 88, 0.5), HOY), ef);
  assert.equal(bien.tipo, "bien"); assert.equal(bien.deltaKcal, 0);
  assert.equal(sugerirAjuste(ritmoSemanal({}, HOY), ef).tipo, "datos");
});

test("sugerirAjuste: no baja de las kcal mínimas", () => {
  const bajas = metasEfectivas(METAS, { A: { rest: { k: 1650 } } });
  const r = sugerirAjuste(ritmoSemanal(pesosQueBajan(14, 88, 0), HOY), bajas);
  assert.equal(r.tipo, "limite"); assert.equal(r.deltaKcal, 0);
  assert.ok(MIN_KCAL >= 1500);
});

test("ajustarMetas: cambia solo carbos y mantiene kcal coherentes", () => {
  const n = ajustarMetas(ef, -160);
  for (const plan of Object.keys(ef)) for (const act of Object.keys(ef[plan])) {
    const a = ef[plan][act], b = n[plan][act];
    assert.equal(b.p, a.p); assert.equal(b.g, a.g);
    assert.equal(b.c, a.c - 40);
    assert.equal(b.k, a.k - 160);
  }
});

test("migrar v4 → v5 agrega pesos sin tocar lo demás", () => {
  const m = migrar({ version: 4, fecha: HOY, modo: "A", checked: { x: true }, dias: {}, historial: [], misPlatos: {}, config: { perfil: {}, metas: {} } }, HOY);
  assert.equal(m.version, VERSION);
  assert.deepEqual(m.pesos, {});
  assert.deepEqual(m.checked, { x: true });
});
