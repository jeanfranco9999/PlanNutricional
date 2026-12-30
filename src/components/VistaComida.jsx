// Pantalla de UNA comida. Flujo: 1) elegí qué comiste (opción del plan o uno de "Mis platos"),
// 2) marcá lo que comiste y ajustá cantidades, 3) agregá lo que comiste aparte,
// 4) "✓ Listo" cierra la comida y pasa a la siguiente.
import { useState } from "react";
import { V, Z, N, A, ROJO, alpha } from "../lib/theme.js";
import { sumar, faltante, macrosExcedidos, gramos } from "../lib/macros.js";
import { idComida, claveComida, nombreCorto, horaCorta, consumidoComida, filasDePlatoPropio, topAportes, opcionesDe, eleccionDe, itemsMarcados } from "../lib/comidas.js";
import { etiquetaDia } from "../lib/fechas.js";
import { useDia } from "../state/dia.jsx";
import { ListaIngr, filasConMacros } from "./ListaIngr.jsx";
import { AgregarExtra } from "./AgregarExtra.jsx";
import { GuardarCombo } from "./MisCombos.jsx";
import { EditarExtra, itemDeExtra } from "./EditarExtra.jsx";
import { CalcPollo } from "./CalcPollo.jsx";
import { ExcesoPor } from "./ui.jsx";
import { ArmarComida } from "./ArmarComida.jsx";
import { CombosHabituales } from "./CombosHabituales.jsx";

/** Nombre visible de una opción ("⭐ Mi almuerzo" se muestra como "Mi almuerzo" junto a su ⭐). */
export const nombreOpcion = (o) => (o.propio ? o.label.replace(/^⭐\s*/, "") : o.label);

export function VistaComida({ idx, ir }) {
  const dia = useDia();
  const [armar, setArmar] = useState(false);
  const comidas = dia.plan.comidas;
  const c = comidas[idx];
  if (!c) return <div className="container"><div className="empty">Esa comida no existe en este plan.</div></div>;

  const id = idComida(dia.modo, c);
  const omitidas = dia.omitidas || [];
  const omitida = omitidas.includes(id);
  const opciones = opcionesDe(c, dia.misPlatos, dia.act);
  const elegidas = eleccionDe(dia, c, id);
  const multiple = !!c.esDesayuno;
  const ops = opciones.filter((o) => elegidas.includes(o.label));
  const filas = ops.flatMap((op) => {
    const base = `${id}-${op.label}`;
    return [...filasConMacros(op.plato, base + "-plato", dia.cantidades), ...(op.batido ? filasConMacros(op.batido, base + "-batido", dia.cantidades) : [])];
  });
  // Lo que dice el plan (cantidades originales), para comparar con lo que comiste.
  const plan = sumar(ops.flatMap((o) => [...o.plato, ...(o.batido || [])]));
  const comido = consumidoComida(dia, id);
  const extras = dia.extras.filter((e) => e.key.startsWith(id + "::extra::"));
  const hecha = !!dia.hechas[id];
  const todas = filas.length > 0 && filas.every((f) => dia.checked[f.key]);
  // Lo marcado en opciones que NO estás viendo (sigue sumando: avisamos para que no se pierda).
  const ocultas = opciones.filter((o) => !elegidas.includes(o.label)).map((o) => {
    const keys = Object.keys(dia.checked).filter((k) => dia.checked[k] && k.startsWith(`${id}-${o.label}-`));
    return { o, keys, m: sumar(keys.map((k) => dia.macros[k] || {})) };
  }).filter((x) => x.keys.length);

  function elegir(label) {
    if (multiple) {
      const s = new Set(elegidas);
      if (s.has(label)) { if (s.size > 1) s.delete(label); } else s.add(label);
      dia.setEleccion(id, [...s]);
    } else dia.setEleccion(id, [label]);
  }

  function listo() {
    dia.setHecha(id, true);
    ir(idx + 1 < comidas.length ? `/comida/${idx + 1}` : "/");
  }

  return (
    <div className={`screen${omitida ? " screen-omitida" : ""}`}>
      <header className="topbar">
        <div className="container topbar-inner">
          <button className="btn-back" onClick={() => ir("/")} aria-label="Volver al resumen del día">‹ Día</button>
          <div className="steps" aria-label={`Comida ${idx + 1} de ${comidas.length}`}>
            {comidas.map((cc, i) => {
              const cid = idComida(dia.modo, cc);
              const est = dia.hechas[cid] ? "done" : (dia.omitidas || []).includes(cid) ? "skip" : i === idx ? "now" : "";
              return <button key={cid} className={"step " + est} aria-label={nombreCorto(cc)} aria-current={i === idx} onClick={() => ir(`/comida/${i}`)} />;
            })}
          </div>
          <span className="topbar-date">{etiquetaDia(dia.fechaVista, dia.hoy)}</span>
        </div>
        <Llevas items={itemsMarcados(dia, id, filas)} total={comido} />
      </header>

      <main className="container screen-body">
        <div className="meal-title">
          <div className="caps">{idx + 1} de {comidas.length} · {horaCorta(c)}</div>
          <h1 style={{ color: omitida ? "var(--fg3)" : c.color }}>{nombreCorto(c)}</h1>
          <div className="meal-title-badges">
            {hecha && !omitida && <span className="chip-estado ok">✓ Comida cerrada</span>}
            {omitida && <span className="chip-estado skip">✕ No la hice hoy</span>}
            <button
              className={`btn-omitir${omitida ? " reactivar" : ""}`}
              onClick={() => dia.toggleOmitida(id)}
              aria-pressed={omitida}
            >
              {omitida ? "↩ Reactivar" : "✕ Omitir"}
            </button>
          </div>
        </div>

        {omitida && (
          <div className="aviso mb-10">
            <span>Esta comida está marcada como no realizada. No cuenta en el total del día.</span>
          </div>
        )}


        <section className="paso">
          <h2 className="paso-titulo"><span className="paso-num">1</span> ¿Qué comiste?{multiple && <span className="soft t-xs"> · podés elegir varias</span>}</h2>
          <div className="opciones">
            {opciones.map((o) => {
              const on = elegidas.includes(o.label);
              return (
                <button key={o.label} className={"opcion" + (on ? " is-on" : "")} aria-pressed={on} onClick={() => elegir(o.label)}
                  style={on ? { borderColor: c.color, background: alpha(c.color, 0.14) } : undefined}>
                  <span className="opcion-emoji">{o.emoji}</span>
                  <span className="opcion-label">{nombreOpcion(o)}</span>
                  <span className="opcion-kcal">{gramos(sumar([...o.plato, ...(o.batido || [])]).p)}g P</span>
                </button>
              );
            })}
            <button className={"opcion" + (armar ? " is-on" : "")} aria-pressed={armar} onClick={() => setArmar(!armar)}
              style={armar ? { borderColor: c.color, background: alpha(c.color, 0.14) } : undefined}>
              <span className="opcion-emoji">🧑‍🍳</span>
              <span className="opcion-label">Con lo que tengo</span>
              <span className="opcion-kcal">armar</span>
            </button>
          </div>
          {armar && <ArmarComida key={id} c={c} id={id} meta={plan} segun={ops.map((o) => `${o.emoji} ${nombreOpcion(o)}`).join(" + ")} onListo={() => setArmar(false)} />}
          {ops.some((o) => o.propio) && (
            <div className="t-xs soft mt-6">⭐ = plato tuyo guardado. {ops.filter((o) => o.propio).map((o) => (
              <button key={o.id} className="btn-link" onClick={() => { dia.borrarPlato(claveComida(c), o.id); dia.setEleccion(id, []); }}>🗑 Borrar “{o.label.replace(/^⭐\s*/, "")}”</button>
            ))}</div>
          )}
        </section>

        <section className="paso">
          <div className="row-between">
            <h2 className="paso-titulo"><span className="paso-num">2</span> Marcá lo que comiste</h2>
            <button className="btn-chip" onClick={() => dia.setMarcas(filas.map((f) => ({ key: f.key, vals: f.m })), !todas)}>
              {todas ? "Desmarcar todo" : "✓ Comí todo"}
            </button>
          </div>
          <div className="t-xs soft mb-6">¿Comiste menos o más? Cambiá la cantidad con − / +.</div>
          {ocultas.map(({ o, keys, m }) => (
            <div key={o.label} className="aviso mb-8">
              <span>También marcaste en <b>{o.emoji} {nombreOpcion(o)}</b>: {gramos(m.p)}g P · {m.k} kcal (cuenta en el total).</span>
              <span className="row">
                <button className="btn-link" onClick={() => elegir(o.label)}>Ver</button>
                <button className="btn-link" onClick={() => dia.setMarcas(keys.map((key) => ({ key })), false)}>Quitar</button>
              </span>
            </div>
          ))}
          {ops.map((op) => {
            const base = `${id}-${op.label}`;
            return (
              <div key={op.label} className="subpanel mb-8">
                {ops.length > 1 && <div className="section-label" style={{ color: c.color }}>{op.emoji} {op.label}</div>}
                {op.batido && <div className="section-label">🍳 Plato</div>}
                <ListaIngr rows={op.plato} comidaId={base + "-plato"} />
                {op.batido && <>
                  <div className="section-label spaced" style={{ color: Z }}>🥤 Batido</div>
                  <ListaIngr rows={op.batido} comidaId={base + "-batido"} />
                </>}
                {op.nota && <div className="t-xs soft mt-6">{op.nota}</div>}
              </div>
            );
          })}
          {ops.map((op) => op.metaPollo && <CalcPollo key={op.label} metaProt={op.metaPollo} />)}
        </section>

        <section className="paso">
          <h2 className="paso-titulo"><span className="paso-num">3</span> ¿Comiste algo más?</h2>
          <CombosHabituales c={c} id={id} meta={plan} />
          <div className="caps mb-6 mt-8">Extras sueltos</div>
          <AgregarExtra comidaId={id} />
        </section>

        <GuardarCombo comidaId={id} extras={dia.extras} />
        <GuardarPlato c={c} filas={filas} extras={extras} />
      </main>

      <footer className="bottombar">
        <div className="container">
          <FaltaComida plan={plan} comido={comido} comidaId={id} />
          <div className="bottombar-inner">
            <div className="bottombar-info t-xs soft">
              Comiste <b style={{ color: V }}>{gramos(comido.p)}g P</b> · <b style={{ color: A }}>{comido.k} kcal</b>
              <span className="nowrap"> de {plan.p}g P · {plan.k} kcal del plato</span>
            </div>
            <div className="row">
              {idx > 0 && <button className="btn-sec" onClick={() => ir(`/comida/${idx - 1}`)} aria-label="Comida anterior">‹</button>}
              <button className="btn-main" onClick={listo}>
                {idx + 1 < comidas.length ? `✓ Listo · ${nombreCorto(comidas[idx + 1]).split(" ")[0]} ›` : "✓ Listo · Ver mi día"}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

/**
 * Todo lo marcado en esta comida (plan + extras) en un solo lugar. Vive dentro de la barra superior fija:
 * una línea compacta (cuántas cosas y el total) que, al tocarla, despliega la lista ENCIMA del contenido
 * (sin empujarlo), con ✕ para quitar cada una.
 */
function Llevas({ items, total }) {
  const dia = useDia();
  const [abierto, setAbierto] = useState(false);
  const [editando, setEditando] = useState(null); // clave del extra que se está editando
  if (!items.length) return null;
  const quitar = (it) => (it.extra ? dia.removeExtra(it.key) : dia.setMarcas([{ key: it.key }], false));
  return (
    <div className="llevas">
      <div className="container">
        <button className="llevas-barra" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
          <span>🍽️ Llevás <b>{items.length}</b> {items.length === 1 ? "cosa" : "cosas"}</span>
          <span className="t-xs"><b style={{ color: V }}>{gramos(total.p)}g P</b> · <b style={{ color: A }}>{total.k} kcal</b> <span aria-hidden>{abierto ? "▲" : "▼"}</span></span>
        </button>
      </div>
      {abierto && (
        <div className="llevas-panel">
          <div className="container">
            {items.map((it) => {
              const extra = it.extra ? dia.extras.find((x) => x.key === it.key) : null;
              const editable = extra ? itemDeExtra(extra) : null;
              return (
                <div key={it.key}>
                  <div className="llevas-fila">
                    <span className="llevas-mark" aria-hidden>{it.extra ? "＋" : "✓"}</span>
                    <span className="grow llevas-nombre">{it.nombre}{it.cantidad && <span className="soft"> · {it.cantidad}</span>}</span>
                    <span className="t-xs soft llevas-macros">{gramos(it.p)}g P · {it.k} kcal</span>
                    {editable && <button className="btn-x" aria-label={"Editar " + it.nombre} onClick={() => setEditando(editando === it.key ? null : it.key)}>✎</button>}
                    <button className="btn-x" aria-label={"Quitar " + it.nombre} onClick={() => quitar(it)}>✕</button>
                  </div>
                  {editable && editando === it.key && <EditarExtra extra={extra} item={editable} onCerrar={() => setEditando(null)} />}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const MACROS_FALTA = [
  { k: "p", label: "Proteína", color: V, u: "g" },
  { k: "c", label: "Carbos", color: Z, u: "g" },
  { k: "g", label: "Grasa", color: N, u: "g" },
  { k: "k", label: "Kcal", color: A, u: "" },
];

/**
 * Lo que le falta a ESTA comida para completar su plato (plan de la opción elegida − lo que
 * marcaste aquí, extras incluidos). Lo del día completo se ve en la pantalla principal.
 * Si te pasaste: "+X de más" en rojo y, debajo, qué alimentos lo causan.
 */
function FaltaComida({ plan, comido, comidaId }) {
  const dia = useDia();
  const f = faltante(plan, comido);
  const completa = comido.k > 0 && f.p <= 2 && f.k <= 25;
  const titulo = f.k < -25 ? "Te pasaste del plato" : completa ? "Plato completo ✓" : "Faltan en este plato";
  const excesos = macrosExcedidos(f).map(({ k, exceso }) => {
    const m = MACROS_FALTA.find((x) => x.k === k);
    return { k, label: m.label, color: ROJO, u: m.u, exceso, tops: topAportes(dia, [comidaId], k) };
  });
  return (
    <>
      <div className="falta-dia" aria-live="polite">
        <div className="falta-titulo">{titulo}</div>
        {MACROS_FALTA.map(({ k, label, color, u }) => {
          const deMas = f[k] < 0;
          // Pasarse de proteína no es un problema: se muestra en su color, no en rojo.
          const alerta = deMas && k !== "p";
          return (
            <div key={k} className="falta-celda">
              <b style={{ color: alerta ? ROJO : color }}>{deMas ? "+" : ""}{k === "k" ? Math.abs(f[k]).toLocaleString("es-PE") : gramos(Math.abs(f[k]))}{u}</b>
              <span>{deMas ? "de más" : label}</span>
            </div>
          );
        })}
      </div>
      <ExcesoPor items={excesos} />
    </>
  );
}

/** "⭐ Guardar como mi plato": guarda lo que marcaste (con tus cantidades) + extras como opción propia. */
function GuardarPlato({ c, filas, extras }) {
  const dia = useDia();
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [ok, setOk] = useState(null);
  const plato = filasDePlatoPropio(filas, dia, extras);
  if (!plato.length) return null;

  function guardar() {
    const label = "⭐ " + nombre.trim();
    dia.guardarPlato(claveComida(c), { id: String(Date.now()), label, emoji: "⭐", propio: true, tipo: "ok", nota: "Tu plato guardado.", plato });
    setOk(label); setAbierto(false); setNombre("");
  }

  return (
    <section className="paso guardar">
      {ok && <div className="t-sm mb-6" style={{ color: V }}>✓ Guardado. La próxima vez elegilo en “¿Qué comiste?”.</div>}
      {!abierto ? (
        <button className="btn-link" onClick={() => setAbierto(true)}>⭐ ¿Siempre comés así? Guardalo como tu plato ({plato.length} alimentos)</button>
      ) : (
        <div className="box">
          <div className="t-sm mb-6">Se guarda lo que marcaste, con tus cantidades, y lo que agregaste aparte.</div>
          <div className="row">
            <input className="text-input grow" autoFocus placeholder="Nombre (ej. Mi almuerzo de siempre)" value={nombre}
              aria-label="Nombre del plato" onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => e.key === "Enter" && nombre.trim() && guardar()} />
            <button className="btn-main" style={{ flex: "0 0 auto" }} disabled={!nombre.trim()} onClick={guardar}>Guardar</button>
          </div>
          <button className="btn-link mt-6" onClick={() => setAbierto(false)}>Cancelar</button>
        </div>
      )}
    </section>
  );
}

