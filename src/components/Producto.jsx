// Fila de un alimento de la lista unificada de "¿Algo más?": ⭐ mis productos y catálogo con la misma forma.
// Se agrega con un toque en porciones, piezas/unidades o gramos.
import { useState } from "react";
import { V, A } from "../lib/theme.js";
import { gramosComidos, macrosDeGramos, textoCantidad } from "../lib/etiqueta.js";
import { Segmentado, Stepper } from "./ui.jsx";
import { unidadMedida } from "../lib/liquidos.js";

/**
 * it = { nombre, emoji?, p, c, g, k (por 100 g), porcion?: { g, cant, unidad, esUnidad? }, origen: "mio"|"cat" }
 * onAgregar({ item, nombre, gramos, por100, detalle, cuanto, unidad }) · onBorrar(nombre) solo para ⭐ míos
 */
export function Producto({ it, onAgregar, onBorrar, onLiquido }) {
  const porcion = it.porcion?.g > 0 ? it.porcion : null;
  const esUnidad = !!porcion?.esUnidad; // catálogo "por unidad" (huevo, fruta…): se cuenta en unidades, no en porciones
  const hayPiezas = porcion && porcion.cant > 1 && !esUnidad;
  const med = unidadMedida(it); // "ml" para líquidos (leche, bebidas…), "g" para el resto
  const [unidad, setUnidad] = useState(esUnidad ? "pieza" : porcion ? "porcion" : med);
  const [cuanto, setCuanto] = useState(porcion ? "1" : "100");
  const [borrar, setBorrar] = useState(false);
  const [ok, setOk] = useState(false);
  const por100 = { p: it.p, c: it.c, g: it.g, k: it.k };
  const gramos = gramosComidos(cuanto, unidad, porcion);
  const m = macrosDeGramos(por100, gramos);
  const ref = porcion ? macrosDeGramos(por100, porcion.g) : por100;

  function agregar() {
    onAgregar({ item: it, nombre: it.nombre, gramos: Math.round(gramos), por100, detalle: textoCantidad(cuanto, unidad, porcion), cuanto, unidad });
    setOk(true); setTimeout(() => setOk(false), 1500);
  }

  const referencia = !porcion ? `100 ${med}`
    : esUnidad ? `1 ${porcion.unidad} (${porcion.g} g)`
      : `1 porción (${porcion.cant > 1 ? `${porcion.cant} ${porcion.unidad} · ` : ""}${porcion.g} g)`;
  const opciones = esUnidad
    ? [{ key: "pieza", label: porcion.unidad }, { key: med, label: med }]
    : [{ key: "porcion", label: "porc." }, ...(hayPiezas ? [{ key: "pieza", label: porcion.unidad }] : []), { key: med, label: med }];
  const enMedida = unidad === "g" || unidad === "ml";

  return (
    <div className="producto">
      <div className="row-between">
        <div className="grow">
          <div className="producto-nombre">{it.origen === "mio" ? "⭐" : it.emoji} {it.nombre}</div>
          <div className="t-xs soft">
            {referencia}: <span style={{ color: V }}>{ref.p}g P</span> · {ref.k} kcal
          </div>
        </div>
        {onBorrar && it.origen === "mio" && (!borrar
          ? <button className="btn-x" aria-label={"Borrar " + it.nombre} onClick={() => setBorrar(true)}>🗑</button>
          : <span className="row"><button className="btn-danger" onClick={() => onBorrar(it.nombre)}>Borrar</button><button className="btn-outline" onClick={() => setBorrar(false)}>No</button></span>)}
      </div>
      {onLiquido && it.origen === "mio" && (
        <button className="btn-link t-xs" onClick={() => onLiquido(it.nombre, med !== "ml")}>
          {med === "ml" ? "⚖️ Medir en gramos" : "💧 Medir en ml"}
        </button>
      )}
      <div className="producto-cant">
        <Stepper value={cuanto} base="" unidad={enMedida ? unidad : ""} ariaLabel={"Cantidad de " + it.nombre} onChange={setCuanto} />
        {porcion && (
          <Segmentado ariaLabel={"Unidad de " + it.nombre} valor={unidad}
            onChange={(u) => { setUnidad(u); setCuanto(u === "g" || u === "ml" ? String(Math.round(gramos) || 100) : "1"); }}
            opciones={opciones} />
        )}
      </div>
      <div className="row-between mt-6">
        <span className="t-xs">
          {!enMedida && <span className="soft">{Math.round(gramos)} {med} · </span>}
          <b style={{ color: V }}>{m.p}g P</b> · {m.c}g C · {m.g}g G · <b style={{ color: A }}>{m.k} kcal</b>
        </span>
        <button className="btn-add producto-btn" disabled={!(gramos > 0)} onClick={agregar}>{ok ? "✓ Agregado" : "＋ Agregar"}</button>
      </div>
    </div>
  );
}
