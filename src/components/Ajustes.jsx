// Ajustes: perfil (cabecera) y metas diarias por plan y actividad.
// Se guardan como overrides sobre los valores por defecto de src/data/planes.js.
import { V, Z, N, A } from "../lib/theme.js";
import { kcalSegunMacros } from "../lib/metas.js";
import { METAS, PERFIL_DEFECTO, PLANES } from "../data/planes.js";
import { useDia } from "../state/dia.jsx";
import { useState } from "react";
import { armarRespaldo, leerRespaldo, fusionarProductos } from "../lib/respaldo.js";

const CAMPOS_PERFIL = [
  ["altura", "Altura (m)", "decimal"], ["peso", "Peso (kg)", "decimal"],
  ["diasGym", "Días de gym", "text"], ["entreno", "Entreno", "text"],
];
const MACROS = [["p", "Prot g", V], ["c", "Carb g", Z], ["g", "Grasa g", N], ["k", "Kcal", A]];
const ACTS = [["gym", "🏋️ Gym"], ["rest", "🛌 Descanso"]];

export function Ajustes() {
  return <section className="panel"><Contenido /></section>;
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
      <Respaldo />
      <div className="t-xs muted mt-8">Versión: {typeof __BUILD__ === "string" ? __BUILD__ : "dev"}</div>
    </div>
  );
}

/** Copia de seguridad: copiar todo / pegar y restaurar (para cambiar de dispositivo o de dirección web). */
function Respaldo() {
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState("");
  const leido = texto.trim() ? leerRespaldo(texto) : null;

  const copiar = async () => {
    const t = armarRespaldo(localStorage);
    try { await navigator.clipboard.writeText(t); setAviso("✓ Copiado. Pegalo donde quieras restaurarlo."); }
    catch { setTexto(t); setAviso("No pude copiar solo: el texto quedó abajo, seleccionalo y copialo."); }
  };
  const restaurar = () => {
    if (!leido?.ok) return;
    try {
      if (leido.soloProductos) {
        let actuales = [];
        try { actuales = JSON.parse(localStorage.getItem("plannut_ingredientes_custom") || "[]") || []; } catch { /* vacío */ }
        localStorage.setItem("plannut_ingredientes_custom", JSON.stringify(fusionarProductos(actuales, leido.productos)));
      } else {
        Object.entries(leido.datos).forEach(([k, v]) => localStorage.setItem(k, v));
      }
      location.reload();
    } catch { setAviso("No pude guardar los datos en este dispositivo."); }
  };

  return (
    <div className="mt-8">
      <div className="caps mb-6">Copia de seguridad</div>
      <div className="t-xs muted mb-6">Pasá tus comidas marcadas, pesos y productos a otro dispositivo o dirección web.</div>
      <button className="btn-link" onClick={copiar}>📋 Copiar mis datos</button>
      <textarea
        className="field" rows={3} value={texto} placeholder="Pegá acá los datos copiados para restaurarlos"
        onChange={(e) => { setTexto(e.target.value); setAviso(""); }}
        style={{ width: "100%", marginTop: 8 }}
      />
      {leido && !leido.ok && <div className="t-xs" style={{ color: "#f87171" }}>{leido.error}</div>}
      {leido?.ok && (
        <div className="mt-8">
          <div className="t-xs muted mb-6">
            {leido.soloProductos
              ? `Encontré ${leido.resumen.productos} productos. Se suman a los que ya tenés; no se borra nada.`
              : `Encontré ${leido.resumen.dias} días guardados, ${leido.resumen.pesos} pesos y ${leido.resumen.productos} productos. Restaurar reemplaza lo que hay en este dispositivo.`}
          </div>
          <button className="btn-link" onClick={restaurar}>⬇️ Restaurar estos datos</button>
        </div>
      )}
      {aviso && <div className="t-xs muted mt-8">{aviso}</div>}
    </div>
  );
}
