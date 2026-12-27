// 📏 Medidas del cuerpo (Progreso): todo OPCIONAL. Guardás lo que tengas a mano (aunque sea un solo dato) y la app
// estima grasa/músculo cuando hay datos suficientes. La lógica vive en lib/cuerpo.js.
import { useState } from "react";
import { V } from "../lib/theme.js";
import { fechaCorta } from "../lib/fechas.js";
import { CAMPOS, limpiarRegistro, puntos, lectura } from "../lib/cuerpo.js";
import { lsGet, lsSet } from "../lib/storage.js";
import { useDia } from "../state/dia.jsx";

const LS = "plannut_medidas";
const num = (x) => String(x).replace(".", ",");
const kg = (x) => x.toLocaleString("es-PE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function CuerpoProgreso() {
  const { hoy, pesos, perfil } = useDia();
  const [medidas, setMedidas] = useState(() => lsGet(LS, {}));
  const [form, setForm] = useState(() => Object.fromEntries(CAMPOS.map(({ k }) => [k, lsGet(LS, {})[hoy]?.[k] != null ? num(lsGet(LS, {})[hoy][k]) : ""])));
  const [guardado, setGuardado] = useState(false);

  const limpio = limpiarRegistro(form);
  const pts = puntos(medidas, pesos, perfil.altura);
  const lec = lectura(pts);
  const ultimo = pts.at(-1);

  const guardar = () => {
    if (!limpio) return;
    const nuevo = { ...medidas, [hoy]: limpio };
    lsSet(LS, nuevo); setMedidas(nuevo); setGuardado(true);
  };
  const borrar = (f) => {
    const { [f]: _, ...resto } = medidas;
    lsSet(LS, resto); setMedidas(resto);
  };

  return (
    <section className="panel mb-10">
      <div className="caps mb-6">📏 Medidas del cuerpo</div>
      <div className="t-xs soft mb-6">Todo es opcional: anotá lo que tengas a mano, aunque sea un solo dato. Con una cinta métrica, una vez por semana, en ayunas y a la misma hora. La cintura y el cuello juntos permiten estimar tu % de grasa.</div>
      <form onSubmit={(e) => { e.preventDefault(); guardar(); }}>
        <div className="cuerpo-grid">
          {CAMPOS.map((c) => (
            <label key={c.k} className="cuerpo-campo">
              <span className="t-sm">{c.label} <span className="t-xs soft">cm</span></span>
              <input className="num-input wide" inputMode="decimal" placeholder="—" value={form[c.k]} aria-label={`${c.label} en centímetros`}
                onChange={(e) => { setForm({ ...form, [c.k]: e.target.value }); setGuardado(false); }} />
              <span className="t-xs soft">{c.ayuda}</span>
            </label>
          ))}
        </div>
        <button type="submit" className="btn-primary mt-6" disabled={!limpio}>{guardado ? "✓ Guardado" : `Guardar medidas de hoy`}</button>
      </form>

      {ultimo?.pct != null && (
        <div className="peso-sug mt-10" style={{ borderColor: V }}>
          <div className="t-sm">Grasa estimada: <b>{String(ultimo.pct).replace(".", ",")} %</b>
            {ultimo.comp && <> · grasa ≈ {kg(ultimo.comp.grasaKg)} kg · masa magra ≈ {kg(ultimo.comp.magraKg)} kg</>}</div>
          <div className="t-xs soft mt-6">Es una estimación con ±3–4 % de error. Sirve para ver la tendencia, no el número exacto.</div>
        </div>
      )}
      {pts.length > 0 && <div className="t-sm mt-10">{lec.texto}</div>}
      {!pts.length && <div className="t-sm mt-10 soft">Todavía no guardaste medidas.</div>}

      {pts.length > 0 && (
        <>
          <div className="caps mt-10 mb-4">Últimas medidas</div>
          <div className="peso-lista">
            {[...pts].reverse().slice(0, 5).map((p) => (
              <div key={p.fecha} className="row-between t-sm">
                <span className="soft">{fechaCorta(p.fecha)}</span>
                <span>{CAMPOS.filter((c) => p[c.k] > 0).map((c) => `${c.label} ${num(p[c.k])}`).join(" · ")}{p.pct != null ? ` · ${num(p.pct)} % grasa` : ""}</span>
                <button type="button" className="btn-link" onClick={() => borrar(p.fecha)} aria-label={`Borrar medidas del ${fechaCorta(p.fecha)}`}>✕</button>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
