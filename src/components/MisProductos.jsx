// "⭐ Mis productos": lo que guardaste una vez (foto de etiqueta, escrito a mano o desde ✏️ Libre)
// queda a mano para agregarlo con un toque, en porciones, piezas o gramos.
import { useState } from "react";
import { V, A } from "../lib/theme.js";
import { gramosComidos, macrosDeGramos, textoCantidad } from "../lib/etiqueta.js";
import { Segmentado, Stepper } from "./ui.jsx";

/**
 * items = [{ nombre, p, c, g, k (por 100 g), porcion?: { g, cant, unidad } }]
 * onAgregar({ nombre, gramos, por100, detalle }) · onBorrar(nombre)
 */
export function MisProductos({ items, onAgregar, onBorrar }) {
  const [filtro, setFiltro] = useState("");
  const q = filtro.trim().toLowerCase();
  const lista = q ? items.filter((x) => x.nombre.toLowerCase().includes(q)) : items;
  return (
    <section className="mis-productos mb-10">
      <div className="row-between mb-6">
        <span className="caps" style={{ color: V }}>⭐ Mis productos</span>
        <span className="t-xs soft">{items.length} guardado{items.length === 1 ? "" : "s"}</span>
      </div>
      {items.length > 5 && (
        <input className="text-input mb-6" placeholder="Buscar en mis productos…" value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Buscar en mis productos" />
      )}
      {lista.map((it) => <Producto key={it.nombre} it={it} onAgregar={onAgregar} onBorrar={onBorrar} />)}
      {!lista.length && <div className="empty">No hay productos con “{filtro}”.</div>}
    </section>
  );
}

function Producto({ it, onAgregar, onBorrar }) {
  const porcion = it.porcion?.g > 0 ? it.porcion : null;
  const hayPiezas = porcion && porcion.cant > 1;
  const [unidad, setUnidad] = useState(porcion ? "porcion" : "g");
  const [cuanto, setCuanto] = useState(porcion ? "1" : "100");
  const [borrar, setBorrar] = useState(false);
  const [ok, setOk] = useState(false);
  const por100 = { p: it.p, c: it.c, g: it.g, k: it.k };
  const gramos = gramosComidos(cuanto, unidad, porcion);
  const m = macrosDeGramos(por100, gramos);
  const ref = porcion ? macrosDeGramos(por100, porcion.g) : por100;

  function agregar() {
    onAgregar({ nombre: it.nombre, gramos: Math.round(gramos), por100, detalle: textoCantidad(cuanto, unidad, porcion) });
    setOk(true); setTimeout(() => setOk(false), 1500);
  }

  return (
    <div className="producto">
      <div className="row-between">
        <div className="grow">
          <div className="producto-nombre">⭐ {it.nombre}</div>
          <div className="t-xs soft">
            {porcion ? `1 porción (${porcion.cant > 1 ? `${porcion.cant} ${porcion.unidad} · ` : ""}${porcion.g} g)` : "100 g"}:
            {" "}<span style={{ color: V }}>{ref.p}g P</span> · {ref.k} kcal
          </div>
        </div>
        {!borrar
          ? <button className="btn-x" aria-label={"Borrar " + it.nombre} onClick={() => setBorrar(true)}>🗑</button>
          : <span className="row"><button className="btn-danger" onClick={() => onBorrar(it.nombre)}>Borrar</button><button className="btn-outline" onClick={() => setBorrar(false)}>No</button></span>}
      </div>
      <div className="producto-cant">
        <Stepper value={cuanto} base="" unidad={unidad === "g" ? "g" : ""} ariaLabel={"Cantidad de " + it.nombre} onChange={setCuanto} />
        {porcion && (
          <Segmentado ariaLabel={"Unidad de " + it.nombre} valor={unidad}
            onChange={(u) => { setUnidad(u); setCuanto(u === "g" ? String(Math.round(gramos) || 100) : "1"); }}
            opciones={[{ key: "porcion", label: "porc." }, ...(hayPiezas ? [{ key: "pieza", label: porcion.unidad }] : []), { key: "g", label: "g" }]} />
        )}
      </div>
      <div className="row-between mt-6">
        <span className="t-xs">
          {unidad !== "g" && <span className="soft">{Math.round(gramos)} g · </span>}
          <b style={{ color: V }}>{m.p}g P</b> · {m.c}g C · {m.g}g G · <b style={{ color: A }}>{m.k} kcal</b>
        </span>
        <button className="btn-add producto-btn" disabled={!(gramos > 0)} onClick={agregar}>{ok ? "✓ Agregado" : "＋ Agregar"}</button>
      </div>
    </div>
  );
}
