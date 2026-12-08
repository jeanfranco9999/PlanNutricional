// Coherencia de los datos del plan: evita notas con números que no cuadran.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANES, METAS } from "../src/data/planes.js";
import { sumar } from "../src/lib/macros.js";

const todas = Object.values(PLANES).flatMap((plan) =>
  plan.comidas.flatMap((c) => c.opciones.map((o) => ({ plan: plan.id, c, o }))));
const nombre = ({ plan, c, o }) => `${plan} comida ${c.num} · ${o.label}`;

test("cada fila tiene macros numéricos y kcal coherentes con 4/4/9 (±20%)", () => {
  for (const x of todas) for (const r of [...x.o.plato, ...(x.o.batido || [])]) {
    for (const k of ["p", "c", "g", "k"]) assert.equal(typeof r[k], "number", `${nombre(x)} · ${r.ing}.${k}`);
    const calc = r.p * 4 + r.c * 4 + r.g * 9;
    assert.ok(Math.abs(calc - r.k) <= r.k * 0.2, `${nombre(x)} · ${r.ing}: k=${r.k} vs 4/4/9=${calc}`);
  }
});

test("los totales de proteína citados en las notas cuadran con las filas", () => {
  for (const x of todas) {
    const plato = sumar(x.o.plato).p;
    const total = sumar([...x.o.plato, ...(x.o.batido || [])]).p;
    const mTotal = x.o.nota.match(/(\d+)g (?:proteína )?total/);
    if (mTotal) assert.equal(Number(mTotal[1]), total, `${nombre(x)}: nota dice ${mTotal[1]}g total, filas suman ${total}g`);
    const mPlato = x.o.nota.match(/(\d+)g proteína en el plato/);
    if (mPlato) assert.equal(Number(mPlato[1]), plato, `${nombre(x)}: nota dice ${mPlato[1]}g en el plato, filas suman ${plato}g`);
  }
});

test("metaPollo coincide con la proteína de la fila de pollo", () => {
  for (const x of todas) {
    if (!x.o.metaPollo) continue;
    const fila = x.o.plato.find((r) => /pechuga/i.test(r.ing));
    assert.ok(fila, `${nombre(x)} tiene metaPollo pero no fila de pechuga`);
    assert.equal(fila.p, x.o.metaPollo, nombre(x));
  }
});

test("labels de opción únicos dentro de cada comida (se usan en las claves del estado)", () => {
  for (const plan of Object.values(PLANES)) for (const c of plan.comidas) {
    const labels = c.opciones.map((o) => o.label);
    assert.equal(new Set(labels).size, labels.length, `${plan.id} comida ${c.num}`);
  }
});

test("hay metas para cada plan y actividad", () => {
  for (const id of Object.keys(PLANES)) for (const act of ["gym", "rest"]) {
    for (const k of ["p", "c", "g", "k"]) assert.ok(METAS[id][act][k] > 0, `${id}.${act}.${k}`);
  }
});

test("el plan de un día de gym (primera opción de cada comida) cuadra con la meta (±10%)", () => {
  for (const plan of Object.values(PLANES)) {
    const dia = sumar(plan.comidas.flatMap((c) => [...c.opciones[0].plato, ...(c.opciones[0].batido || [])]));
    const m = METAS[plan.id].gym;
    assert.ok(Math.abs(dia.k - m.k) <= m.k * 0.1, `${plan.id}: plan ${dia.k} kcal vs meta ${m.k}`);
    assert.ok(dia.p >= m.p * 0.95, `${plan.id}: plan ${dia.p} g P vs meta ${m.p}`);
  }
});

test("las metas por defecto cuadran con 4/4/9 (±3%)", () => {
  for (const id of Object.keys(METAS)) for (const act of ["gym", "rest"]) {
    const m = METAS[id][act];
    assert.ok(Math.abs(m.p * 4 + m.c * 4 + m.g * 9 - m.k) <= m.k * 0.03, `${id}.${act}`);
  }
});
