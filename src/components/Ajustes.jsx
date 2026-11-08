// Ajustes: perfil (cabecera) y metas diarias por plan y actividad.
// Se guardan como overrides sobre los valores por defecto de src/data/planes.js.
import { V, Z, N, A } from "../lib/theme.js";
import { kcalSegunMacros } from "../lib/metas.js";
import { METAS, PERFIL_DEFECTO, PLANES } from "../data/planes.js";
import { useDia } from "../state/dia.jsx";
import { Desplegable } from "./ui.jsx";

const CAMPOS_PERFIL = [
  ["altura", "Altura (m)", "decimal"], ["peso", "Peso (kg)", "decimal"],
  ["diasGym", "Días de gym", "text"], ["entreno", "Entreno", "text"],
];
const MACROS = [["p", "Prot g", V], ["c", "Carb g", Z], ["g", "Grasa g", N], ["k", "Kcal", A]];
const ACTS = [["gym", "🏋️ Gym"], ["rest", "🛌 Descanso"]];

export function Ajustes() {
  return (
    <section className="panel">
      <Desplegable titulo="⚙️ Ajustes · perfil y metas" color={null}>
        <Contenido />
      </Desplegable>
    </section>
  );
}

function Contenido() {
  const { config, metas, setPerfil, setMeta, restaurarAjustes } = useDia();
  const perfil = { ...PERFIL_DEFECTO, ...config.perfil };
  const hayCambios = Object.keys(config.perfil).length > 0 || Object.keys(config.metas).length > 0;

  return (
    <div>
      <div className="caps mb-6">Perfil</div>
      <div className="form-grid mb-10" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))" }}>
        {CAMPOS_PERFIL.map(([campo, label, modo]) => (
          <label key={campo}>
            <span className="field-label">{label}</span>
            <input
              className="text-input" inputMode={modo} value={perfil[campo]}
              onChange={(e) => setPerfil(campo, e.target.value)}
            />
          </label>
        ))}
      </div>

      <div className="caps mb-6">Metas diarias</div>
      {Object.values(PLANES).map((plan) => (
        <div key={plan.id} className="box mb-8">
          <div className="t-sm bold mb-6" style={{ color: plan.color }}>{plan.emoji} {plan.nombre}</div>
          <div className="table-wrap">
            <table className="metas-table">
              <thead>
                <tr><th className="th-left" />{MACROS.map(([k, l, c]) => <th key={k} style={{ color: c }}>{l}</th>)}</tr>
              </thead>
              <tbody>
                {ACTS.map(([act, label]) => {
                  const meta = metas[plan.id][act];
                  const kcalMacros = kcalSegunMacros(meta);
                  const desfase = Math.abs(kcalMacros - meta.k) > meta.k * 0.1;
                  return (
                    <tr key={act} style={{ borderBottom: "none" }}>
                      <td className="t-xs soft" style={{ whiteSpace: "nowrap" }}>
                        {label}
                        {desfase && <div className="warn-text" title="Las kcal no cuadran con los macros (4/4/9)">⚠️ macros = {kcalMacros} kcal</div>}
                      </td>
                      {MACROS.map(([k]) => (
                        <td key={k}>
                          <input
                            type="number" inputMode="numeric" min={0} className="num-input"
                            aria-label={`${plan.nombre} ${label} ${k}`}
                            value={config.metas?.[plan.id]?.[act]?.[k] ?? METAS[plan.id][act][k]}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => setMeta(plan.id, act, k, e.target.value)}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <div className="row-between mt-8">
        <span className="t-xs muted">Los cambios se guardan solos en este dispositivo.</span>
        <button className="btn-link" disabled={!hayCambios} onClick={restaurarAjustes} style={hayCambios ? undefined : { opacity: 0.4 }}>
          ↺ Restaurar valores originales
        </button>
      </div>
    </div>
  );
}
