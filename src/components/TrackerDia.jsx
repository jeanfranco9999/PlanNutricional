// Barra fija superior: progreso del día vs meta + alerta de déficit/exceso calórico.
import { useState } from "react";
import { V, Z, N, A, ROJO } from "../lib/theme.js";
import { useDia } from "../state/dia.jsx";
import { Barra } from "./ui.jsx";

const BARRAS = [{ label: "P", k: "p", color: V }, { label: "C", k: "c", color: Z }, { label: "G", k: "g", color: N }, { label: "Kcal", k: "k", color: A }];

/** Minutos de actividad para quemar X kcal (estimación para 86kg, entreno moderado-intenso). */
function minutosCardio(kcal) {
  // ~8 kcal/min caminando rápido / trotando suave para 86kg
  return Math.round(kcal / 8);
}

export function TrackerDia() {
  const { consumed, reset, meta } = useDia();
  const [confirmReset, setConfirmReset] = useState(false);

  const totalChecked = consumed.p + consumed.c + consumed.g + consumed.k;
  const todoOk = ["p", "c", "g", "k"].every((k) => consumed[k] >= meta[k]) && totalChecked > 0;
  const statusColor = todoOk ? V : "var(--fg5)";
  const statusIcon = todoOk ? "✅" : "📊";

  // Indicador calórico
  const kcalConsumida = consumed.k;
  const kcalMeta = meta.k;
  const difKcal = kcalConsumida - kcalMeta; // positivo = exceso, negativo = déficit
  const hayKcal = kcalConsumida > 0;
  const exceso = difKcal > 50;    // más de 50 kcal sobre la meta = alerta
  const deficit = difKcal < -50;  // más de 50 kcal bajo la meta = ok (déficit planificado)
  const enMeta = hayKcal && !exceso && !deficit;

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

        {/* Indicador calórico */}
        {hayKcal && (
          <div className={`kcal-alerta${exceso ? " kcal-exceso" : deficit ? " kcal-deficit" : " kcal-ok"}`}>
            {exceso && (
              <>
                <span className="kcal-alerta-icon">⚠️</span>
                <div>
                  <div className="kcal-alerta-titulo">Te pasaste {difKcal} kcal hoy</div>
                  <div className="kcal-alerta-detalle">
                    Para compensar: ~{minutosCardio(difKcal)} min trotando suave o {Math.round(difKcal / 5)} min de HIIT
                  </div>
                </div>
              </>
            )}
            {deficit && (
              <>
                <span className="kcal-alerta-icon">🔥</span>
                <div>
                  <div className="kcal-alerta-titulo">Déficit de {Math.abs(difKcal)} kcal — ¡bien!</div>
                  <div className="kcal-alerta-detalle">Estás en déficit calórico planificado para bajar de peso</div>
                </div>
              </>
            )}
            {enMeta && (
              <>
                <span className="kcal-alerta-icon">✅</span>
                <div>
                  <div className="kcal-alerta-titulo">Calorías en meta</div>
                  <div className="kcal-alerta-detalle">Justo en el rango planificado para hoy</div>
                </div>
              </>
            )}
          </div>
        )}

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
