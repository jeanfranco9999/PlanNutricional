// 🧑‍🍳 Armar con lo que tengo: elegís la proteína y cuánto vas a comer; con lo que tenés en casa
// ("🏠 Lo que tengo", localStorage `plannut_despensa`) arma combos que completan los macros de ESTA comida.
// La lógica vive en lib/armar.js. "Agregar" suma la proteína y el combo como extras de la comida.
import { useMemo, useState } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { INGREDIENTES_CAT, CATALOGO_BASE } from "../data/catalogo.js";
import { construirDiccionario, nombreExtra, normalizar } from "../lib/texto.js";
import { extrasDeCombo } from "../lib/combo.js";
import { metaDeComida, esProteina, armarComida, cantidadInicial, cantidadParaProteina, agregarADespensa, quitarDeDespensa, DESPENSA_SUGERIDA, buscarRef } from "../lib/armar.js";
import { lsGet, lsSet } from "../lib/storage.js";
import { motivoDe } from "../lib/combinar.js";
import { consumidoComida, nombreDeClave } from "../lib/comidas.js";
import { perteneceA } from "../lib/macros.js";
import { useDia } from "../state/dia.jsx";
import { Stepper } from "./ui.jsx";
import { ComboCard, usePreferidos } from "./Combos.jsx";

const LS_DESPENSA = "plannut_despensa";
const Macros = ({ m }) => (
  <span className="t-xs">
    <b style={{ color: V }}>{Math.round(m.p)}g P</b> · <span style={{ color: Z }}>{Math.round(m.c)}g C</span> · <span style={{ color: N }}>{Math.round(m.g)}g G</span> · <span style={{ color: A }}>{Math.round(m.k)} kcal</span>
  </span>
);

/** Buscador simple sobre el diccionario. */
function Buscar({ dic, placeholder, filtro = () => true, onElegir, excluir = [] }) {
  const [q, setQ] = useState("");
  const n = normalizar(q).trim();
  const res = n.length < 2 ? [] : dic.filter((r) => filtro(r) && !excluir.includes(r.nombre) &&
    [r.nombre, ...(r.alias || [])].some((x) => normalizar(x).includes(n))).slice(0, 8);
  return (
    <div>
      <input className="text-input mb-6" placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} />
      {res.length > 0 && (
        <div className="chips mb-6">
          {res.map((r) => (
            <button key={r.nombre} className="combo-chip" onClick={() => { onElegir(r); setQ(""); }}>{r.emoji || "＋"} {r.nombre}</button>
          ))}
        </div>
      )}
      {n.length >= 2 && !res.length && <div className="t-xs muted mb-6">No lo encuentro. Si es un producto tuyo, guardalo antes en «¿Comiste algo más?» → ➕ Nuevo producto.</div>}
    </div>
  );
}

/** Lista "🏠 Lo que tengo" (despensa), editable. */
function Despensa({ despensa, setDespensa, dic }) {
  const [abierta, setAbierta] = useState(!despensa.length);
  const poner = (lista) => { lsSet(LS_DESPENSA, lista); setDespensa(lista); };
  return (
    <div className="subpanel mt-8">
      <button className="row-between w-100" onClick={() => setAbierta(!abierta)} aria-expanded={abierta}>
        <span className="section-label">🏠 Lo que tengo ({despensa.length})</span>
        <span className="t-xs soft">{abierta ? "▲ Cerrar" : "✎ Editar"}</span>
      </button>
      {!abierta && <div className="t-xs soft">{despensa.join(" · ") || "Todavía no marcaste nada."}</div>}
      {abierta && <>
        <div className="t-xs soft mb-6">Lo que tenés en casa. Con esto se arman las comidas; quitá lo que se te acabe.</div>
        {despensa.length > 0 && (
          <div className="chips mb-8">
            {despensa.map((n) => (
              <button key={n} className="combo-chip" onClick={() => poner(quitarDeDespensa(despensa, n))} aria-label={`Quitar ${n}`}>{n} ✕</button>
            ))}
          </div>
        )}
        {despensa.some(motivoDe) && (
          <div className="t-xs soft mb-8">🔗 Nunca te lo propongo solo: {[...new Set(despensa.map(motivoDe).filter(Boolean))].join("; ")}.</div>
        )}
        <Buscar dic={dic} placeholder="Agregar… (ej. fideos, papa, huevo)" excluir={despensa} onElegir={(r) => poner(agregarADespensa(despensa, r.nombre))} />
        {DESPENSA_SUGERIDA.some((n) => !despensa.includes(n)) && <>
          <div className="t-xs soft mb-6">Toque rápido:</div>
          <div className="chips">
            {DESPENSA_SUGERIDA.filter((n) => !despensa.includes(n) && buscarRef(dic, n)).map((n) => (
              <button key={n} className="combo-chip" onClick={() => poner(agregarADespensa(despensa, n))}>＋ {n}</button>
            ))}
          </div>
        </>}
      </>}
    </div>
  );
}

export function ArmarComida({ c, id, meta: metaPlato, segun, onListo }) {
  const dia = useDia();
  const preferidos = usePreferidos();
  const [despensa, setDespensa] = useState(() => lsGet(LS_DESPENSA, []));
  const dic = useMemo(() => construirDiccionario({ plan: INGREDIENTES_CAT, base: CATALOGO_BASE, custom: lsGet("plannut_ingredientes_custom", []) }), []);
  const [prot, setProt] = useState(null); // { ref, unidad, cant }
  // Misma meta que la barra "Faltan en este plato": el plan de la opción elegida (si no hay, la de la comida).
  const meta = useMemo(() => (metaPlato && metaPlato.k > 0 ? metaPlato : metaDeComida(c, dia.act)),
    [metaPlato?.p, metaPlato?.c, metaPlato?.g, metaPlato?.k, c, dia.act]);

  const proteinasRapidas = useMemo(() => {
    const nombres = [...despensa, ...INGREDIENTES_CAT.proteina.map((i) => i.label)];
    const vistos = new Set();
    return nombres.map((n) => buscarRef(dic, n)).filter((r) => r && esProteina(r) && !vistos.has(r.nombre) && vistos.add(r.nombre));
  }, [despensa, dic]);

  const ya = consumidoComida(dia, id);
  const yaNombres = Object.keys(dia.checked || {}).filter((k) => dia.checked[k] && perteneceA(k, id)).map(nombreDeClave);
  const res = useMemo(() => armarComida({ proteina: prot && prot.cant > 0 ? prot : null, meta, ya, yaNombres, despensa, dic, preferidos }),
    [prot, meta, ya.p, ya.c, ya.g, ya.k, yaNombres.join("|"), despensa, dic, preferidos]);
  const paraLlegar = prot ? cantidadParaProteina(prot.ref, meta.p - ya.p) : null;

  function elegirProteina(ref) {
    const ya = buscarRef(dic, ref.nombre);
    setProt({ ref: ya || ref, ...cantidadInicial(ya || ref) });
  }

  function agregar(combo) {
    const p = res.proteina;
    if (p) dia.addExtra(`${id}::extra::${p.ref.nombre}`, nombreExtra(p), p.vals);
    if (combo) extrasDeCombo(combo, id).forEach((e) => dia.addExtra(e.key, e.nombre, e.vals));
    setProt(null);
    onListo?.();
  }

  return (
    <div className="panel mt-8">
      <div className="section-label">🧑‍🍳 Armar con lo que tengo</div>
      <div className="t-xs soft mb-6">Meta de esta comida{segun ? ` (plato ${segun})` : ""}: <Macros m={meta} /></div>
      {ya.k > 0 && <div className="t-xs soft mb-8">Ya llevás en esta comida: <Macros m={ya} /> (se descuenta)</div>}

      <div className="t-xs mb-6 mt-8"><b>1. ¿Querés una proteína en especial?</b> <span className="soft">(opcional)</span></div>
      <div className="chips mb-6">
        {proteinasRapidas.map((r) => {
          const on = prot?.ref.nombre === r.nombre;
          return (
            <button key={r.nombre} className="combo-chip" aria-pressed={on}
              style={on ? { background: "rgba(157,188,110,.25)", color: "var(--fg)" } : undefined}
              onClick={() => (on ? setProt(null) : elegirProteina(r))}>{r.emoji || "🥩"} {r.nombre}{on ? " ✕" : ""}</button>
          );
        })}
        {prot && !proteinasRapidas.some((r) => r.nombre === prot.ref.nombre) && (
          <button className="combo-chip" aria-pressed style={{ background: "rgba(157,188,110,.25)", color: "var(--fg)" }} onClick={() => setProt(null)}>🥩 {prot.ref.nombre} ✕</button>
        )}
      </div>
      <Buscar dic={dic} placeholder="¿Otra? (ej. carne molida, pavo, tofu)" filtro={esProteina} onElegir={elegirProteina} />

      {prot && <>
        <div className="t-xs mb-6 mt-8"><b>¿Cuánto vas a comer de {prot.ref.nombre.toLowerCase()}?</b></div>
        <div className="row-between mb-6">
          <Stepper value={String(prot.cant)} unidad={prot.unidad} ariaLabel={prot.ref.nombre}
            onChange={(v) => setProt({ ...prot, cant: Number(v) || 0 })} />
          {res.proteina && <Macros m={res.proteina.vals} />}
        </div>
        {paraLlegar && res.falta.p > 3 && (
          <div className="t-xs soft mb-6">Para cubrir la proteína que falta solo con esto: {paraLlegar.cant} {paraLlegar.unidad}.{" "}
            <button className="btn-link" onClick={() => setProt({ ...prot, ...paraLlegar })}>Usar {paraLlegar.cant} {paraLlegar.unidad}</button>
          </div>
        )}
      </>}

      <div className="t-xs mb-6 mt-8"><b>2. Esto podés comer con lo que tenés</b> — falta: <Macros m={{ p: Math.max(0, res.falta.p), c: Math.max(0, res.falta.c), g: Math.max(0, res.falta.g), k: Math.max(0, res.falta.k) }} /></div>
      {!despensa.length && <div className="aviso mb-8"><span>Marcá abajo, en 🏠 Lo que tengo, qué hay en tu casa y te digo cuánto comer de cada cosa.</span></div>}
      {despensa.length > 0 && !res.combos.length && (
        <div className="t-xs soft mb-8">{res.falta.p < 3 && res.falta.c < 8 && res.falta.g < 3 ? "✓ Con esto ya cubrís la comida." : "Con lo que tenés no encuentro cómo completarla. Agregá algo más a 🏠 Lo que tengo."}</div>
      )}
      <div className="stack">
        {res.combos.map((cb, n) => {
          const p = res.proteina;
          const combo = p ? { ...cb, items: [{ ...p, texto: `${p.cant} ${p.unidad}` }, ...cb.items], total: sumarTot(cb.total, p.vals) } : cb;
          return <ComboCard key={n} combo={combo} titulo={n === 0 ? "La que mejor cierra" : undefined} textoBoton="＋ Comí esto" onAgregar={() => agregar(cb)} />;
        })}
      </div>
      {res.proteina && res.combos.length === 0 && <button className="btn-add mt-6" onClick={() => agregar(null)}>＋ Agregar solo {prot.ref.nombre.toLowerCase()}</button>}
      {res.combos.length > 0 && <div className="t-xs muted mt-6">Se suma a «Lo que llevás» de esta comida. Después podés cambiar cantidades con ✎.</div>}

      <Despensa despensa={despensa} setDespensa={setDespensa} dic={dic} />
    </div>
  );
}

const sumarTot = (a, b) => ({ p: Math.round((a.p + b.p) * 10) / 10, c: Math.round((a.c + b.c) * 10) / 10, g: Math.round((a.g + b.g) * 10) / 10, k: Math.round(a.k + b.k) });
