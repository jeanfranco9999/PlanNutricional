// Historial de días anteriores. Cada día se guarda solo al pasar la medianoche
// (ver cerrarDiaSiCambio en src/state/migracion.js).
import { useState } from "react";
import { V, Z, N, A, ROJO } from "../lib/theme.js";
import { fechaCorta } from "../lib/fechas.js";
import { resumenHistorial } from "../state/migracion.js";
import { PLANES } from "../data/planes.js";
import { useDia } from "../state/dia.jsx";
import { Desplegable, Barra } from "./ui.jsx";

const MACROS = [["p", V], ["c", Z], ["g", N], ["k", A]];
const POR_PAGINA = 14;

export function Historial() {
  const { historial } = useDia();
  const titulo = historial.length ? `📅 Historial · ${historial.length} día${historial.length > 1 ? "s" : ""}` : "📅 Historial";
  return (
    <section className="panel">
      <Desplegable titulo={titulo} color={Z}>
        <Contenido />
      </Desplegable>
    </section>
  );
}

function Contenido() {
  const { historial, borrarHistorial } = useDia();
  const [verTodo, setVerTodo] = useState(false);
  const [confirmar, setConfirmar] = useState(false);

  if (!historial.length) {
    return <div className="empty">Todavía no hay días guardados. Cada día se guarda solo a la medianoche con lo que marcaste.</div>;
  }
  const r = resumenHistorial(historial);
  const lista = verTodo ? historial : historial.slice(0, POR_PAGINA);

  return (
    <div>
      <div className="grid-auto mb-10" style={{ gridTemplateColumns: "repeat(3, minmax(0,1fr))" }}>
        <Dato valor={r.dias} label="Días" />
        <Dato valor={`${r.diasMetaP}/${r.dias}`} label="Meta proteína" color={V} />
        <Dato valor={r.promP + "g"} label="Prom. proteína" color={V} />
      </div>
      <div className="caps mb-4" style={{ display: "grid", gridTemplateColumns: "74px 1fr auto", gap: 10 }}>
        <span>Día</span><span>P · C · G · kcal (% de la meta)</span><span />
      </div>
      {lista.map((h) => {
        const okP = h.consumido.p >= h.meta.p * 0.9;
        return (
          <div key={h.fecha} className="hist-row">
            <div>
              <div className="hist-date">{fechaCorta(h.fecha)}</div>
              <div className="t-xs muted">{PLANES[h.modo]?.emoji} {h.act === "gym" ? "🏋️" : "🛌"}</div>
            </div>
            <div className="hist-bars">
              {MACROS.map(([k, color]) => {
                const pct = h.meta[k] > 0 ? Math.round((h.consumido[k] / h.meta[k]) * 100) : 0;
                return (
                  <div key={k} title={`${h.consumido[k]} / ${h.meta[k]}`}>
                    <Barra pct={pct} color={pct > 110 ? ROJO : color} />
                    <div className="t-xs" style={{ color, marginTop: 2 }}>{pct}%</div>
                  </div>
                );
              })}
            </div>
            <div className="hist-ok" aria-label={okP ? "Meta de proteína cumplida" : "Meta de proteína no cumplida"}>{okP ? "✅" : "—"}</div>
          </div>
        );
      })}
      <div className="row-between mt-8">
        {historial.length > POR_PAGINA
          ? <button className="btn-link" onClick={() => setVerTodo(!verTodo)}>{verTodo ? "Ver menos" : `Ver los ${historial.length} días`}</button>
          : <span />}
        {!confirmar ? (
          <button className="btn-link" onClick={() => setConfirmar(true)}>🗑 Borrar historial</button>
        ) : (
          <span className="row">
            <span className="t-xs soft">¿Seguro?</span>
            <button className="btn-danger" onClick={() => { borrarHistorial(); setConfirmar(false); }}>Sí</button>
            <button className="btn-outline" onClick={() => setConfirmar(false)}>No</button>
          </span>
        )}
      </div>
    </div>
  );
}

function Dato({ valor, label, color }) {
  return (
    <div className="box center">
      <div className="bold" style={{ fontSize: 18, color: color || "var(--fg)" }}>{valor}</div>
      <div className="caps">{label}</div>
    </div>
  );
}
