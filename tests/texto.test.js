import { test } from "node:test";
import assert from "node:assert/strict";
import { construirDiccionario, interpretarTexto, conCantidad, nombreExtra, calcular } from "../src/lib/texto.js";
import { INGREDIENTES_CAT, CATALOGO_BASE } from "../src/data/catalogo.js";

const dic = construirDiccionario({ plan: INGREDIENTES_CAT, base: CATALOGO_BASE });
const leer = (t, d = dic) => interpretarTexto(t, d);

test("2 huevos y una palta → unidades, con macros", () => {
  const [h, p] = leer("Comí 2 huevos y una palta");
  assert.equal(h.ref.nombre, "Huevo entero"); assert.equal(h.unidad, "und"); assert.equal(h.cant, 2);
  assert.equal(h.gramos, 120);
  assert.equal(h.vals.p, 12); // 10 g P por 100 g × 120 g (valores del plan)
  assert.equal(p.cant, 1); assert.ok(/palta/i.test(p.ref.nombre));
  assert.equal(nombreExtra(h), "Huevo entero (2 und)");
});

test("gramos, kilos y decimales con coma", () => {
  const [a, b, c] = leer("200 g de arroz, 150 gramos de pechuga y 0,5 kg de papa");
  assert.equal(a.ref.nombre, "Arroz cocido"); assert.equal(a.cant, 200); assert.equal(a.unidad, "g");
  assert.equal(b.ref.nombre, "Pechuga de pollo"); assert.equal(b.cant, 150);
  assert.equal(c.cant, 500); assert.ok(/papa/i.test(c.ref.nombre));
});

test("medidas caseras usan el peso del alimento o uno genérico, y quedan como estimado", () => {
  const [a, b, c] = leer("una cucharada de aceite, media taza de arroz y 2 cucharadas de miel");
  assert.equal(a.cant, 14); assert.equal(a.aprox, true);
  assert.equal(b.cant, 80); // media taza × 160 g
  assert.equal(c.cant, 42);
});

test("números en palabras, 'y medio' y fracciones", () => {
  assert.equal(leer("dos huevos")[0].cant, 2);
  assert.equal(leer("2 y medio huevos")[0].cant, 2.5);
  assert.equal(leer("1/2 palta")[0].cant, 0.5);
  assert.equal(leer("taza y media de avena")[0].cant, 135);
});

test("sin cantidad: una unidad o 100 g, marcado", () => {
  const [a, b] = leer("palta y arroz");
  assert.equal(a.estado, "sin-cantidad"); assert.equal(a.unidad, "und"); assert.equal(a.cant, 1);
  assert.equal(b.estado, "sin-cantidad"); assert.equal(b.cant, 100); assert.equal(b.aprox, true);
});

test("cantidad después del nombre y unidad pegada", () => {
  const [a] = leer("arroz 200g");
  assert.equal(a.cant, 200);
});

test("no inventa: lo que no conoce queda como no-encontrado", () => {
  const [a, b] = leer("3 xilofones y 2 huevos");
  assert.equal(a.estado, "no-encontrado");
  assert.equal(b.estado, "ok");
});

test("productos guardados (⭐) ganan y usan su porción", () => {
  const d = construirDiccionario({ plan: INGREDIENTES_CAT, base: CATALOGO_BASE,
    custom: [{ nombre: "Cereal life protein", p: 20, c: 60, g: 5, k: 380, porcion: { g: 28, cant: 1, unidad: "pieza" } }] });
  const [a] = leer("3 piezas de cereal life", d);
  assert.equal(a.ref.nombre, "Cereal life protein");
  assert.equal(a.unidad, "und"); assert.equal(a.gramos, 84);
});

test("editar la cantidad recalcula los macros", () => {
  const [h] = leer("2 huevos");
  const x = conCantidad(h, 3);
  assert.equal(x.gramos, 180); assert.equal(x.aprox, false);
  assert.equal(calcular(x).vals.p, 18);
});

test("texto vacío o solo verbo no devuelve nada", () => {
  assert.deepEqual(leer(""), []);
  assert.deepEqual(leer("comí"), []);
});

test("frutas comunes están en el catálogo (papaya, piña con o sin tilde)", () => {
  const [a] = leer("200 g de papaya");
  assert.equal(a.ref.nombre, "Papaya"); assert.equal(a.vals.k, 86);
  assert.equal(leer("100 g de pina")[0].ref.nombre, "Piña");
});

test("'papaya' no se confunde con 'papa'", () => {
  assert.equal(leer("papaya")[0].ref.nombre, "Papaya");
  assert.match(leer("200 g de papa")[0].ref.nombre, /^Papa amarilla/);
});
