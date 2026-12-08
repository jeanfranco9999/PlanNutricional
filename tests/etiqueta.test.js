// Lectura de etiquetas nutricionales: casos reales de OCR (Tesseract.js, modelo spa best_int)
// guardados en tests/fixtures/. El de Yoleit sale de una foto de celular real (vaso curvo,
// fondo celeste, dedo tapando parte de la tabla).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leerEtiqueta, mejorLectura, porcionDe, preprocesar, puntajeLectura } from "../src/lib/etiqueta.js";

const fixture = (n) => JSON.parse(readFileSync(new URL(`./fixtures/ocr-${n}.json`, import.meta.url)));
const leer = (n) => { const d = fixture(n); return leerEtiqueta(d.words, d.text); };
const cerca = (r, esperado) => {
  for (const [k, v] of Object.entries(esperado)) assert.ok(Math.abs(r.por100[k] - v) <= 0.15, `${k}: ${r.por100[k]} vs ${v}`);
};

test("Yoleit (foto real): 53.1 kcal · 6.3 P · 6.6 C · 0 G por 100 g, porción 200 g", () => {
  const r = mejorLectura([leer("yoleit-raw3"), leer("yoleit-pre11")]);
  cerca(r, { k: 53.1, p: 6.3, c: 6.6, g: 0 });
  assert.equal(r.porcion, 200);
  // La proteína se dedujo por su posición (el OCR no leyó "Proteína"): se avisa para revisar.
  assert.equal(r.deducidos.p, true);
  assert.match(r.avisos.join(" "), /verificalo/);
});

test("galleta: tabla 100 g | porción con comas decimales", () => {
  const r = mejorLectura([leer("galleta-raw3"), leer("galleta-pre11")]);
  cerca(r, { k: 452, g: 17.5, c: 66.2, p: 7.4 });
  assert.equal(r.porcion, 30);
  assert.deepEqual(r.avisos, []);
});

test("whey: solo por porción, energía en kJ/kcal y unidad pegada (\"24 g\" → \"249\")", () => {
  const r = mejorLectura([leer("whey-raw3"), leer("whey-pre11")]);
  cerca(r, { k: 400, p: 80, c: 10, g: 5 }); // por 100 g (porción de 30 g: 120 kcal · 24 P · 3 C · 1.5 G)
  assert.equal(r.porcion, 30);
});

test("una foto ilegible no inventa números", () => {
  const r = leer("yoleit-raw3");
  assert.deepEqual(r.por100, { p: 0, c: 0, g: 0, k: 0 });
  assert.equal(puntajeLectura(r), 0);
  assert.match(r.avisos[0], /No pude leer/);
});

test("palabras sueltas: fila por altura, columna 100 g, decimal perdido y nota al pie", () => {
  const W = (text, x0, y0, x1 = x0 + 60, y1 = y0 + 30) => ({ text, bbox: { x0, y0, x1, y1 } });
  const words = [
    W("100g", 400, 0), W("200g", 600, 0),
    W("Energía", 0, 50, 150), W("531", 400, 50), W("106.3", 600, 50),       // 53.1 sin punto
    W("Grasa", 0, 100, 100), W("total", 110, 100), W("0", 400, 100), W("0", 600, 100),
    W("Carbohidratos", 0, 150, 220), W("6,6", 400, 150), W("13,2", 600, 150),
    W("Proteína", 0, 200, 140), W("6.3", 400, 200), W("12.7", 600, 200),
    W("60g", 0, 300), W("de", 70, 300), W("proteína", 110, 300), W("por", 260, 300), W("950g", 400, 300), // nota al pie
  ];
  const r = leerEtiqueta(words, "Porción: 200 g (1 vaso)");
  assert.deepEqual(r.por100, { k: 53.1, g: 0, c: 6.6, p: 6.3 });
  assert.deepEqual(r.avisos, []);
});

test("porcionDe", () => {
  assert.equal(porcionDe("Porción: 200 g (1 vaso)"), 200);
  assert.equal(porcionDe("Tamaño de porción: 1 scoop (30 g)"), 30);
  assert.equal(porcionDe("PORCION 25,5g"), 25.5);
  assert.equal(porcionDe("sin porción"), null);
});

test("preprocesar: texto oscuro sobre fondo de color queda negro sobre blanco", () => {
  const w = 40, h = 20, rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, letra = x >= 18 && x < 22 && y >= 6 && y < 14;
    rgba.set(letra ? [20, 20, 20, 255] : [120, 200, 220, 255], i); // fondo celeste
  }
  const out = preprocesar(rgba, w, h, { ventana: 15 });
  const px = (x, y) => out[(y * w + x) * 4];
  assert.equal(px(20, 10), 0);   // letra → negro
  assert.equal(px(3, 3), 255);   // fondo → blanco
  assert.equal(px(35, 15), 255);
});

test("kcal mal leídas: se usan las calculadas con los macros y se marcan", () => {
  const W = (text, x0, y0) => ({ text, bbox: { x0, y0, x1: x0 + 60, y1: y0 + 30 } });
  const r = leerEtiqueta([
    W("100g", 400, 0), W("Energía", 0, 50), W("34", 400, 50),
    W("Grasa", 0, 100), W("0", 400, 100), W("Carbohidratos", 0, 150), W("6.6", 400, 150), W("Proteína", 0, 200), W("6.3", 400, 200),
  ]);
  assert.equal(r.por100.k, 52);
  assert.equal(r.deducidos.k, true);
  assert.match(r.avisos.join(" "), /calculadas \(52\)/);
});

test("describirPorcion: unidades y gramos de la porción", async () => {
  const { describirPorcion } = await import("../src/lib/etiqueta.js");
  assert.deepEqual(describirPorcion("Tamaño de Porción: 2 piezas 56 g\nPorciones por paquete: 5"), { g: 56, cant: 2, unidad: "piezas" });
  assert.deepEqual(describirPorcion("Tamaño de Porción: 2 piegas 56 g"), { g: 56, cant: 2, unidad: "piezas" }); // error típico de OCR
  assert.deepEqual(describirPorcion("Porción: 200 g (1 vaso)"), { g: 200, cant: 1, unidad: "vaso" });
  assert.deepEqual(describirPorcion("Tamaño de porción: 1 scoop (30 g)"), { g: 30, cant: 1, unidad: "scoop" });
  assert.deepEqual(describirPorcion("Porción: 30 g"), { g: 30, cant: 1, unidad: "porción" });
  assert.equal(describirPorcion("sin datos"), null);
});

test("base de la etiqueta: por 100 g o por porción", () => {
  const yoleit = mejorLectura([leer("yoleit-raw3"), leer("yoleit-pre11")]);
  assert.equal(yoleit.base, "100g");
  assert.deepEqual(yoleit.porcionInfo, { g: 200, cant: 1, unidad: "porción" });
  const whey = mejorLectura([leer("whey-raw3"), leer("whey-pre11")]);
  assert.equal(whey.base, "porcion");
  assert.deepEqual(whey.porcionInfo, { g: 30, cant: 1, unidad: "scoop" });
});

test("Rapiditas: valores por porción (2 piezas = 56 g) → por 100 g, y lo comido en piezas", async () => {
  const { aPor100, desdePor100, gramosComidos, macrosDeGramos } = await import("../src/lib/etiqueta.js");
  const porcion = { g: 56, cant: 2, unidad: "piezas" };
  const etiqueta = { k: 120.5, g: 0.5, c: 24, p: 5 };            // por porción, como en el paquete
  const por100 = aPor100(etiqueta, "porcion", 56);
  assert.deepEqual(por100, { p: 8.9, c: 42.9, g: 0.9, k: 215.2 });
  assert.deepEqual(desdePor100(por100, "porcion", 56), { p: 5, c: 24, g: 0.5, k: 120.5 });
  assert.equal(gramosComidos(1, "porcion", porcion), 56);       // 1 porción = 2 tortillas
  assert.equal(gramosComidos(3, "pieza", porcion), 84);         // 3 tortillas
  assert.equal(gramosComidos(80, "g", porcion), 80);
  assert.deepEqual(macrosDeGramos(por100, 56), { p: 5, c: 24, g: 1, k: 121 });
  assert.deepEqual(aPor100(etiqueta, "100g", 56), etiqueta);
});

test("Rapiditas (OCR real): porción partida en líneas y \"56 g\" leído como \"569\"; etiqueta por porción", () => {
  const texto = "Información Nutricional\nTamaño de Porción:\n569\nporciones por paquete:\n2 plezos\nCantidad por Porción\nvalor energético:\n120,5 kcal";
  assert.equal(porcionDe(texto), 56);
  const r = leerEtiqueta([], texto);
  assert.equal(r.base, "porcion");
  assert.deepEqual(r.porcionInfo, { g: 56, cant: 2, unidad: "piezas" });
});

test("textoCantidad", async () => {
  const { textoCantidad } = await import("../src/lib/etiqueta.js");
  const rap = { g: 56, cant: 2, unidad: "piezas" };
  assert.equal(textoCantidad(3, "pieza", rap), "3 piezas · 84 g");
  assert.equal(textoCantidad(1, "pieza", rap), "1 pieza · 28 g");
  assert.equal(textoCantidad(1, "porcion", rap), "1 porción · 56 g");
  assert.equal(textoCantidad(2, "porcion", rap), "2 porciones · 112 g");
  assert.equal(textoCantidad(120, "g", rap), "120 g");
  assert.equal(textoCantidad(1, "porcion", null), "1 g");
});
