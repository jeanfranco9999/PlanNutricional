// "Calculá tu plato con los ingredientes que tenés": arma un plato libre y lo compara con la meta.
import { useState } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { porCantidad, sumar } from "../lib/macros.js";
import { INGREDIENTES_CAT, CATEGORIAS, COMPLEMENTOS_PROT, ingredientePorLabel } from "../data/catalogo.js";
import { Desplegable, TabsCategoria, Barra, InputCantidad } from "./ui.jsx";

/** meta = macros objetivo del plato { p, c, g, k }. */
export function CalcIngredientes({ meta }) {
  return (
    <Desplegable titulo="🇵🇪 Calculá tu plato con los ingredientes que tenés" color={N}>
      <Contenido meta={meta} />
    </Desplegable>
  );
}

function cantidadDefecto(ing) {
  if (ing.porUnidad) return 1;
  const cat = CATEGORIAS.find((c) => INGREDIENTES_CAT[c.key].includes(ing));
  return cat ? cat.defecto : 100;
}

/** Macros de referencia: por unidad si se cuenta en unidades, si no por 100 g. */
function refMacros(ing) {
  if (ing.porUnidad) { const m = porCantidad(ing, 1); return `${m.p}g P · ${m.c}g C · ${m.k} kcal /und`; }
  return `${ing.p}g P · ${ing.c}g C · ${ing.k} kcal /100g`;
}

function Contenido({ meta }) {
  const [ingrs, setIngrs] = useState([]); // [{ ing, cant }]
  const [catTab, setCatTab] = useState("proteina");

  const filas = ingrs.map(({ ing, cant }) => ({ ing, cant, m: porCantidad(ing, cant) }));
  const total = sumar(filas.map((f) => f.m));
  const faltaP = Math.max(0, meta.p - total.p);
  const okP = total.p >= meta.p * 0.9;
  const tiene = (label) => ingrs.some((x) => x.ing.label === label);

  const agregar = (ing, cant) => setIngrs((prev) =>
    prev.some((x) => x.ing.label === ing.label)
      ? prev.map((x) => (x.ing.label === ing.label ? { ...x, cant: x.cant + cant } : x))
      : [...prev, { ing, cant }]);
  const addIng = (ing) => { if (!tiene(ing.label)) agregar(ing, cantidadDefecto(ing)); };
  const updateCant = (label, v) => setIngrs((prev) => prev.map((x) => (x.ing.label === label ? { ...x, cant: Math.max(0, Number(v) || 0) } : x)));
  const removeIng = (label) => setIngrs((prev) => prev.filter((x) => x.ing.label !== label));

  /** Cantidad de un complemento para cubrir la proteína que falta. */
  const cantComplemento = (ing) => (ing.porUnidad
    ? Math.max(1, Math.ceil(faltaP / porCantidad(ing, 1).p))
    : Math.ceil((faltaP / ing.p) * 100));

  return (
    <div>
      <div className="t-xs soft mb-10" style={{ lineHeight: 1.6 }}>
        Meta del plato: <span className="bold" style={{ color: V }}>{meta.p}g P</span>
        {" · "}<span className="bold" style={{ color: Z }}>{meta.c}g C</span>
        {" · "}<span className="bold" style={{ color: N }}>{meta.g}g G</span>
        {" · "}<span className="bold" style={{ color: A }}>{meta.k} kcal</span>
        {" — Marcá lo que vas a comer y ajustá la cantidad."}
      </div>

      <TabsCategoria activa={catTab} onChange={setCatTab} />

      <div className="grid-auto mb-10">
        {INGREDIENTES_CAT[catTab].map((ing) => {
          const ya = tiene(ing.label);
          return (
            <button
              key={ing.label} onClick={() => addIng(ing)} aria-pressed={ya}
              className={"tile" + (ya ? " is-on" : "")} style={ya ? { color: N, background: "rgba(224,122,80,.1)" } : undefined}
            >
              <div className="tile-title" style={ya ? { color: N } : undefined}>{ing.emoji} {ing.label}</div>
              <div className="tile-sub">{refMacros(ing)}</div>
              {ya && <div className="tile-sub" style={{ color: N }}>✓ Agregado</div>}
            </button>
          );
        })}
      </div>

      {filas.length === 0 && <div className="empty">↑ Elegí los ingredientes que tenés en el plato</div>}

      {filas.length > 0 && (
        <div className="box mb-10">
          <div className="caps mb-8">Tu plato — editá las cantidades</div>
          {filas.map(({ ing, cant, m }) => (
            <div key={ing.label} className="list-item">
              <span style={{ fontSize: 16, minWidth: 22 }}>{ing.emoji}</span>
              <div className="grow">
                <div className="t-sm" style={{ color: "#ccc", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ing.label}</div>
                <div className="t-xs" style={{ color: V }}>{m.p}g prot · {m.k} kcal</div>
              </div>
              <InputCantidad
                value={cant === 0 ? "" : cant} unidad={ing.porUnidad ? "und" : "g"} min={ing.porUnidad ? 1 : 10}
                ariaLabel={"Cantidad de " + ing.label} onChange={(v) => updateCant(ing.label, v)}
              />
              <button className="btn-x" aria-label={"Quitar " + ing.label} onClick={() => removeIng(ing.label)}>✕</button>
            </div>
          ))}
        </div>
      )}

      {filas.length > 0 && (
        <div className="summary" style={{
          background: okP ? "rgba(157,188,110,.1)" : "rgba(239,192,67,.08)",
          borderColor: okP ? "rgba(157,188,110,.3)" : "rgba(239,192,67,.3)",
        }}>
          <Comparativa total={total} meta={meta} />
          {okP ? (
            <div className="t-sm" style={{ color: V }}>✅ ¡Perfecto! Cubrís los {meta.p}g de proteína meta con lo que tenés.</div>
          ) : (
            <div>
              <div className="t-sm mb-8" style={{ color: A, lineHeight: 1.6 }}>
                ⚠️ Faltan <strong>{faltaP}g de proteína</strong> para llegar a la meta. Complementá con alguno de estos:
              </div>
              <div className="grid-auto">
                {COMPLEMENTOS_PROT.map((comp) => {
                  const ing = ingredientePorLabel(comp.ref);
                  if (!ing) return null;
                  const cant = cantComplemento(ing);
                  const ya = tiene(ing.label);
                  return (
                    <button
                      key={comp.label} onClick={() => agregar(ing, cant)}
                      className={"tile" + (ya ? " is-on" : "")} style={ya ? { color: "rgba(157,188,110,.5)", background: "rgba(157,188,110,.12)" } : undefined}
                    >
                      <div className="tile-title" style={ya ? { color: V } : undefined}>{comp.emoji} {comp.label}</div>
                      <div className="t-sm bold" style={{ color: V, marginTop: 2 }}>
                        {ing.porUnidad ? `${cant} huevo${cant > 1 ? "s" : ""} (${cant * ing.porUnidad}g)` : cant + "g"}
                      </div>
                      <div className="tile-sub">{ya ? "✓ Agregado al plato" : comp.nota}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const MACROS_FILA = [["Proteína", "p", V, "g"], ["Carbos", "c", Z, "g"], ["Grasa", "g", N, "g"], ["Calorías", "k", A, "kcal"]];

function Comparativa({ total, meta }) {
  const fila = { display: "grid", gridTemplateColumns: "1fr auto auto", gap: "4px 12px", alignItems: "center" };
  return (
    <div className="mb-10">
      <div className="mb-4" style={fila}>
        <span className="caps">Macro</span>
        <span className="caps" style={{ textAlign: "right" }}>Tu plato</span>
        <span className="caps" style={{ textAlign: "right" }}>Meta</span>
      </div>
      {MACROS_FILA.map(([label, k, color, unit]) => {
        const ok = total[k] >= meta[k] * 0.9;
        return (
          <div key={k} style={{ ...fila, padding: "5px 0", borderBottom: "1px solid var(--border2)" }}>
            <div className="row">
              <Barra pct={meta[k] > 0 ? (total[k] / meta[k]) * 100 : 100} color={color} ancho={40} />
              <span className="t-xs" style={{ color: "var(--fg3)" }}>{label}</span>
            </div>
            <span className="t-sm bold" style={{ color: ok ? color : A, textAlign: "right" }}>{total[k]}{unit}</span>
            <span className="t-xs muted" style={{ textAlign: "right" }}>{meta[k]}{unit}</span>
          </div>
        );
      })}
    </div>
  );
}
