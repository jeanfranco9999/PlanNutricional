// Barra fija superior: progreso del día vs meta y sugerencias de lo que falta.
import { useState } from "react";
import { V, Z, N, A, ROJO, COLOR_MACRO } from "../lib/theme.js";
import { cantidadParaCubrir, kcalDeMacros } from "../lib/macros.js";
import { SUGERENCIAS_FALTANTES } from "../data/catalogo.js";
import { useDia } from "../state/dia.jsx";
import { Barra } from "./ui.jsx";

const BARRAS = [{ label: "P", k: "p", color: V }, { label: "C", k: "c", color: Z }, { label: "G", k: "g", color: N }, { label: "Kcal", k: "k", color: A }];

export function TrackerDia({ totalComidas }) {
  const { consumed, comidasConMarcas, reset, meta } = useDia();
  const [verDetalle, setVerDetalle] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const falta = Object.fromEntries(["p", "c", "g", "k"].map((k) => [k, Math.max(0, meta[k] - consumed[k])]));
  const hayFaltante = falta.p > 5 || falta.c > 10 || falta.g > 5 || falta.k > 100;
  const totalChecked = consumed.p + consumed.c + consumed.g + consumed.k;
  const urgente = comidasConMarcas >= 1 && hayFaltante;
  const casiFinal = comidasConMarcas >= totalComidas - 1 && hayFaltante;
  const todoOk = !hayFaltante && totalChecked > 0;

  const statusColor = todoOk ? V : casiFinal ? ROJO : urgente ? A : "var(--fg5)";
  const statusIcon = todoOk ? "✅" : casiFinal ? "⚠️" : urgente ? "🔔" : "📊";
  const mostrarPanel = verDetalle || casiFinal;

  return (
    <header className="tracker">
      <div className="container tracker-inner">
        <div className="row-between mb-6">
          <span className="tracker-status" style={{ color: statusColor }}>{statusIcon} Tu día — lo que comiste</span>
          <button
            className="btn-link" aria-expanded={mostrarPanel} onClick={() => setVerDetalle((v) => !v)}
            style={urgente || casiFinal ? { color: statusColor, background: "rgba(239,192,67,.1)" } : undefined}
          >
            {casiFinal ? "⚠️ Ver lo que falta" : urgente ? "🔔 Qué agregar" : verDetalle ? "▲ ocultar" : "▼ detalle"}
          </button>
        </div>
        <div className="grid-4">
          {BARRAS.map(({ label, k, color }) => {
            const val = consumed[k], max = meta[k], over = val > max;
            const u = k === "k" ? "" : " g";
            return (
              <div key={k}>
                <Barra grande pct={max > 0 ? (val / max) * 100 : 0} color={over ? ROJO : color} />
                <div className="row-between" style={{ flexWrap: "wrap", gap: 2, marginTop: 3, alignItems: "baseline" }}>
                  <span className="tracker-val" style={{ color: over ? ROJO : color }}>{label}: {val}{u}</span>
                  <span className="tracker-max">/{max}{u}</span>
                </div>
              </div>
            );
          })}
        </div>
        {totalChecked === 0 && <div className="t-xs muted center mt-6">Marcá ✓ los ingredientes que comiste para ver el progreso</div>}
        {totalChecked > 0 && (
          <div className="row mt-6" style={{ justifyContent: "flex-end" }}>
            {!confirmReset ? (
              <button className="btn-link" onClick={() => setConfirmReset(true)}>🗑 reiniciar día</button>
            ) : (
              <>
                <span className="t-xs soft">¿Borrar lo marcado hoy?</span>
                <button className="btn-danger" onClick={() => { reset(); setConfirmReset(false); }}>Sí</button>
                <button className="btn-outline" onClick={() => setConfirmReset(false)}>No</button>
              </>
            )}
          </div>
        )}

        {mostrarPanel && hayFaltante && (
          <div className="tracker-detail" style={{ borderColor: casiFinal ? "rgba(224,80,80,.35)" : "rgba(239,192,67,.2)" }}>
            <div className="caps mb-10" style={{ color: casiFinal ? ROJO : A }}>
              {casiFinal ? "⚠️ Poco tiempo — agregá esto al siguiente plato:" : "🔔 Para cerrar el día, en el siguiente plato sumá:"}
            </div>
            <div className="sugerencias">
              {["p", "c", "g"].map((macro) => {
                const grupo = SUGERENCIAS_FALTANTES[macro];
                return falta[macro] > grupo.umbral && <GrupoSugerencias key={macro} macro={macro} grupo={grupo} falta={falta[macro]} />;
              })}
            </div>
          </div>
        )}

        {mostrarPanel && !hayFaltante && totalChecked > 0 && (
          <div className="summary center mt-10" style={{ background: "rgba(157,188,110,.08)", borderColor: "rgba(157,188,110,.25)" }}>
            <div style={{ fontSize: 22, marginBottom: 4 }}>🏆</div>
            <div className="t-md bold" style={{ color: V }}>
              {consumed.p >= meta.p && consumed.c >= meta.c ? "¡Día cerrado perfectamente! Llegaste a todas las metas." : "¡Vas muy bien! Seguí así."}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

/** Cuánto de un alimento sugerido cubre lo que falta del macro. */
function calcularSugerencia(s, macro, falta) {
  if (s.porUnidad) {
    const und = Math.ceil(falta / s.porUnidad[macro]);
    const [p, c, g] = ["p", "c", "g"].map((k) => Math.round(und * s.porUnidad[k]));
    return { cantidad: `${und} ${s.nombreUnidad}`, p, c, g, k: kcalDeMacros(p, c, g) };
  }
  const gr = cantidadParaCubrir(falta, s.por100[macro], s.paso);
  const [p, c, g] = ["p", "c", "g"].map((k) => Math.round((gr / 100) * s.por100[k]));
  return { cantidad: gr + "g", p, c, g, k: kcalDeMacros(p, c, g) };
}

function GrupoSugerencias({ macro, grupo, falta }) {
  const color = COLOR_MACRO[macro];
  const sufijo = { p: "g P", c: "g C", g: "g G" }[macro];
  return (
    <div>
      <div className="caps mb-6" style={{ color }}>{grupo.titulo.replace("{n}", falta)}</div>
      <div className="stack">
        {grupo.items.map((s) => {
          const r = calcularSugerencia(s, macro, falta);
          return (
            <div key={s.alimento} className="sug-item">
              <div className="row grow" style={{ gap: 8 }}>
                <span className="sug-emoji">{s.emoji}</span>
                <div className="grow">
                  <div className="sug-name">{s.alimento}</div>
                  <div className="t-xs muted">{s.nota}</div>
                </div>
              </div>
              <div style={{ flexShrink: 0 }}>
                <div className="sug-cant" style={{ color }}>{r.cantidad}</div>
                <div className="t-xs muted" style={{ textAlign: "right" }}>
                  <span style={{ color }}>{r[macro]}{sufijo}</span> · <span style={{ color: A }}>{r.k} kcal</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
