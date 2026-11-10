// "¿No tenés pechuga?": cuántos gramos de otra parte del pollo dan la misma proteína.
import { useState } from "react";
import { V, A } from "../lib/theme.js";
import { PARTES_POLLO } from "../data/catalogo.js";
import { Desplegable } from "./ui.jsx";

export function CalcPollo({ metaProt }) {
  return (
    <Desplegable titulo="🔄 ¿No tenés pechuga? Calculá tu parte de pollo" color={A}>
      <Contenido metaProt={metaProt} />
    </Desplegable>
  );
}

function Contenido({ metaProt }) {
  const [parte, setParte] = useState(null);
  const gramos = parte ? Math.round((metaProt / parte.pPor100) * 100) : null;

  return (
    <div>
      <div className="t-xs soft mb-8">
        Meta: <span className="bold" style={{ color: V }}>{metaProt}g de proteína</span> — Elegí la parte que tenés:
      </div>
      <div className="grid-auto mb-10">
        {PARTES_POLLO.map((p) => {
          const on = parte?.label === p.label;
          return (
            <button
              key={p.label} onClick={() => setParte(p)} aria-pressed={on}
              className={"tile" + (on ? " is-on" : "")} style={on ? { color: V, background: "rgba(157,188,110,.15)" } : undefined}
            >
              <div className="tile-title" style={on ? { color: V } : undefined}>{p.emoji} {p.label}</div>
              <div className="tile-sub">{p.pPor100}g P · {p.gPor100}g G · {p.kPor100} kcal /100g</div>
            </button>
          );
        })}
      </div>
      {parte ? (
        <div className="summary center" style={{ background: "rgba(157,188,110,.1)", borderColor: "rgba(157,188,110,.3)" }}>
          <div className="t-sm soft mb-4">
            Para {metaProt}g de proteína con <strong style={{ color: "var(--fg2)" }}>{parte.emoji} {parte.label}</strong>:
          </div>
          <div style={{ fontSize: 38, fontWeight: 900, color: V, lineHeight: 1 }}>{gramos}g</div>
          <div className="t-sm muted mt-6">
            {Math.round((gramos / 100) * parte.kPor100)} kcal · {Math.round((gramos / 100) * parte.gPor100)}g grasa · {metaProt}g proteína ✓
          </div>
          {parte.label !== "Pechuga sin piel" && (
            <div className="t-xs muted mt-6" style={{ borderTop: "1px solid var(--border2)", paddingTop: 6 }}>
              Equivale a {Math.round((metaProt / 23) * 100)}g de pechuga sin piel
            </div>
          )}
        </div>
      ) : (
        <div className="empty">↑ Tocá la parte que tenés disponible</div>
      )}
    </div>
  );
}
