// Tarjeta de una comida con pestañas de opciones (Pollo / Huevo / Atún...): se elige UNA.
import { useState } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { sumar } from "../lib/macros.js";
import { useDia } from "../state/dia.jsx";
import { TablaIngr } from "./TablaIngr.jsx";
import { BarrasComida } from "./BarrasComida.jsx";
import { AgregarExtra } from "./AgregarExtra.jsx";
import { CalcPollo } from "./CalcPollo.jsx";
import { CalcIngredientes } from "./CalcIngredientes.jsx";
import { Nota, Chips, CabeceraComida } from "./ui.jsx";

export function ComidaCard({ c }) {
  const { modo } = useDia();
  const [tab, setTab] = useState(0);
  const op = c.opciones[tab];
  const meta = sumar(op.batido ? [...op.plato, ...op.batido] : op.plato);
  const cId = `${modo}:c${c.num}-${op.label}`;

  return (
    <article className="card">
      <CabeceraComida c={c} kcal={meta.k} />
      <div className="opt-tabs" role="tablist">
        {c.opciones.map((o, i) => (
          <button
            key={o.label} role="tab" aria-selected={i === tab} onClick={() => setTab(i)}
            className="opt-tab" style={i === tab ? { borderBottomColor: c.color } : undefined}
          >
            <div className="opt-tab-emoji">{o.emoji}</div>
            <div className="opt-tab-label">{o.label}</div>
          </button>
        ))}
      </div>
      <div className="card-body">
        {op.batido ? (
          <>
            <div className="section-label" style={{ color: c.color }}>🍳 Plato principal</div>
            <TablaIngr rows={op.plato} comidaId={cId + "-plato"} />
            <div className="section-label spaced" style={{ color: Z }}>🥤 Batido acompañamiento</div>
            <TablaIngr rows={op.batido} comidaId={cId + "-batido"} />
            <div className="mt-8">
              <Chips items={[["Prot:", meta.p + "g", V], ["Carbos:", meta.c + "g", Z], ["Grasa:", meta.g + "g", N], ["Total:", meta.k + " kcal", A]]} />
            </div>
          </>
        ) : (
          <TablaIngr rows={op.plato} comidaId={cId + "-plato"} />
        )}
        <Nota texto={op.nota} tipo={op.tipo} />
        {op.metaPollo && <CalcPollo metaProt={op.metaPollo} />}
        {c.metaP && <CalcIngredientes meta={meta} />}
        <BarrasComida comidaId={cId} meta={meta} />
        <AgregarExtra comidaId={cId} />
      </div>
    </article>
  );
}
