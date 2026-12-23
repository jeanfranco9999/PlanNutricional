// 🧑‍🍳 Armar con lo que tengo: meta de la comida, despensa y combos con la proteína elegida.
import { test } from "node:test";
import assert from "node:assert/strict";
import { metaDeComida, esProteina, armarComida, cantidadInicial, cantidadParaProteina, poolDespensa, agregarADespensa, quitarDeDespensa, buscarRef, DESPENSA_SUGERIDA } from "../src/lib/armar.js";
import { construirDiccionario } from "../src/lib/texto.js";
import { INGREDIENTES_CAT, CATALOGO_BASE } from "../src/data/catalogo.js";
import { PLANES } from "../src/data/planes.js";

const dic = construirDiccionario({ plan: INGREDIENTES_CAT, base: CATALOGO_BASE });
const desayuno = PLANES.A.comidas[0], almuerzo = PLANES.A.comidas[2];

test("meta de la comida: proteína = metaP y kcal coherentes; descanso baja carbos", () => {
  const gym = metaDeComida(almuerzo, "gym"), rest = metaDeComida(almuerzo, "rest");
  assert.equal(gym.p, almuerzo.metaP);
  assert.equal(gym.k, gym.p * 4 + gym.c * 4 + gym.g * 9);
  assert.ok(rest.c < gym.c);
  assert.equal(rest.p, gym.p);
});

test("todo lo sugerido para la despensa existe en el catálogo", () => {
  for (const n of DESPENSA_SUGERIDA) assert.ok(buscarRef(dic, n), n);
});

test("esProteina: carne molida y pollo sí; arroz y aceite no", () => {
  assert.ok(esProteina(buscarRef(dic, "Carne molida (res)")));
  assert.ok(esProteina(buscarRef(dic, "Pechuga de pollo")));
  assert.ok(!esProteina(buscarRef(dic, "Arroz blanco cocido")));
  assert.ok(!esProteina(buscarRef(dic, "Aceite (oliva/vegetal)")));
});

test("carne molida 50 g en el desayuno: completa con lo que tengo, sin repetir la carne", () => {
  const ref = buscarRef(dic, "Carne molida (res)");
  const meta = metaDeComida(desayuno, "gym");
  const despensa = ["Arroz blanco cocido", "Fideos cocidos", "Huevo entero", "Carne molida (res)"];
  const r = armarComida({ proteina: { ref, unidad: "g", cant: 50 }, meta, despensa, dic, preferidos: new Set() });
  assert.equal(r.proteina.gramos, 50);
  assert.equal(r.falta.p, Math.round((meta.p - r.proteina.vals.p) * 10) / 10);
  assert.ok(r.combos.length > 0);
  const permitidos = new Set(["Arroz blanco cocido", "Fideos cocidos", "Huevo entero"]);
  for (const c of r.combos) for (const it of c.items) assert.ok(permitidos.has(it.nombre), it.nombre);
  // el mejor combo acerca los carbos de la comida (falta ~90 g C)
  assert.ok(r.combos[0].total.c > r.falta.c * 0.7);
});

test("sin despensa no hay combos (y no rompe)", () => {
  const ref = buscarRef(dic, "Pechuga de pollo");
  const r = armarComida({ proteina: { ref, unidad: "g", cant: 150 }, meta: metaDeComida(almuerzo), despensa: [], dic });
  assert.deepEqual(r.combos, []);
});

test("poolDespensa ignora nombres que no existen y duplicados", () => {
  const pool = poolDespensa(["Arroz blanco cocido", "arroz", "Cosa rara"], dic);
  assert.equal(pool.length, 1);
});

test("cantidades: inicial y para llegar a la proteína", () => {
  assert.deepEqual(cantidadInicial(buscarRef(dic, "Huevo entero")), { unidad: "und", cant: 2 });
  assert.deepEqual(cantidadInicial(buscarRef(dic, "Carne molida (res)")), { unidad: "g", cant: 100 });
  const x = cantidadParaProteina(buscarRef(dic, "Pechuga de pollo"), 46);
  assert.equal(x.unidad, "g");
  assert.equal(x.cant, 200);
});

test("despensa: agregar sin repetir (sin importar tildes/mayúsculas) y quitar", () => {
  let d = agregarADespensa([], "Fideos cocidos");
  d = agregarADespensa(d, "fideos COCIDOS");
  assert.deepEqual(d, ["Fideos cocidos"]);
  assert.deepEqual(quitarDeDespensa(d, "Fideos cocidos"), []);
});

test("sin elegir proteína: arma la comida entera con lo que tengo y descuenta lo ya comido", () => {
  const meta = metaDeComida(desayuno, "gym");
  const despensa = ["Huevo entero", "Avena", "Plátano", "Leche descremada", "Camote cocido"];
  const r = armarComida({ meta, ya: { p: 26, c: 0, g: 15, k: 297 }, despensa, dic, preferidos: new Set() });
  assert.equal(r.proteina, null);
  assert.equal(r.falta.p, meta.p - 26);
  assert.ok(r.combos.length > 0);
  assert.ok(r.combos[0].items.every((it) => it.cant > 0 && it.texto));
});

test("combinaciones: avena solo con leche/yogur, yogur con fruta, rapiditas con proteína; camote y fideos solos", async () => {
  const { evaluarCombo, requisitos } = await import("../src/lib/combinar.js");
  assert.deepEqual(requisitos("Camote cocido"), []);
  assert.deepEqual(requisitos("Fideos cocidos"), []);
  assert.equal(evaluarCombo(["Avena"]).faltan, 1);
  assert.equal(evaluarCombo(["Avena", "Leche uht"]).faltan, 0);
  assert.equal(evaluarCombo(["Yogur griego Yoleit", "Avena"]).faltan, 1);          // al yogur le falta fruta
  assert.equal(evaluarCombo(["Yogur griego Yoleit", "Avena", "Plátano"]).faltan, 0); // batido
  assert.equal(evaluarCombo(["Rapiditas cero"]).faltan, 1);
  assert.equal(evaluarCombo(["Rapiditas cero", "Queso live"]).faltan, 0);
  assert.equal(evaluarCombo(["Rapiditas cero"], ["Pechuga a la plancha"]).faltan, 0); // ya comiste pollo en esa comida
  assert.equal(evaluarCombo(["Fresa"]).faltan, 0);                                   // "fresa" no es "res"
});

test("armarComida nunca propone avena, yogur o rapiditas sin su compañero", async () => {
  const { evaluarCombo } = await import("../src/lib/combinar.js");
  const custom = [{ nombre: "Rapiditas cero", p: 9, c: 50, g: 6, k: 290, porcion: { g: 34, cant: 1 } }, { nombre: "Leche uht", p: 3.2, c: 4.8, g: 1.5, k: 46 }, { nombre: "Queso live", p: 20, c: 2, g: 10, k: 180 }];
  const d = construirDiccionario({ plan: INGREDIENTES_CAT, base: CATALOGO_BASE, custom });
  const despensa = ["Camote cocido", "Avena", "Palta", "Huevo entero", "Plátano", "Leche uht", "Yogur griego Yoleit", "Rapiditas cero", "Queso live", "Fideos cocidos"];
  const meta = metaDeComida(desayuno, "gym");
  for (const proteina of [null, { ref: buscarRef(d, "Pechuga de pollo"), unidad: "g", cant: 100 }, { ref: buscarRef(d, "Yogur griego Yoleit"), unidad: "g", cant: 150 }]) {
    const r = armarComida({ proteina, meta, despensa, dic: d, preferidos: new Set() });
    assert.ok(r.combos.length > 0);
    for (const c of r.combos) {
      const nombres = c.items.map((i) => i.nombre).concat(proteina ? [proteina.ref.nombre] : []);
      assert.equal(evaluarCombo(nombres).faltan, 0, nombres.join(" + "));
    }
    const rap = r.combos.flatMap((c) => c.items).find((i) => i.nombre === "Rapiditas cero");
    if (rap) assert.equal(rap.unidad, "und");
  }
});

test("Yoleit arándanos: está en el catálogo con su etiqueta y se puede comer solo (ya trae fruta)", async () => {
  const { evaluarCombo } = await import("../src/lib/combinar.js");
  const y = buscarRef(dic, "Yogur griego Yoleit arándanos");
  assert.ok(y);
  assert.deepEqual([y.p, y.c, y.g, y.k], [6.1, 8.3, 0, 59]);
  assert.equal(evaluarCombo(["Yogur griego Yoleit arándanos"]).faltan, 0);
  assert.equal(evaluarCombo(["Yogur griego Yoleit"]).faltan, 1);
});
