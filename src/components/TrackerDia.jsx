// Barra fija superior: progreso del día vs meta. Solo barras, sin sugerencias.
import { useState } from "react";
import { V, Z, N, A, ROJO } from "../lib/theme.js";
import { useDia } from "../state/dia.jsx";
import { Barra } from "./ui.jsx";

const BARRAS = [{ label: "P", k: "p", color: V }, { label: "C", k: "c", color: Z }, { label: "G", k: "g", color: N }, { label: "Kcal", k: "k", color: A }];

export function TrackerDia() {
  const { consumed, reset, meta } = useDia();
  const [confirmReset, setConfirmReset] = useState(false);

  const totalChecked = consumed.p + consumed.c + consumed.g + consumed.k;
  const todoOk = ["p", "c", "g", "k"].every((k) => consumed[k] >= meta[k]) && totalChecked > 0;
  const statusColor = todoOk ? V : "var(--fg5)";
  const statusIcon = todoOk ? "✅" : "📊";

  return (
    <header className="tracker">
      <div className="container tracker-inner">
        <div className="row-between mb-6">
          <span className="tracker-status" style={{ color: statusColor }}>{statusIcon} Tu día — progreso total</span>
          {todoOk && <span className="t-xs" style={{ color: V, fontWeight: 600 }}>¡Meta cumplida! 🏆</span>}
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
      </div>
    </header>
  );
}
