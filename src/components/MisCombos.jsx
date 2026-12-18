// ⭐ Mis combos: guardás los extras de una comida como combo, lo reusás otros días, editás cantidades
// y, si te falta un producto, lo reemplazás por una alternativa parecida.
import { useState, useEffect } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { lsGet, lsSet } from "../lib/storage.js";
import { useDia } from "../state/dia.jsx";
import { todosLosAlimentos } from "../lib/buscador.js";
import { itemsDeExtras, nombreSugerido, macrosItem, macrosCombo, cantidadDe, conCantidad, extraDeItem, alternativas } from "../lib/misCombos.js";
import { Stepper } from "./ui.jsx";

const LS_COMBOS = "plannut_combos";
const EVENTO = "plannut-combos";

export const leerCombos = () => lsGet(LS_COMBOS, []);
function guardarCombos(lista) {
  lsSet(LS_COMBOS, lista);
  window.dispatchEvent(new Event(EVENTO));
}

/** Se vuelve a renderizar cuando cambian los combos guardados (aunque se guarden desde otra parte de la pantalla). */
export function useCombos() {
  const [combos, setCombos] = useState(leerCombos);
  useEffect(() => {
    const f = () => setCombos(leerCombos());
    window.addEventListener(EVENTO, f);
    return () => window.removeEventListener(EVENTO, f);
  }, []);
  return combos;
}

const alimentosActuales = () => todosLosAlimentos(lsGet("plannut_ingredientes_custom", []));

/** "⭐ Guardar estos extras como combo" (debajo de "¿Comiste algo más?", solo si agregaste extras). */
export function GuardarCombo({ comidaId, extras }) {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [ok, setOk] = useState("");
  const items = itemsDeExtras(extras, comidaId, alimentosActuales());
  if (!items.length) return null;

  function guardar() {
    const n = nombre.trim();
    if (!n) return;
    const previos = leerCombos().filter((c) => c.nombre.toLowerCase() !== n.toLowerCase());
    guardarCombos([{ id: String(Date.now()), nombre: n, items }, ...previos].slice(0, 30));
    setOk(n); setAbierto(false); setNombre("");
  }

  return (
    <section className="paso guardar">
      {ok && <div className="t-sm mb-6" style={{ color: V }}>✓ Combo “{ok}” guardado. Lo encontrás en “¿Comiste algo más?” → ⭐ Combos.</div>}
      {!abierto ? (
        <button className="btn-link" onClick={() => { setNombre(nombreSugerido(items)); setAbierto(true); setOk(""); }}>
          ⭐ Guardar estos {items.length} extras como combo
        </button>
      ) : (
        <div className="box">
          <div className="t-sm mb-6">Se guardan con sus cantidades. Después podés editarlas o reemplazar lo que te falte.</div>
          <div className="row">
            <input className="text-input grow" autoFocus placeholder="Nombre del combo" value={nombre} aria-label="Nombre del combo"
              onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => e.key === "Enter" && guardar()} />
            <button className="btn-main" style={{ flex: "0 0 auto" }} disabled={!nombre.trim()} onClick={guardar}>Guardar</button>
          </div>
          <button className="btn-link mt-6" onClick={() => setAbierto(false)}>Cancelar</button>
        </div>
      )}
    </section>
  );
}

/** Lista de combos guardados (filtro "⭐ Combos" de "¿Comiste algo más?"). */
export function ListaCombos({ comidaId }) {
  const combos = useCombos();
  if (!combos.length) return <div className="empty">Todavía no tenés combos. Agregá extras y tocá “⭐ Guardar estos extras como combo”.</div>;
  return <div>{combos.map((c) => <ComboGuardado key={c.id} combo={c} comidaId={comidaId} />)}</div>;
}

function ComboGuardado({ combo, comidaId }) {
  const dia = useDia();
  const [items, setItems] = useState(combo.items);
  const [reemplazando, setReemplazando] = useState(null); // índice del item con alternativas abiertas
  const [borrar, setBorrar] = useState(false);
  const [ok, setOk] = useState(false);
  const cambiado = JSON.stringify(items) !== JSON.stringify(combo.items);
  const total = macrosCombo(items);

  const setCant = (i, n) => setItems((l) => l.map((it, j) => (j === i ? conCantidad(it, n) : it)));
  const quitar = (i) => { setItems((l) => l.filter((_, j) => j !== i)); setReemplazando(null); };
  const reemplazar = (i, nuevo) => { setItems((l) => l.map((it, j) => (j === i ? nuevo : it))); setReemplazando(null); };

  function agregarTodo() {
    for (const it of items.filter((x) => x.gramos > 0)) {
      const e = extraDeItem(it, comidaId);
      dia.addExtra(e.key, e.nombre, e.vals);
    }
    setOk(true); setTimeout(() => setOk(false), 1800);
  }
  const guardarCambios = () => guardarCombos(leerCombos().map((c) => (c.id === combo.id ? { ...c, items } : c)));
  const borrarCombo = () => guardarCombos(leerCombos().filter((c) => c.id !== combo.id));

  return (
    <section className="combo-guardado">
      <div className="row-between mb-6">
        <span className="producto-nombre">⭐ {combo.nombre}</span>
        {!borrar
          ? <button className="btn-x" aria-label={"Borrar combo " + combo.nombre} onClick={() => setBorrar(true)}>🗑</button>
          : <span className="row"><button className="btn-danger" onClick={borrarCombo}>Borrar</button><button className="btn-outline" onClick={() => setBorrar(false)}>No</button></span>}
      </div>

      {items.map((it, i) => {
        const m = macrosItem(it);
        return (
          <div key={it.nombre + i} className="producto">
            <div className="row-between">
              <div className="producto-nombre">{it.nombre}</div>
              <button className="btn-x" aria-label={"Quitar " + it.nombre + " del combo"} onClick={() => quitar(i)}>✕</button>
            </div>
            <div className="producto-cant">
              <Stepper value={String(cantidadDe(it))} base="" unidad={it.porUnidad ? "und" : it.ml ? "ml" : "g"} ariaLabel={"Cantidad de " + it.nombre} onChange={(v) => setCant(i, v)} />
              <button className="btn-link" onClick={() => setReemplazando(reemplazando === i ? null : i)}>↻ No tengo</button>
            </div>
            <div className="t-xs mt-6">
              <b style={{ color: V }}>{m.p}g P</b> · <span style={{ color: Z }}>{m.c}g C</span> · <span style={{ color: N }}>{m.g}g G</span> · <b style={{ color: A }}>{m.k} kcal</b>
            </div>
            {reemplazando === i && <Alternativas item={it} items={items} onElegir={(n) => reemplazar(i, n)} />}
          </div>
        );
      })}

      {!items.length && <div className="empty">El combo quedó vacío. Borralo o volvé a armarlo.</div>}
      <div className="row-between mt-6">
        <span className="t-xs">
          Total: <b style={{ color: V }}>{total.p}g P</b> · {total.c}g C · {total.g}g G · <b style={{ color: A }}>{total.k} kcal</b>
        </span>
        <button className="btn-add producto-btn" disabled={!items.length} onClick={agregarTodo}>{ok ? "✓ Agregado" : "＋ Agregar combo"}</button>
      </div>
      {cambiado && (
        <div className="row mt-6">
          <button className="btn-link" onClick={guardarCambios}>💾 Guardar estos cambios en el combo</button>
          <button className="btn-link" onClick={() => { setItems(combo.items); setReemplazando(null); }}>↺ Deshacer</button>
        </div>
      )}
    </section>
  );
}

/** Reemplazos parecidos (misma función de macros) para un producto que no tenés. */
function Alternativas({ item, items, onElegir }) {
  const alts = alternativas(item, alimentosActuales(), { excluir: items.map((x) => x.nombre), n: 5 });
  if (!alts.length) return <div className="t-xs soft mt-6">No encontré alternativas parecidas. Probá quitarlo del combo.</div>;
  return (
    <div className="box mt-6">
      <div className="t-xs soft mb-6">Reemplazos con macros parecidos a {item.nombre}:</div>
      {alts.map((a) => {
        const m = macrosItem(a);
        return (
          <button key={a.nombre} className="off-sug-item" onClick={() => onElegir(a)}>
            <span className="t-sm" style={{ color: "var(--fg2)" }}>{a.origen === "mio" ? "⭐ " : ""}{a.nombre} · {cantidadDe(a)} {a.porUnidad ? "und" : a.ml ? "ml" : "g"}</span>
            <span className="t-xs muted" style={{ whiteSpace: "nowrap" }}>
              <span style={{ color: V }}>{m.p}g P</span> · <span style={{ color: Z }}>{m.c}g C</span> · <span style={{ color: N }}>{m.g}g G</span> · <span style={{ color: A }}>{m.k} kcal</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
