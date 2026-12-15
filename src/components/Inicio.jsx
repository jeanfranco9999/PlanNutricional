// Pantalla principal de un día: navegación entre días, cuánto falta, tipo de día,
// la lista de comidas (cada una abre su propia pantalla) y, plegado, "¿qué como?".
import { V, Z, N, A, ROJO, LILA } from "../lib/theme.js";
import { etiquetaDia, fechaCorta, sumarDias } from "../lib/fechas.js";
import { idComida, nombreCorto, horaCorta, consumidoComida, estadoComida, siguientePendiente, topAportes, topComidas, opcionesDe, eleccionDe } from "../lib/comidas.js";
import { PLANES } from "../data/planes.js";
import { useDia } from "../state/dia.jsx";
import { Barra, Segmentado, Desplegable, ExcesoPor } from "./ui.jsx";
import { faltante, macrosExcedidos, gramos } from "../lib/macros.js";
import { SugerenciasFalta } from "./Sugerencias.jsx";
import { CombosDia } from "./Combos.jsx";
import { QueComerHoy } from "./QueComerHoy.jsx";
import { nombreOpcion } from "./VistaComida.jsx";
import { PesoRapido } from "./Peso.jsx";

const MACROS = [
  { k: "p", label: "Proteína", color: V, u: "g" },
  { k: "c", label: "Carbos", color: Z, u: "g" },
  { k: "g", label: "Grasa", color: N, u: "g" },
  { k: "k", label: "Kcal", color: A, u: "" },
];

export function Inicio({ ir }) {
  const dia = useDia();
  const comidas = dia.plan.comidas;
  // La próxima es la primera sin cerrar y no omitida
  const omitidas = dia.omitidas || [];
  const proximaIdx = siguientePendiente(comidas, dia, dia.modo, dia.esHoy ? dia.actualIdx : 0);
  // Si la siguiente pendiente está omitida, buscamos la próxima que no lo esté
  const proxima = (() => {
    for (let i = proximaIdx ?? 0; i < comidas.length; i++) {
      const cid = idComida(dia.modo, comidas[i]);
      if (!dia.hechas?.[cid] && !omitidas.includes(cid)) return i;
    }
    return null;
  })();

  return (
    <div className="screen">
      <header className="topbar">
        <div className="container topbar-inner">
          <span className="brand">🥗 Plan Nutricional</span>
          <div className="row" style={{ gap: 4 }}>
            <button className="btn-icon" onClick={() => ir("/progreso")} aria-label="Progreso e historial">📈</button>
            <button className="btn-icon" onClick={() => ir("/ajustes")} aria-label="Ajustes">⚙️</button>
          </div>
        </div>
      </header>

      <main className="container screen-body">
        <NavDia />
        <PesoRapido />
        {dia.soloResumen ? <SoloResumen /> : (
          <>
            <ResumenDia />
            <ConfigDia />

            {proxima !== null ? (
              <button className="btn-cta" onClick={() => ir(`/comida/${proxima}`)}>
                <span>
                  <span className="caps" style={{ color: "inherit", opacity: 0.8 }}>{dia.esHoy ? "Siguiente" : "Te falta registrar"}</span>
                  <b>{nombreCorto(comidas[proxima])}</b>
                </span>
                <span aria-hidden>›</span>
              </button>
            ) : (
              <div className="cta-done">✅ Registraste todas las comidas {dia.esHoy ? "de hoy" : "de este día"}</div>
            )}

            <section className="mt-10">
              <h2 className="caps mb-6">Comidas</h2>
              <div className="meal-list">
                {comidas.map((c, i) => <FilaComida key={c.num} c={c} i={i} ir={ir} />)}
              </div>
            </section>

            <QueComerHoy ir={ir} />
            <QueComer />
          </>
        )}
      </main>
    </div>
  );
}

function NavDia() {
  const { fechaVista, hoy, esHoy, setFechaVista } = useDia();
  return (
    <div className="daynav">
      <button className="btn-icon" aria-label="Día anterior" onClick={() => setFechaVista(sumarDias(fechaVista, -1))}>‹</button>
      <div className="daynav-label">
        <b>{etiquetaDia(fechaVista, hoy)}</b>
        <span className="t-xs soft">{esHoy ? fechaCorta(fechaVista) : <button className="btn-link" onClick={() => setFechaVista(hoy)}>Volver a hoy</button>}</span>
      </div>
      <button className="btn-icon" aria-label="Día siguiente" disabled={esHoy} onClick={() => setFechaVista(sumarDias(fechaVista, 1))}>›</button>
    </div>
  );
}

function ResumenDia() {
  const dia = useDia();
  const { consumed, meta, esHoy, hechas, plan, modo } = dia;
  const idsActivos = plan.comidas.map((c) => idComida(modo, c)).filter((id) => !(dia.omitidas || []).includes(id));
  const excesos = macrosExcedidos(faltante(meta, consumed)).map(({ k, exceso }) => {
    const m = MACROS.find((x) => x.k === k);
    const comidaTop = topComidas(dia, plan.comidas, modo, k, 1)[0];
    return { k, label: m.label, color: ROJO, u: m.u, exceso, tops: topAportes(dia, idsActivos, k),
      extra: comidaTop ? `más en ${comidaTop.nombre} (${comidaTop.val}${m.u})` : null };
  });
  const todasCerradas = plan.comidas.every((c) => hechas[idComida(modo, c)]);
  const dif = consumed.k - meta.k;
  return (
    <section className="panel resumen">
      <div className="resumen-hero">
        <div>
          <div className="caps">Proteína {consumed.p >= meta.p ? "✓" : "que falta"}</div>
          <div className="resumen-num" style={{ color: V }}>{Math.max(0, Math.round(meta.p - consumed.p))}<small>g</small></div>
        </div>
        <div>
          <div className="caps">{dif > 0 ? "Kcal de más" : "Kcal que faltan"}</div>
          <div className="resumen-num" style={{ color: dif > 0 ? ROJO : A }}>{(dif > 0 ? "+" : "") + Math.abs(dif).toLocaleString("es-PE")}</div>
        </div>
      </div>
      <div className="grid-4 mt-8">
        {MACROS.map(({ k, label, color, u }) => {
          const val = consumed[k], max = meta[k], over = val > max * 1.05;
          return (
            <div key={k}>
              <Barra grande pct={max > 0 ? (val / max) * 100 : 0} color={over ? ROJO : color} />
              <div className="t-xs mt-6"><b style={{ color: over ? ROJO : color }}>{k === "k" ? val.toLocaleString("es-PE") : gramos(val)}{u}</b><span className="soft"> / {max.toLocaleString("es-PE")}{u}</span></div>
              <div className="caps">{label}</div>
            </div>
          );
        })}
      </div>
      <ExcesoPor items={excesos} />
      {(todasCerradas || !esHoy) && consumed.k > 0 && (
        <div className="t-xs mt-8" style={{ color: dif > 50 ? ROJO : V }}>
          {dif > 50 ? `⚠️ Te pasaste ${dif} kcal` : dif < -50 ? `Cerraste con ${-dif} kcal debajo de la meta` : "✅ Calorías en meta"}
        </div>
      )}
    </section>
  );
}

function ConfigDia() {
  const { modo, setModo, act, setAct } = useDia();
  return (
    <div className="config-dia">
      <Segmentado ariaLabel="Horario del día" valor={modo} onChange={setModo}
        opciones={Object.values(PLANES).map((p) => ({ key: p.id, label: `${p.emoji} ${p.nombre}`, color: p.color }))} />
      <Segmentado ariaLabel="Actividad del día" valor={act} onChange={setAct}
        opciones={[{ key: "gym", label: "🏋️ Gym", color: Z }, { key: "rest", label: "🛌 Descanso", color: LILA }]} />
      {act === "rest" && (
        <div className="hint-descanso">
          🛌 Día de descanso: las comidas ya vienen con <b>la mitad</b> de arroz, camote, pan y avena, y sin plátano
          en el batido (≈ −400 kcal). La proteína, igual. Lo que ya marcaste no cambia.
        </div>
      )}
    </div>
  );
}

function FilaComida({ c, i, ir }) {
  const dia = useDia();
  const id = idComida(dia.modo, c);
  const omitida = (dia.omitidas || []).includes(id);
  const est = estadoComida(dia, id);
  const comido = consumidoComida(dia, id);
  const ahora = dia.esHoy && i === dia.actualIdx && est !== "hecha" && est !== "saltada" && !omitida;
  const elegidas = eleccionDe(dia, c, id);
  const opciones = opcionesDe(c, dia.misPlatos, dia.act).filter((o) => elegidas.includes(o.label));
  const icono = omitida ? "✕" : { hecha: "✓", saltada: "–", "en-curso": "…", pendiente: String(i + 1) }[est];
  return (
    <button
      className={`meal-row est-${est}${ahora ? " is-now" : ""}${omitida ? " est-omitida" : ""}`}
      onClick={() => ir(`/comida/${i}`)}
    >
      <span
        className="meal-dot"
        style={omitida
          ? { borderColor: "var(--fg3)", color: "var(--fg3)" }
          : est === "hecha"
          ? { background: c.color, borderColor: c.color }
          : { borderColor: c.color, color: c.color }}
      >{icono}</span>
      <span className="grow">
        <span className="meal-row-top">
          <span className="meal-row-name" style={omitida ? { textDecoration: "line-through", color: "var(--fg3)" } : undefined}>
            {nombreCorto(c)}
          </span>
          {ahora && <span className="badge-now" style={{ color: c.color }}>● Ahora</span>}
          {omitida && <span className="badge-skip">No la hice</span>}
        </span>
        <span className="meal-row-sub">
          {omitida
            ? "Omitida · no cuenta en el total"
            : horaCorta(c) + " · " + (est === "pendiente"
              ? `Plan: ${opciones.map((o) => o.emoji).join("")} ${opciones.map(nombreOpcion).join(" + ")}`
              : est === "saltada" ? "No registraste nada"
              : "")}
          {!omitida && est !== "pendiente" && est !== "saltada" &&
            <><b style={{ color: V }}>{gramos(comido.p)}g P</b> · {comido.k} kcal{est === "en-curso" ? " · sin cerrar" : ""}</>}
        </span>
      </span>
      <span className="meal-row-chev" aria-hidden>›</span>
    </button>
  );
}

function QueComer() {
  const { consumed, meta } = useDia();
  const falta = faltante(meta, consumed);
  if (consumed.k === 0 || (falta.p <= 5 && falta.c <= 10 && falta.g <= 8)) return null;
  return (
    <section className="mt-10">
      <Desplegable titulo={`💡 ¿Qué como para completar el día? · faltan ${Math.max(0, Math.round(falta.p))}g P`} color={V}>
        <CombosDia falta={{ p: Math.max(0, falta.p), c: Math.max(0, falta.c), g: Math.max(0, falta.g), k: Math.max(0, falta.k) }} />
        <div className="caps mt-10 mb-6">O un solo alimento</div>
        <SugerenciasFalta falta={falta} />
      </Desplegable>
    </section>
  );
}

function SoloResumen() {
  const { resumenVista: h } = useDia();
  return (
    <section className="panel">
      <div className="t-sm mb-8">De este día solo quedó guardado el total (se registró antes de esta versión).</div>
      <div className="grid-4">
        {MACROS.map(({ k, label, color, u }) => (
          <div key={k}>
            <Barra grande pct={h.meta[k] > 0 ? (h.consumido[k] / h.meta[k]) * 100 : 0} color={color} />
            <div className="t-xs mt-6"><b style={{ color }}>{k === "k" ? h.consumido[k] : gramos(h.consumido[k])}{u}</b><span className="soft"> / {h.meta[k]}{u}</span></div>
            <div className="caps">{label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
