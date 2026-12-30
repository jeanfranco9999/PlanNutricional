// 🍽️ Paso 1 de cada comida: menús LISTOS con tus alimentos y cantidades exactas que cierran los macros de esa comida
// (plato + jugo, o todo el plato con agua). "Comí esto" lo registra de una vez. Lógica en lib/menus.js, datos en data/menus.js.
import { useMemo, useState } from "react";
import { menusDeComida } from "../lib/menus.js";
import { useDia } from "../state/dia.jsx";

export function Menus({ c, id, color, plan }) {
  const dia = useDia();
  const [todos, setTodos] = useState(false);
  // Misma meta que la barra de abajo ("Faltan en este plato"): el plato del plan que tenés elegido. Así los números coinciden.
  const meta = useMemo(() => (plan && plan.p > 0 ? { p: Math.round(plan.p), c: Math.round(plan.c), g: Math.round(plan.g), k: Math.round(plan.k) } : null), [plan?.p, plan?.c, plan?.g, plan?.k]);
  const { menus } = useMemo(() => menusDeComida(c, dia.act, { n: 6, meta }), [c, dia.act, meta]);
  const m0 = meta || menusDeComida(c, dia.act, { n: 1 }).meta;
  if (!menus.length) return null;
  const visibles = todos ? menus : menus.slice(0, 3);

  const comi = (m) => m.items.forEach((x) => dia.addExtra(`${id}::extra::${x.nombre}`, x.extra, x.vals));

  return (
    <div className="menus mb-8">
      <div className="section-label">🍽️ Qué podés comer · elegí uno</div>
      <div className="t-xs soft mb-6">Tu plato de abajo pide {m0.p}g P · {m0.c}g C · {m0.g}g G · {m0.k} kcal. Todos cierran eso.</div>
      {visibles.map((m) => {
        const plato = m.items.filter((x) => x.grupo === "plato"), jugo = m.items.filter((x) => x.grupo === "jugo");
        return (
          <div key={m.id} className="menu" style={{ borderColor: color }}>
            <div className="menu-titulo"><span className="menu-emojis">{m.emojis}</span> {m.titulo}{m.llena && <span className="menu-llena">🫃 Llena</span>}</div>
            <ul className="menu-lista">
              {plato.map((x) => <li key={x.clave}>{x.emoji} {x.texto}</li>)}
            </ul>
            {jugo.length > 0 && (
              <>
                <div className="menu-sub">🥤 Jugo · licuá todo junto con hielo{jugo.some((x) => x.clave === "avena") ? " (la avena va CRUDA, se licúa sin cocinar)" : ""}</div>
                <ul className="menu-lista">{jugo.map((x) => <li key={x.clave}>{x.emoji} {x.texto}</li>)}</ul>
              </>
            )}
            {m.bebida && <div className="menu-sub">{m.bebida}</div>}
            <div className="menu-macros">{m.total.p}g P · {m.total.c}g C · {m.total.g}g G · {m.total.k} kcal</div>
            <button className="btn-primario menu-btn" onClick={() => comi(m)} style={{ background: color }}>✓ Comí esto</button>
          </div>
        );
      })}
      {menus.length > 3 && <button className="btn-link" onClick={() => setTodos(!todos)}>{todos ? "Ver menos" : "Ver más opciones"}</button>}
    </div>
  );
}
