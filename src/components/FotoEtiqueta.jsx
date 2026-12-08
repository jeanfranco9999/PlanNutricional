// "📷 Etiqueta": sacás (o elegís) una foto de la tabla nutricional, se lee en el celular y la
// revisás TAL COMO VIENE EN EL PAQUETE (por porción, ej. "2 piezas = 56 g", o por 100 g).
// Después decís cuánto comiste en porciones, piezas o gramos. Si la foto no se lee, se puede
// escribir la etiqueta a mano con el mismo formulario.
import { useState, useRef, useEffect } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { aPor100, desdePor100, gramosComidos, macrosDeGramos } from "../lib/etiqueta.js";
import { Segmentado, Stepper } from "./ui.jsx";

const CAMPOS = [["k", "Kcal", A, ""], ["p", "Proteína", V, "g"], ["c", "Carbos", Z, "g"], ["g", "Grasa", N, "g"]];
const VACIO = { p: "", c: "", g: "", k: "" };
const sinLectura = { encontrados: {}, deducidos: {}, avisos: [], porcionInfo: null, base: "porcion", por100: { p: 0, c: 0, g: 0, k: 0 } };
const num = (x) => Number(String(x ?? "").replace(",", ".")) || 0;

/** onAgregar({ nombre, gramos, por100, detalle }) — por100 = { p, c, g, k } por 100 g. */
export function FotoEtiqueta({ onAgregar }) {
  const [estado, setEstado] = useState("inicio"); // inicio | leyendo | revisar
  const [progreso, setProgreso] = useState({ v: 0, texto: "" });
  const [foto, setFoto] = useState(null);
  const [ampliada, setAmpliada] = useState(false);
  const [lectura, setLectura] = useState(null);
  const [error, setError] = useState("");
  // Etiqueta tal cual: base ("porcion" | "100g"), valores en esa base y la porción.
  const [base, setBase] = useState("porcion");
  const [valores, setValores] = useState(VACIO);
  const [porcion, setPorcion] = useState({ g: "", cant: "1", unidad: "porción" });
  // Lo que comiste
  const [cuanto, setCuanto] = useState("1");
  const [unidad, setUnidad] = useState("porcion"); // porcion | pieza | g
  const [nombre, setNombre] = useState("");
  const camara = useRef(null), galeria = useRef(null), refNombre = useRef(null);

  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto); }, [foto]);

  function abrirRevision(r) {
    setLectura(r);
    const b = r.base === "porcion" && r.porcionInfo ? "porcion" : r.base;
    setBase(b);
    const pi = r.porcionInfo;
    setPorcion(pi ? { g: String(pi.g), cant: String(pi.cant), unidad: pi.unidad } : { g: "", cant: "1", unidad: "porción" });
    const enBase = desdePor100(r.por100, b, pi?.g);
    setValores(Object.fromEntries(CAMPOS.map(([k]) => [k, r.encontrados[k] ? String(enBase[k]) : ""])));
    setCuanto(pi ? "1" : "100");
    setUnidad(pi ? "porcion" : "g");
    setEstado("revisar");
    setTimeout(() => refNombre.current?.focus(), 50);
  }

  async function leer(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (foto) URL.revokeObjectURL(foto);
    setFoto(URL.createObjectURL(file)); setAmpliada(false);
    setEstado("leyendo"); setError(""); setProgreso({ v: 0, texto: "Preparando la foto…" });
    try {
      const { leerFotoEtiqueta } = await import("../lib/ocr.js");
      abrirRevision(await leerFotoEtiqueta(file, (v, texto) => setProgreso({ v, texto })));
    } catch (err) {
      console.error(err);
      setError(navigator.onLine === false
        ? "La primera lectura necesita internet para descargar el lector. Conectate e intentá de nuevo."
        : "No se pudo leer la foto. Probá otra vez o escribí los datos de la etiqueta.");
      setEstado("inicio");
    }
  }

  function escribirAMano() {
    if (foto) URL.revokeObjectURL(foto);
    setFoto(null); setError("");
    abrirRevision(sinLectura);
  }

  // ---- cálculos (todo pasa por lib/etiqueta.js) ----
  const porcionG = num(porcion.g);
  const porcionObj = { g: porcionG, cant: num(porcion.cant) || 1, unidad: porcion.unidad };
  const hayPorcion = porcionG > 0;
  const hayPiezas = hayPorcion && porcionObj.cant > 1;
  const por100 = aPor100(valores, base, porcionG);
  // Sin porción definida todavía, la cantidad va en gramos (y "piezas" solo si la porción tiene varias).
  const unidadEf = !hayPorcion ? "g" : unidad === "pieza" && !hayPiezas ? "porcion" : unidad;
  const gramos = gramosComidos(cuanto, unidadEf, porcionObj);
  const comido = macrosDeGramos(por100, gramos);
  const listo = nombre.trim() && gramos > 0 && (base === "100g" || hayPorcion) && (por100.p || por100.c || por100.g || por100.k);

  /** Cambiar la base de la etiqueta convierte los números que ya están cargados. */
  function cambiarBase(b) {
    if (b === base) return;
    if (b === "porcion" && !hayPorcion) { setBase(b); return; }
    const conv = desdePor100(aPor100(valores, base, porcionG), b, porcionG);
    setValores(Object.fromEntries(CAMPOS.map(([k]) => [k, valores[k] === "" ? "" : String(conv[k])])));
    setBase(b);
  }

  function agregar() {
    const textoCant = unidadEf === "g" ? `${Math.round(gramos)} g`
      : unidadEf === "pieza" ? `${num(cuanto)} ${porcionObj.unidad.replace(/s$/, "")}${num(cuanto) === 1 ? "" : "s"} · ${Math.round(gramos)} g`
        : `${num(cuanto)} porción${num(cuanto) === 1 ? "" : "es"} · ${Math.round(gramos)} g`;
    onAgregar({ nombre: nombre.trim(), gramos: Math.round(gramos), por100, detalle: textoCant, porcion: hayPorcion ? porcionObj : null });
    setEstado("inicio"); setNombre(""); setValores(VACIO); setLectura(null);
  }

  const inputsFoto = (
    <>
      <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={leer} />
      <input ref={galeria} type="file" accept="image/*" hidden onChange={leer} />
    </>
  );

  if (estado === "inicio") {
    return (
      <div className="box">
        <div className="caps mb-6" style={{ color: "var(--blue)" }}>📷 Foto de la etiqueta nutricional</div>
        <div className="t-xs soft mb-8" style={{ lineHeight: 1.5 }}>
          Sacale una foto a la <b>tabla de información nutricional</b>: de frente, enfocada, con buena luz y que se vea entera.
          Se lee en tu celular (la foto no se sube a ningún lado) y después revisás los números.
        </div>
        {error && <div className="warn-text mb-8">{error}</div>}
        <div className="foto-botones">
          <button className="btn-foto" onClick={() => camara.current?.click()}>📷 Tomar foto</button>
          <button className="btn-foto sec" onClick={() => galeria.current?.click()}>🖼️ De la galería</button>
        </div>
        <button className="btn-link mt-8" onClick={escribirAMano}>✍️ O escribí los datos de la etiqueta (por porción o por 100 g)</button>
        {inputsFoto}
      </div>
    );
  }

  if (estado === "leyendo") {
    return (
      <div className="box">
        <div className="foto-leyendo">
          {foto && <img src={foto} alt="Foto de la etiqueta" className="foto-mini" />}
          <div className="grow">
            <div className="t-sm mb-6">{progreso.texto}</div>
            <div className="bar lg"><div style={{ width: Math.round(progreso.v * 100) + "%", background: "var(--blue)" }} /></div>
            <div className="t-xs soft mt-6">{Math.round(progreso.v * 100)}%</div>
          </div>
        </div>
      </div>
    );
  }

  // ---- revisar ----
  const dudoso = (k) => lectura && foto && (!lectura.encontrados[k] || lectura.deducidos?.[k]);
  return (
    <div className="box">
      <div className="caps mb-8" style={{ color: "var(--blue)" }}>{foto ? "Revisá lo que leí" : "Datos de la etiqueta"}</div>

      <div className="foto-revisar">
        {foto && (
          <button className={"foto-link" + (ampliada ? " ampliada" : "")} onClick={() => setAmpliada(!ampliada)} aria-label={ampliada ? "Achicar la foto" : "Ver la foto en grande"}>
            <img src={foto} alt="Foto de la etiqueta" className="foto-mini grande" />
            <span className="t-xs soft">{ampliada ? "Tocá para achicar" : "Tocá para ampliar"}</span>
          </button>
        )}
        <div className="grow">
          <span className="field-label">La etiqueta trae los valores…</span>
          <Segmentado ariaLabel="Base de la etiqueta" valor={base} onChange={cambiarBase}
            opciones={[{ key: "porcion", label: "Por porción" }, { key: "100g", label: "Por 100 g" }]} />
          <div className="porcion-def mt-8">
            <span className="t-xs soft">1 porción =</span>
            <input className="num-input" style={{ width: 52 }} type="number" inputMode="decimal" min={1} value={porcion.cant}
              aria-label="Unidades por porción" onFocus={(e) => e.target.select()} onChange={(e) => setPorcion((p) => ({ ...p, cant: e.target.value }))} />
            <input className="text-input" style={{ width: 96 }} value={porcion.unidad} aria-label="Nombre de la unidad"
              placeholder="piezas" onChange={(e) => setPorcion((p) => ({ ...p, unidad: e.target.value }))} />
            <span className="t-xs soft">=</span>
            <input className="num-input" style={{ width: 64 }} type="number" inputMode="decimal" min={1} value={porcion.g}
              aria-label="Gramos por porción" placeholder="g" onFocus={(e) => e.target.select()} onChange={(e) => setPorcion((p) => ({ ...p, g: e.target.value }))} />
            <span className="t-xs soft">g</span>
          </div>
          {base === "porcion" && !hayPorcion && <div className="warn-text mt-6">Poné cuántos gramos tiene la porción (está en “Tamaño de porción”).</div>}
        </div>
      </div>

      <div className="caps mt-10 mb-6">Valores {base === "porcion" ? `por porción${hayPorcion ? ` (${porcionObj.cant} ${porcionObj.unidad} · ${porcionG} g)` : ""}` : "por 100 g"}</div>
      <div className="foto-campos cuatro">
        {CAMPOS.map(([k, label, color, u]) => (
          <label key={k} className={"foto-campo" + (dudoso(k) ? " dudoso" : "")}>
            <span className="field-label" style={{ color }}>{label}{u ? ` (${u})` : ""}{dudoso(k) ? " ⚠️" : ""}</span>
            <input type="number" inputMode="decimal" min={0} className="num-input wide" value={valores[k]} placeholder="?"
              onFocus={(e) => e.target.select()} onChange={(e) => setValores((v) => ({ ...v, [k]: e.target.value }))} />
          </label>
        ))}
      </div>
      {foto && lectura?.avisos.length > 0 && <ul className="foto-avisos">{lectura.avisos.map((a) => <li key={a}>{a}</li>)}</ul>}

      <div className="caps mt-10 mb-6">¿Cuánto comiste?</div>
      <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
        <Stepper value={cuanto} base="" unidad={unidadEf === "g" ? "g" : ""} ariaLabel="Cantidad comida" onChange={setCuanto} />
        <Segmentado ariaLabel="Unidad" valor={unidadEf} onChange={(u) => { setUnidad(u); setCuanto(u === "g" ? String(Math.round(gramos) || 100) : "1"); }}
          opciones={[
            ...(hayPorcion ? [{ key: "porcion", label: "porciones" }] : []),
            ...(hayPiezas ? [{ key: "pieza", label: porcionObj.unidad }] : []),
            { key: "g", label: "gramos" },
          ]} />
      </div>
      <div className="t-xs soft mt-6">
        = {Math.round(gramos)} g{unidadEf !== "g" && hayPiezas ? ` · ${Math.round((gramos / porcionG) * porcionObj.cant * 10) / 10} ${porcionObj.unidad}` : ""}
      </div>
      <div className="foto-suma mt-6">
        <b style={{ color: V }}>{comido.p}g P</b> · <b style={{ color: Z }}>{comido.c}g C</b> · <b style={{ color: N }}>{comido.g}g G</b> · <b style={{ color: A }}>{comido.k} kcal</b>
      </div>

      <label className="mt-10" style={{ display: "block" }}>
        <span className="field-label">Nombre del producto</span>
        <input ref={refNombre} className="text-input" placeholder="Ej: Tortillas Rapiditas" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </label>
      <button className="btn-primary mt-8" disabled={!listo} onClick={agregar}>＋ Agregar a esta comida</button>
      <div className="t-xs soft mt-6">Se guarda como ⭐: la próxima vez lo encontrás escribiendo su nombre en ✏️ Libre.</div>
      <div className="row mt-6" style={{ flexWrap: "wrap" }}>
        <button className="btn-link" onClick={() => camara.current?.click()}>📷 {foto ? "Otra foto" : "Sacar foto"}</button>
        <button className="btn-link" onClick={() => { setEstado("inicio"); setLectura(null); }}>Cancelar</button>
      </div>
      {inputsFoto}
    </div>
  );
}
