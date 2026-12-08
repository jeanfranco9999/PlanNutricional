// "📷 Foto de la etiqueta": sacás (o elegís) una foto de la tabla nutricional, se lee en el
// celular y te muestra los valores por 100 g para que los revises antes de agregarlos.
import { useState, useRef, useEffect } from "react";
import { V, Z, N, A } from "../lib/theme.js";

const CAMPOS = [["p", "Proteína", V, "g"], ["c", "Carbos", Z, "g"], ["g", "Grasa", N, "g"], ["k", "Kcal", A, ""]];

/** onAgregar({ nombre, gramos, por100 }) — por100 = { p, c, g, k } por cada 100 g. */
export function FotoEtiqueta({ onAgregar }) {
  const [estado, setEstado] = useState("inicio"); // inicio | leyendo | revisar | error
  const [progreso, setProgreso] = useState({ v: 0, texto: "" });
  const [foto, setFoto] = useState(null);         // URL de la foto para compararla
  const [lectura, setLectura] = useState(null);
  const [valores, setValores] = useState({ p: "", c: "", g: "", k: "" });
  const [nombre, setNombre] = useState("");
  const [gramos, setGramos] = useState("100");
  const [error, setError] = useState("");
  const [ampliada, setAmpliada] = useState(false);
  const camara = useRef(null), galeria = useRef(null), refNombre = useRef(null);

  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto); }, [foto]);

  async function leer(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (foto) URL.revokeObjectURL(foto);
    setFoto(URL.createObjectURL(file));
    setEstado("leyendo"); setError(""); setProgreso({ v: 0, texto: "Preparando la foto…" });
    try {
      const { leerFotoEtiqueta } = await import("../lib/ocr.js");
      const r = await leerFotoEtiqueta(file, (v, texto) => setProgreso({ v, texto }));
      setLectura(r);
      setValores(Object.fromEntries(CAMPOS.map(([k]) => [k, r.encontrados[k] ? String(r.por100[k]) : ""])));
      setGramos(String(r.porcion || 100));
      setEstado("revisar");
      setTimeout(() => refNombre.current?.focus(), 50);
    } catch (err) {
      console.error(err);
      setError(navigator.onLine === false
        ? "La primera lectura necesita internet para descargar el lector. Conectate e intentá de nuevo."
        : "No se pudo leer la foto. Probá otra vez o cargá los valores en ✏️ Libre.");
      setEstado("error");
    }
  }

  const num = (x) => Number(String(x).replace(",", ".")) || 0;
  const por100 = Object.fromEntries(CAMPOS.map(([k]) => [k, num(valores[k])]));
  const gr = num(gramos);
  const comido = Object.fromEntries(CAMPOS.map(([k]) => [k, Math.round((por100[k] * gr) / 100)]));
  const listo = nombre.trim() && gr > 0 && (por100.p || por100.c || por100.g || por100.k);

  function reiniciar() { setEstado("inicio"); setLectura(null); setNombre(""); setValores({ p: "", c: "", g: "", k: "" }); }

  const botones = (
    <div className="foto-botones">
      <button className="btn-foto" onClick={() => camara.current?.click()}>📷 Tomar foto</button>
      <button className="btn-foto sec" onClick={() => galeria.current?.click()}>🖼️ Elegir de la galería</button>
      <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={leer} />
      <input ref={galeria} type="file" accept="image/*" hidden onChange={leer} />
    </div>
  );

  if (estado === "inicio" || estado === "error") {
    return (
      <div className="box">
        <div className="caps mb-6" style={{ color: "var(--blue)" }}>📷 Foto de la etiqueta nutricional</div>
        <div className="t-xs soft mb-8" style={{ lineHeight: 1.5 }}>
          Sacale una foto a la <b>tabla de información nutricional</b>: de frente, con buena luz y que se vea entera.
          Se lee en tu celular (la foto no se sube a ningún lado) y después revisás los números.
        </div>
        {error && <div className="warn-text mb-8">{error}</div>}
        {botones}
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

  // revisar
  return (
    <div className="box">
      <div className="caps mb-6" style={{ color: "var(--blue)" }}>Revisá lo que leí (por 100 g)</div>
      <div className="foto-revisar">
        {foto && (
          <button className={"foto-link" + (ampliada ? " ampliada" : "")} onClick={() => setAmpliada(!ampliada)} aria-label={ampliada ? "Achicar la foto" : "Ver la foto en grande"}>
            <img src={foto} alt="Foto de la etiqueta" className="foto-mini grande" />
            <span className="t-xs soft">{ampliada ? "Tocá para achicar" : "Tocá para ampliar"}</span>
          </button>
        )}
        <div className="grow">
          <div className="foto-campos">
            {CAMPOS.map(([k, label, color, u]) => {
              const dudoso = !lectura.encontrados[k] || lectura.deducidos?.[k];
              return (
                <label key={k} className={"foto-campo" + (dudoso ? " dudoso" : "")}>
                  <span className="field-label" style={{ color }}>{label}{u ? ` (${u})` : ""}{dudoso ? " ⚠️" : ""}</span>
                  <input
                    type="number" inputMode="decimal" min={0} className="num-input wide" value={valores[k]} placeholder="?"
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setValores((v) => ({ ...v, [k]: e.target.value }))}
                  />
                </label>
              );
            })}
          </div>
          {lectura.porcion && <div className="t-xs soft mt-6">Porción de la etiqueta: {lectura.porcion} g</div>}
        </div>
      </div>
      {lectura.avisos.length > 0 && (
        <ul className="foto-avisos">{lectura.avisos.map((a) => <li key={a}>{a}</li>)}</ul>
      )}

      <div className="form-grid mt-8" style={{ gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr)" }}>
        <label>
          <span className="field-label">Nombre del producto</span>
          <input ref={refNombre} className="text-input" placeholder="Ej: Yogur Yoleit griego" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <label>
          <span className="field-label">¿Cuánto comiste? (g)</span>
          <input type="number" inputMode="decimal" min={1} className="num-input wide" value={gramos}
            onFocus={(e) => e.target.select()} onChange={(e) => setGramos(e.target.value)} />
        </label>
      </div>
      <div className="t-sm mt-6">
        Suma: <b style={{ color: V }}>{comido.p}g P</b> · <b style={{ color: Z }}>{comido.c}g C</b> · <b style={{ color: N }}>{comido.g}g G</b> · <b style={{ color: A }}>{comido.k} kcal</b>
      </div>
      <button className="btn-primary mt-8" disabled={!listo}
        onClick={() => { onAgregar({ nombre: nombre.trim(), gramos: gr, por100 }); reiniciar(); }}>
        ＋ Agregar a esta comida
      </button>
      <div className="t-xs soft mt-6">Se guarda como ⭐: la próxima vez lo encontrás escribiendo su nombre en ✏️ Libre.</div>
      <div className="row mt-6" style={{ flexWrap: "wrap" }}>
        <button className="btn-link" onClick={() => camara.current?.click()}>📷 Otra foto</button>
        <button className="btn-link" onClick={reiniciar}>Cancelar</button>
      </div>
      <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={leer} />
    </div>
  );
}
