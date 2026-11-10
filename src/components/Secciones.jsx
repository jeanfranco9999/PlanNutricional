// Secciones de la página: cabecera, selector de día, resumen de metas y reglas.
import { V, Z, N, A, LILA, alpha } from "../lib/theme.js";
import { proteinaPorKg } from "../lib/metas.js";
import { PLANES, REGLAS_DE_ORO } from "../data/planes.js";
import { useDia } from "../state/dia.jsx";

export function Cabecera() {
  const { modo, perfilTexto } = useDia();
  const [t1, t2] = PLANES[modo].titulo;
  return (
    <div className="header">
      <div className="badge">Plan personalizado · Perú</div>
      <h1 className="title">{t1}<span style={{ color: N }}>{t2}</span></h1>
      {perfilTexto && <div className="subtitle">{perfilTexto}</div>}
    </div>
  );
}

function Opcion({ activo, color, emoji, titulo, detalle, onClick }) {
  return (
    <button
      className="choice" aria-pressed={activo} onClick={onClick}
      style={activo ? { borderColor: color, background: alpha(color, 0.12) } : undefined}
    >
      <div className="choice-emoji">{emoji}</div>
      <div className="choice-title" style={activo ? { color } : undefined}>{titulo}</div>
      <div className="choice-detail">{detalle}</div>
    </button>
  );
}

export function SelectorDia() {
  const { modo, setModo, act, setAct, metas } = useDia();
  const m = metas[modo];
  return (
    <section className="panel">
      <div className="caps center mb-8">¿Cómo es tu día hoy?</div>
      <div className="grid-2 mb-10">
        {Object.values(PLANES).map((p) => (
          <Opcion key={p.id} activo={modo === p.id} color={p.color} emoji={p.emoji} titulo={p.nombre} detalle={p.resumen} onClick={() => setModo(p.id)} />
        ))}
      </div>
      <div className="divider">
        <div className="caps center mb-8">Actividad de hoy</div>
        <div className="grid-2">
          <Opcion activo={act === "gym"} color={Z} emoji="🏋️" titulo="Día de gym" detalle={`${m.gym.c}g C · ${m.gym.k} kcal`} onClick={() => setAct("gym")} />
          <Opcion activo={act === "rest"} color={LILA} emoji="🛌" titulo="Día de descanso" detalle={`${m.rest.c}g C · ${m.rest.k} kcal`} onClick={() => setAct("rest")} />
        </div>
        <div className="hint">
          {act === "gym"
            ? "💪 Día gym: más carbos para energía y recuperación. Proteína igual."
            : "🛌 Día descanso: menos carbos y calorías. Proteína igual para no perder músculo."}
        </div>
      </div>
    </section>
  );
}

/** Metas del día (de METAS + Ajustes). */
export function ResumenMetas() {
  const { meta, perfil } = useDia();
  const pkg = proteinaPorKg(meta.p, Number(perfil.peso));
  const items = [[meta.k.toLocaleString("es-PE"), A, "Calorías"], [meta.p + "g", V, "Proteína"], [meta.c + "g", Z, "Carbos"], [meta.g + "g", N, "Grasa"]];
  return (
    <section className="panel" style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div className="grid-4 totales" style={{ gap: 8 }}>
        {items.map(([n, c, l]) => (
          <div key={l} className="stat">
            <div className="stat-value" style={{ color: c }}>{n}</div>
            <div className="stat-label">Meta {l}</div>
          </div>
        ))}
      </div>
      {pkg && <div className="t-xs muted center mt-8">≈ {pkg} g de proteína por kg de peso corporal</div>}
    </section>
  );
}

export function ReglasDeOro() {
  return (
    <section className="panel" style={{ marginTop: 14, padding: 14 }}>
      <h2 className="panel-title">REGLAS DE ORO 💪</h2>
      <ul className="rules">
        {REGLAS_DE_ORO.map((t) => <li key={t}>{t}</li>)}
      </ul>
    </section>
  );
}
