// OCR de etiquetas en el navegador (Tesseract.js). La foto NO sale del celular: el texto se
// reconoce en el propio dispositivo. La primera vez se descargan el motor y el idioma español
// (~6 MB desde cdn.jsdelivr.net); después quedan guardados en el navegador.
// La lógica de leer la tabla está en etiqueta.js (pura y testeada).
import { preprocesar, leerEtiqueta, mejorLectura, puntajeLectura } from "./etiqueta.js";

const ANCHO = 2000; // las fotos más anchas se achican a esto (agrandar las chicas empeora el OCR)

/** Dibuja la foto (respetando la orientación EXIF) en un canvas de como mucho ANCHO px. */
async function aCanvas(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
  const escala = Math.min(1, ANCHO / bmp.width);
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * escala); c.height = Math.round(bmp.height * escala);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return c;
}

/** Copia del canvas en blanco y negro con umbral adaptativo (ver preprocesar en etiqueta.js). */
function canvasPreprocesado(c) {
  const ctx = c.getContext("2d");
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const out = document.createElement("canvas");
  out.width = c.width; out.height = c.height;
  out.getContext("2d").putImageData(new ImageData(preprocesar(img.data, c.width, c.height), c.width, c.height), 0, 0);
  return out;
}

const palabras = (data) => (data.words || []).map((w) => ({ text: w.text, bbox: w.bbox }));

/**
 * Lee la tabla nutricional de una foto. onProgreso(0..1, texto).
 * Hace hasta dos lecturas (foto original con segmentación automática y foto preprocesada en
 * modo "texto disperso") y se queda con la más coherente.
 * Devuelve el resultado de leerEtiqueta(): { por100, encontrados, deducidos, porcion, avisos }.
 */
export async function leerFotoEtiqueta(file, onProgreso = () => {}) {
  onProgreso(0.02, "Preparando la foto…");
  const original = await aCanvas(file);
  const { createWorker } = await import("tesseract.js");
  let fase = 0;
  const worker = await createWorker("spa", 1, {
    logger: (m) => {
      if (m.status === "recognizing text") onProgreso(0.15 + fase * 0.42 + m.progress * 0.42, "Leyendo la etiqueta…");
      else if (/load|initializ/i.test(m.status)) onProgreso(0.05 + (m.progress || 0) * 0.1, "Cargando el lector (la primera vez tarda un poco)…");
    },
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: "3" });
    const r1 = await worker.recognize(original);
    const lectura1 = leerEtiqueta(palabras(r1.data), r1.data.text);
    if (puntajeLectura(lectura1) >= 11) return lectura1; // todo leído y coherente: no hace falta más

    fase = 1;
    await worker.setParameters({ tessedit_pageseg_mode: "11" });
    const r2 = await worker.recognize(canvasPreprocesado(original));
    return mejorLectura([lectura1, leerEtiqueta(palabras(r2.data), r2.data.text)]);
  } finally {
    onProgreso(1, "Listo");
    await worker.terminate();
  }
}
