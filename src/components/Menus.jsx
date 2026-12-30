// 🍽️ Paso 1 de cada comida: menús LISTOS con tus alimentos y cantidades exactas que cierran los macros de esa comida
// (plato + jugo, o todo el plato con agua). "Comí esto" lo registra de una vez. Lógica en lib/menus.js, datos en data/menus.js.
import { useMemo, useState } from "react";
import { menusDeComida } from "../lib/menus.js";
import { useDia } from "../state/dia.jsx";

export function Menus({ c, id, color }) {
  const dia = useDia();
  const [todos, setTodos] = useState(false);
  const { meta, menus } = useMemo(() => menusDeComida(c, dia.act, { n: 5 }), [c, dia.act]);
  if (!menus.length) return null;
  const visibles = todos ? menus : menus.slice(0, 3);

  const comi = (m) => m.items.forEach((x) => dia.addExtra(`${id}::extra::${x.nombre}`, x.extra, x.vals));

  return (
    <div className="menus mb-8">
      <div className="section-label">🍽️ Qué podés comer · elegí uno</div>
      <div className="t-xs soft mb-6">Esta comida pide ~{meta.p}g P · {meta.c}g C · {meta.g}g G · {meta.k} kcal. Todos cierran eso.</div>
      {visibles.map((m) => {
        const plato = m.items.filter((x) => x.grupo === "plato"), jugo = m.items.filter((x) => x.grupo === "jugo");
        return (
          <div key={m.id} className="menu" style={{ borderColor: color }}>
            <div className="menu-titulo"><span className="menu-emojis">{m.emojis}</span> {m.titulo}</div>
            <ul className="menu-lista">
              {plato.map((x) => <li key={x.clave}>{x.emoji} {x.texto}</li>)}
            </ul>
            {jugo.length > 0 && (
              <>
                <div className="menu-sub">🥤 Jugo · licuá con agua y hielo</div>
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
