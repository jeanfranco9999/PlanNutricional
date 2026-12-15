// Peso diario: fila rápida en Inicio (PesoRapido) y panel de Progreso con gráfico,
// ritmo semanal y sugerencia de ajuste de metas (PesoProgreso). La lógica vive en lib/peso.js.
import { useState } from "react";
import { V, A, ROJO } from "../lib/theme.js";
import { fechaCorta } from "../lib/fechas.js";
import { ajustarMetas, ritmoSemanal, serieDePesos, sugerirAjuste, suavizada, tendencia, validarPeso, MIN_REGISTROS } from "../lib/peso.js";
import { useDia } from "../state/dia.jsx";

const kg = (x) => x.toLocaleString("es-PE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const signo = (x) => (x > 0 ? "+" : x < 0 ? "−" : "") + kg(Math.abs(x));

/** Línea de tendencia legible: "Tendencia 85.9 kg · −0.4 kg/sem". */
function textoTendencia(r) {
  if (!r.ok) return r.n >= 1 ? `${r.n}/${MIN_REGISTROS} registros para ver tu tendencia` : null;
  return `Tendencia ${kg(r.actual)} kg · ${signo(r.kgSemana)} kg/sem`;
}

/** Fila de Inicio: peso del día visto (editable). */
export function PesoRapido() {
  const { fechaVista, hoy, pesos, setPeso, borrarPeso, config } = useDia();
  const actual = pesos[fechaVista];
  const [editando, setEditando] = useState(false);
  const [txt, setTxt] = useState("");
  const ritmo = ritmoSemanal(pesos, hoy, config.ajustePeso);
  const t = textoTendencia(ritmo);
  const valido = validarPeso(txt);

  const guardar = () => { if (valido) { setPeso(valido, fechaVista); setEditando(false); setTxt(""); } };
  const abrir = () => { setTxt(actual ? String(actual) : ""); setEditando(true); };

  if (actual && !editando) {
    return (
      <div className="peso-fila">
        <span className="peso-valor">⚖️ <b>{kg(actual)}</b> kg</span>
        {t && <span className="t-xs soft peso-tend">{t}</span>}
        <button className="btn-link" onClick={abrir} aria-label="Editar peso">✎ Editar</button>
      </div>
    );
  }
  return (
    <form className="peso-fila" onSubmit={(e) => { e.preventDefault(); guardar(); }}>
      <label className="peso-valor" htmlFor="peso-in">⚖️ Peso</label>
      <input id="peso-in" className="num-input peso-input" inputMode="decimal" placeholder="ej. 85,4" value={txt}
        onChange={(e) => setTxt(e.target.value)} aria-label="Peso en kilos" />
      <span className="unit">kg</span>
      <button type="submit" className="btn-add peso-btn" disabled={!valido}>Guardar</button>
      {editando && (
        <>
          <button type="button" className="btn-link" onClick={() => setEditando(false)}>Cancelar</button>
          {actual && <button type="button" className="btn-link" onClick={() => { borrarPeso(fechaVista); setEditando(false); }}>Borrar</button>}
        </>
      )}
      {!editando && t && <span className="t-xs soft peso-tend">{t}</span>}
    </form>
  );
}

/** Gráfico de los últimos registros: puntos reales + línea suavizada. */
function Grafico({ serie }) {
  const W = 320, H = 110, PX = 30, PY = 14;
  const suav = suavizada(serie);
  const vals = [...serie, ...suav].map((s) => s.kg);
  const min = Math.floor(Math.min(...vals) - 0.3), max = Math.ceil(Math.max(...vals) + 0.3);
  const t0 = Date.parse(serie[0].fecha), t1 = Date.parse(serie.at(-1).fecha);
  const x = (f) => PX + (t1 === t0 ? (W - PX - 6) / 2 : ((Date.parse(f) - t0) / (t1 - t0)) * (W - PX - 6));
  const y = (v) => PY + (1 - (v - min) / (max - min)) * (H - 2 * PY);
  const linea = suav.map((s, i) => `${i ? "L" : "M"}${x(s.fecha).toFixed(1)},${y(s.kg).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="peso-chart" role="img"
      aria-label={`Peso de ${fechaCorta(serie[0].fecha)} a ${fechaCorta(serie.at(-1).fecha)}: de ${kg(serie[0].kg)} a ${kg(serie.at(-1).kg)} kg`}>
      {[min, (min + max) / 2, max].map((v) => (
        <g key={v}>
          <line x1={PX} x2={W - 6} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth="1" />
          <text x={PX - 4} y={y(v) + 3} textAnchor="end" fontSize="9" fill="var(--fg5)">{Math.round(v * 10) / 10}</text>
        </g>
      ))}
      <path d={linea} fill="none" stroke={V} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {serie.map((s) => <circle key={s.fecha} cx={x(s.fecha)} cy={y(s.kg)} r="2.5" fill="var(--fg4)" />)}
      <text x={PX} y={H - 1} fontSize="9" fill="var(--fg5)">{fechaCorta(serie[0].fecha)}</text>
      <text x={W - 6} y={H - 1} textAnchor="end" fontSize="9" fill="var(--fg5)">{fechaCorta(serie.at(-1).fecha)}</text>
    </svg>
  );
}

/** Panel de Progreso: gráfico, ritmo, sugerencia de metas y últimos registros. */
export function PesoProgreso() {
  const { pesos, hoy, config, metas, aplicarAjustePeso, borrarPeso } = useDia();
  const serieTodo = serieDePesos(pesos);
  const serie = serieTodo.slice(-30);
  const ritmo = ritmoSemanal(pesos, hoy, config.ajustePeso);
  const sug = sugerirAjuste(ritmo, metas);
  const total = serie.length >= 2 ? tendencia(serie) : null;

  if (!serieTodo.length) {
    return <section className="panel mb-10"><div className="caps mb-6">⚖️ Peso</div>
      <div className="empty">Registrá tu peso cada mañana desde la pantalla del día. Con 5 registros en 10 días te digo si vas a buen ritmo y si conviene ajustar tus metas.</div></section>;
  }
  const nuevas = sug.deltaKcal ? ajustarMetas(metas, sug.deltaKcal) : null;
  const primera = Object.keys(metas)[0];
  const dif = serieTodo.length > 1 ? serieTodo.at(-1).kg - serieTodo[0].kg : 0;
  const colorSug = sug.tipo === "bien" ? V : sug.tipo === "datos" ? "var(--fg4)" : A;

  return (
    <section className="panel mb-10">
      <div className="caps mb-6">⚖️ Peso</div>
      <div className="peso-stats">
        <div><b>{kg(serieTodo.at(-1).kg)}</b><span className="caps">Último kg</span></div>
        <div><b>{ritmo.ok ? kg(ritmo.actual) : "—"}</b><span className="caps">Tendencia kg</span></div>
        <div><b style={{ color: ritmo.ok ? (ritmo.kgSemana <= 0 ? V : ROJO) : undefined }}>{ritmo.ok ? signo(ritmo.kgSemana) : "—"}</b><span className="caps">kg / semana</span></div>
      </div>
      {serie.length >= 2 ? <Grafico serie={serie} /> : <div className="t-xs soft mb-6">Con 2 registros ya se dibuja el gráfico.</div>}
      {total && <div className="t-xs soft mb-6">Desde {fechaCorta(serieTodo[0].fecha)}: {signo(dif)} kg en {serieTodo.length} registros.</div>}

      <div className="peso-sug" style={{ borderColor: colorSug }}>
        <div className="t-sm">{sug.texto}</div>
        {ritmo.ok && <div className="t-xs soft mt-6">Ritmo: {signo(sug.kgSemana)} kg/sem ({sug.pct}% del peso por semana). Lo sano para bajar grasa: 0.2–1 %.</div>}
        {nuevas && (
          <>
            <div className="t-xs mt-6">
              Quedaría: Gym {metas[primera].gym.k.toLocaleString("es-PE")} → <b>{nuevas[primera].gym.k.toLocaleString("es-PE")}</b> kcal ·
              Descanso {metas[primera].rest.k.toLocaleString("es-PE")} → <b>{nuevas[primera].rest.k.toLocaleString("es-PE")}</b> kcal
              (carbos {nuevas[primera].gym.c - metas[primera].gym.c > 0 ? "+" : "−"}{Math.abs(nuevas[primera].gym.c - metas[primera].gym.c)} g).
            </div>
            <button className="btn-primary mt-6" onClick={() => aplicarAjustePeso(sug.deltaKcal)}>Aplicar ajuste a mis metas</button>
            <div className="t-xs soft mt-6">Se puede deshacer en Ajustes → "Restaurar valores originales".</div>
          </>
        )}
      </div>

      <div className="caps mt-10 mb-4">Últimos registros</div>
      <div className="peso-lista">
        {[...serieTodo].reverse().slice(0, 7).map((s) => (
          <div key={s.fecha} className="row-between t-sm">
            <span className="soft">{fechaCorta(s.fecha)}</span>
            <b>{kg(s.kg)} kg</b>
            <button className="btn-link" onClick={() => borrarPeso(s.fecha)} aria-label={`Borrar peso del ${fechaCorta(s.fecha)}`}>✕</button>
          </div>
        ))}
      </div>
    </section>
  );
}
