// Días completos (abrir y editar días anteriores), estado de cada comida y "Mis platos".
import { test } from "node:test";
import assert from "node:assert/strict";
import { migrar, cerrarDiaSiCambio, registroDelDia, aplicarEnDia, soloResumen, VERSION, DIA_VACIO } from "../src/state/migracion.js";
import { sumarDias, etiquetaDia } from "../src/lib/fechas.js";
import { idComida, claveComida, minutosInicio, indiceComidaActual, estadoComida, siguientePendiente, filasDePlatoPropio, nombreCorto, horaCorta, topAportes, topComidas, itemsMarcados } from "../src/lib/comidas.js";
import { macrosExcedidos } from "../src/lib/macros.js";
import { PLANES } from "../src/data/planes.js";

const meta = () => ({ p: 100, c: 200, g: 50, k: 2000 });
const hoy = "2026-12-08";

test("migrar v3 → v4: extras por comida y campos nuevos", () => {
  const v3 = { version: 3, fecha: hoy, modo: "A", act: "gym",
    checked: { "A:c3-Pollo::extra::Palta": true, "A:c3-Pollo-plato::Arroz": true }, macros: { "A:c3-Pollo::extra::Palta": { p: 2 } }, cantidades: {},
    extras: [{ key: "A:c3-Pollo::extra::Palta", nombre: "Palta (100g)", vals: { p: 2 } }], historial: [], config: { perfil: {}, metas: {} } };
  const s = migrar(v3, hoy);
  assert.equal(s.version, VERSION);
  assert.ok(s.checked["A:c3::extra::Palta"]);
  assert.ok(s.checked["A:c3-Pollo-plato::Arroz"]);
  assert.equal(s.extras[0].key, "A:c3::extra::Palta");
  assert.deepEqual([s.dias, s.misPlatos, s.eleccion, s.hechas], [{}, {}, {}, {}]);
});

test("cerrarDiaSiCambio guarda el día COMPLETO y su resumen", () => {
  const e = { version: 4, fecha: "2026-12-07", modo: "B", act: "rest", ...DIA_VACIO,
    checked: { "B:c2-Pollo-plato::Arroz": true }, macros: { "B:c2-Pollo-plato::Arroz": { p: 6, c: 62, g: 0, k: 270 } },
    hechas: { "B:c2": true }, dias: {}, historial: [] };
  const n = cerrarDiaSiCambio(e, hoy, meta);
  assert.equal(n.fecha, hoy);
  assert.deepEqual(n.checked, {});
  assert.deepEqual(n.hechas, {});
  assert.equal(n.modo, "B");
  assert.ok(n.dias["2026-12-07"].checked["B:c2-Pollo-plato::Arroz"]);
  assert.equal(n.dias["2026-12-07"].hechas["B:c2"], true);
  assert.deepEqual(n.historial[0].consumido, { p: 6, c: 62, g: 0, k: 270 });
});

test("registroDelDia y aplicarEnDia: editar un día pasado actualiza su resumen", () => {
  let e = cerrarDiaSiCambio({ version: 4, fecha: "2026-12-07", modo: "A", act: "gym", ...DIA_VACIO,
    checked: { "A:c1::extra::x": true }, macros: { "A:c1::extra::x": { p: 10, c: 0, g: 0, k: 40 } }, dias: {}, historial: [] }, hoy, meta);
  assert.equal(registroDelDia(e, "2026-12-07").macros["A:c1::extra::x"].p, 10);
  e = aplicarEnDia(e, "2026-12-07", (r) => ({ macros: { ...r.macros, "A:c3::extra::y": { p: 30, c: 0, g: 0, k: 120 } }, checked: { ...r.checked, "A:c3::extra::y": true } }), meta);
  assert.equal(e.historial[0].consumido.p, 40);
  assert.deepEqual(e.checked, {}); // hoy no se tocó
  // un día sin registro se crea al editarlo
  e = aplicarEnDia(e, "2026-12-05", () => ({ macros: { "A:c1::extra::z": { p: 5, c: 0, g: 0, k: 20 } } }), meta);
  assert.equal(e.historial.map((h) => h.fecha).join(), "2026-12-07,2026-12-05");
  // hoy se edita en el nivel superior
  e = aplicarEnDia(e, hoy, () => ({ modo: "B" }), meta);
  assert.equal(e.modo, "B");
});

test("soloResumen: días viejos sin registro completo", () => {
  const e = { fecha: hoy, dias: {}, historial: [{ fecha: "2026-11-20", consumido: { p: 1 }, meta: meta() }] };
  assert.equal(soloResumen(e, "2026-11-20"), true);
  assert.equal(soloResumen(e, "2026-11-21"), false);
  assert.equal(soloResumen(e, hoy), false);
});

test("fechas: sumarDias y etiquetaDia", () => {
  assert.equal(sumarDias("2026-12-01", -1), "2026-11-30");
  assert.equal(sumarDias("2026-12-31", 1), "2027-01-01");
  assert.equal(etiquetaDia(hoy, hoy), "Hoy");
  assert.equal(etiquetaDia("2026-12-07", hoy), "Ayer");
  assert.match(etiquetaDia("2026-12-01", hoy), /^[A-ZÁÉÍÓÚ]/);
});

test("comidas: ids, hora y comida de ahora", () => {
  const A = PLANES.A.comidas;
  assert.equal(idComida("A", A[0]), "A:d1");
  assert.equal(idComida("B", PLANES.B.comidas[1]), "B:c2");
  assert.equal(claveComida(A[2]), "c3");
  assert.equal(minutosInicio("10:00–11:00 pm · Post-entreno"), 1320);
  assert.equal(minutosInicio("11:00 am – 12:00 pm · Desayuno-almuerzo"), 660);
  assert.equal(indiceComidaActual(A, 7 * 60), 0);
  assert.equal(indiceComidaActual(A, 17 * 60), 2);
  assert.equal(nombreCorto(A[2]), "Almuerzo fuerte");
  assert.equal(horaCorta(A[0]), "10:00 am");
  for (const p of Object.values(PLANES)) for (const c of p.comidas) assert.notEqual(minutosInicio(c.hora), null, c.hora);
});

test("estadoComida y siguientePendiente", () => {
  const dia = { checked: { "A:c3-Pollo-plato::Arroz": true }, macros: { "A:c3-Pollo-plato::Arroz": { p: 5, k: 245 } }, hechas: { "A:d1": true, "A:c3": true } };
  assert.equal(estadoComida(dia, "A:d1"), "saltada");
  assert.equal(estadoComida(dia, "A:c3"), "hecha");
  assert.equal(estadoComida({ ...dia, hechas: {} }, "A:c3"), "en-curso");
  assert.equal(estadoComida(dia, "A:c2"), "pendiente");
  const A = PLANES.A.comidas;
  assert.equal(siguientePendiente(A, dia, "A", 0), 1);
  assert.equal(siguientePendiente(A, dia, "A", 3), 3);
  assert.equal(siguientePendiente(A, { hechas: { "A:d1": 1, "A:c2": 1, "A:c3": 1, "A:c4": 1 } }, "A", 0), null);
});

test("filasDePlatoPropio: solo lo marcado, con la cantidad editada, más los extras", () => {
  const filas = [
    { r: { ing: "Arroz blanco cocido", cant: "200 g", p: 5, c: 56, g: 0, k: 245 }, key: "k1", keyCant: "q1" },
    { r: { ing: "Pechuga a la plancha", cant: "200 g", p: 46, c: 0, g: 4, k: 220 }, key: "k2", keyCant: "q2" },
    { r: { ing: "Ensalada + aceite de oliva", cant: "libre + 1 cdta", p: 1, c: 5, g: 5, k: 65 }, key: "k3", keyCant: "q3" },
  ];
  const dia = { checked: { k1: true, k3: true }, macros: { k1: { p: 4, c: 42, g: 0, k: 195 }, k3: { p: 1, c: 5, g: 5, k: 65 } }, cantidades: { q1: "150", q3: "30" } };
  const extras = [{ nombre: "Palta (50g)", vals: { p: 1, c: 5, g: 8, k: 80 } }, { nombre: "Chicha", vals: { p: 0, c: 24, g: 0, k: 96 } }];
  assert.deepEqual(filasDePlatoPropio(filas, dia, extras), [
    { ing: "Arroz blanco cocido", cant: "150 g", p: 4, c: 42, g: 0, k: 195 },
    { ing: "Ensalada + aceite de oliva", cant: "libre + 1 cdta", p: 1, c: 5, g: 5, k: 65 },
    { ing: "Palta", cant: "50 g", p: 1, c: 5, g: 8, k: 80 },
    { ing: "Chicha", cant: "1 porción", p: 0, c: 24, g: 0, k: 96 },
  ]);
});

test("topAportes: suma el mismo alimento entre comidas y ordena de mayor a menor", () => {
  const dia = { checked: { "A:c1-X-plato::Arroz": true, "A:c2-X-plato::Arroz": true, "A:c2::extra::Palta": true, "A:c10-X-plato::Pollo": true },
    macros: { "A:c1-X-plato::Arroz": { g: 2 }, "A:c2-X-plato::Arroz": { g: 3 }, "A:c2::extra::Palta": { g: 15 }, "A:c10-X-plato::Pollo": { g: 40 } } };
  assert.deepEqual(topAportes(dia, ["A:c1", "A:c2"], "g"), [{ nombre: "Palta", val: 15 }, { nombre: "Arroz", val: 5 }]); // c10 no se cuela en c1
  assert.deepEqual(topAportes(dia, ["A:c2"], "g", 1), [{ nombre: "Palta", val: 15 }]);
});

test("topComidas ignora las omitidas", () => {
  const comidas = PLANES.A.comidas.slice(0, 2);
  const [a, b] = comidas.map((c) => idComida("A", c));
  const dia = { checked: { [`${a}-X::Y`]: true, [`${b}-X::Z`]: true }, macros: { [`${a}-X::Y`]: { k: 300 }, [`${b}-X::Z`]: { k: 500 } }, omitidas: [b] };
  assert.deepEqual(topComidas(dia, comidas, "A", "k"), [{ nombre: nombreCorto(comidas[0]), val: 300 }]);
});

test("macrosExcedidos: kcal solo si no es por carbos o grasa; la proteína no cuenta", () => {
  assert.deepEqual(macrosExcedidos({ p: -30, c: -2, g: -15, k: -200 }), [{ k: "g", exceso: 15 }]);
  assert.deepEqual(macrosExcedidos({ p: 0, c: 2, g: 1, k: -80 }), [{ k: "k", exceso: 80 }]);
  assert.deepEqual(macrosExcedidos({ p: -50, c: 10, g: 10, k: 10 }), []);
});

test("itemsMarcados junta filas del plan (con su cantidad) y extras en una lista, extras al final", () => {
  const dia = {
    checked: { "A:c3::extra::Palta": true, "A:c3-Pollo-plato::Arroz": true, "A:c3-Pollo-plato::Pollo": true, "A:c10-X-plato::Otro": true, "A:c3-Pollo-plato::Sin marcar": false },
    macros: { "A:c3::extra::Palta": { p: 1, k: 90 }, "A:c3-Pollo-plato::Arroz": { p: 4, c: 42, k: 185 }, "A:c3-Pollo-plato::Pollo": { p: 46, k: 220 } },
    extras: [{ key: "A:c3::extra::Palta", nombre: "Palta (100g)", vals: { p: 1, k: 90 } }],
    cantidades: { "A:c3-Pollo-plato__Arroz": "120" },
  };
  const filas = [
    { key: "A:c3-Pollo-plato::Arroz", keyCant: "A:c3-Pollo-plato__Arroz", r: { ing: "Arroz", cant: "150 g" } },
    { key: "A:c3-Pollo-plato::Pollo", keyCant: "A:c3-Pollo-plato__Pollo", r: { ing: "Pollo", cant: "200 g" } },
  ];
  const it = itemsMarcados(dia, "A:c3", filas);
  assert.deepEqual(it.map((x) => x.nombre), ["Arroz", "Pollo", "Palta (100g)"]); // c10 no se cuela
  assert.equal(it[0].cantidad, "120 g");   // cantidad editada
  assert.equal(it[1].cantidad, "200 g");   // la del plan
  assert.equal(it[2].extra, true);
  assert.equal(it[0].k, 185);
});
