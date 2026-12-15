// "¿Qué como hoy?": para cada comida pendiente, la opción que mejor encaja con lo que te queda del
// día (gym o descanso) y con lo que sueles elegir. Tocá una para elegirla y abrir esa comida.
import { useMemo } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { useDia } from "../state/dia.jsx";
import { PLANES } from "../data/planes.js";
import { historialDeUso, recomendarDia, recomendarBebidas } from "../lib/recomendar.js";
import { BEBIDAS } from "../data/catalogo.js";
import { claveBebida, textoReceta } from "../lib/bebidas.js";
import { Desplegable } from "./ui.jsx";
import { ComboCard, usePreferidos } from "./Combos.jsx";
import { armarCombos, extrasDeCombo, poolDeCombos } from "../lib/combo.js";
import { INGREDIENTES_CAT, CATALOGO_BASE } from "../data/catalogo.js";

const POOL = poolDeCombos({ plan: INGREDIENTES_CAT, base: CATALOGO_BASE });

const Macros = ({ m }) => (
  <span className="rec-macros">
    <b style={{ color: V }}>{m.p}g P</b> · <span style={{ color: Z }}>{m.c}g C</span> · <span style={{ color: N }}>{m.g}g G</span> · <span style={{ color: A }}>{m.k} kcal</span>
  </span>
);

export function QueComerHoy({ ir }) {
  const dia = useDia();
  const preferidos = usePreferidos();
  const recs = useMemo(() => {
    const uso = historialDeUso(dia.dias, PLANES);
    return recomendarDia({ comidas: dia.plan.comidas, modo: dia.modo, dia, meta: dia.meta, consumed: dia.consumed, uso });
  }, [dia]);
  // Para cada comida: lo que falta para su objetivo después de la mejor opción → combo de ajuste.
  const combos = useMemo(() => Object.fromEntries(recs.map((r) => {
    const m = r.opciones[0]?.macros;
    if (!m) return [r.id, null];
    const resto = Object.fromEntries(["p", "c", "g", "k"].map((k) => [k, Math.max(0, r.objetivo[k] - m[k])]));
    return [r.id, armarCombos(resto, { pool: POOL, preferidos, n: 1 })[0] || null];
  })), [recs, preferidos]);
  if (!dia.esHoy || !recs.length) return null;

  const ahora = recs.find((r) => r.i === dia.actualIdx) || recs[0];
  const top = ahora.opciones[0];
  const conHistorial = recs.some((r) => r.opciones.some((o) => o.total >= 3));

  const restante = { p: Math.max(0, dia.meta.p - dia.consumed.p), k: Math.max(0, dia.meta.k - dia.consumed.k) };
  const bebidas = recomendarBebidas(BEBIDAS, restante);
  /** Suma un vaso de la bebida a la comida de ahora (queda en "Lo que llevás"). */
  function tomar(b) {
    dia.addExtra(claveBebida(dia.extras, ahora.id, b.label), `${b.label} (${textoReceta(b.b, {}, false)})`, b.macros);
  }

  /** Elige la mejor opción y suma el combo de ajuste a esa comida. */
  function usarConCombo(r, combo) {
    dia.setEleccion(r.id, [r.opciones[0].label]);
    extrasDeCombo(combo, r.id).forEach((e) => dia.addExtra(e.key, e.nombre, e.vals));
    ir(`/comida/${r.i}`);
  }

  function usar(r, label) {
    dia.setEleccion(r.id, [label]);
    ir(`/comida/${r.i}`);
  }

  return (
    <section className="mt-10">
      <Desplegable titulo={`💡 Qué comer hoy · ${ahora.nombre}: ${top.emoji} ${top.label}`} color={V}>
        <div className="t-xs muted mb-8">
          {dia.act === "rest" ? "🛌 Día de descanso" : "🏋️ Día de gym"} · lo que te queda: {Math.round(Math.max(0, dia.meta.p - dia.consumed.p))}g P · {Math.max(0, Math.round(dia.meta.k - dia.consumed.k))} kcal.
          {conHistorial ? " Ordenado por lo que te encaja y lo que sueles comer." : " Todavía hay poco historial: por ahora sale solo por lo que te encaja."}
        </div>
        <div className="stack">
          {recs.map((r) => (
            <div key={r.id} className="rec-comida">
              <div className="rec-head">
                <b>{r.nombre}</b>
                <span className="t-xs muted"> · {r.hora} · te toca ~{r.objetivo.p}g P · {r.objetivo.k} kcal</span>
              </div>
              {r.opciones.map((o, n) => (
                <button key={o.label} className={"rec-op" + (n === 0 ? " is-top" : "")} onClick={() => usar(r, o.label)}>
                  <span className="rec-emoji">{o.emoji}</span>
                  <span className="grow">
                    <span className="rec-nombre">{o.label}{n === 0 && <span className="rec-tag"> · mejor opción</span>}</span>
                    <Macros m={o.macros} />
                    {o.solesElegirla && <span className="t-xs muted"> Sueles elegirla ({o.veces} de {o.total} veces)</span>}
                  </span>
                  <span aria-hidden>›</span>
                </button>
              ))}
              {combos[r.id] && (
                <ComboCard combo={combos[r.id]} titulo={`🎯 Combo para ajustar tu ${r.nombre} si elegís «${r.opciones[0].label}»`}
                  textoBoton="＋ Elegir y agregar el combo" onAgregar={() => usarConCombo(r, combos[r.id])} />
              )}
              {r.extras.length > 0 && (
                <div className="t-xs muted rec-extras">
                  Sueles sumar: {r.extras.map((e) => `${e.nombre} (${e.veces}×)`).join(" · ")}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="rec-comida mt-8">
          <div className="rec-head"><b>🥤 Para tomar</b><span className="t-xs muted"> · sin jugo · por vaso de 250 ml</span></div>
          {bebidas.map((b) => (
            <div key={b.label} className="rec-op">
              <span className="rec-emoji">{b.emoji}</span>
              <span className="grow">
                <span className="rec-nombre">{b.label}{b.favorita && <span className="rec-tag"> · ⭐ tu favorita</span>}</span>
                <Macros m={b.macros} />
                {b.receta && <span className="t-xs soft rec-receta">🧾 {b.receta}</span>}
              </span>
              <button className="btn-add producto-btn" onClick={() => tomar(b)} aria-label={`Sumar ${b.label} a ${ahora.nombre}`}>＋</button>
            </div>
          ))}
          <div className="t-xs muted rec-extras">＋ lo suma a {ahora.nombre}. En “Agregá algo más → 🥤 Bebida” cambiás la cantidad de cada ingrediente.</div>
        </div>
      </Desplegable>
    </section>
  );
}
