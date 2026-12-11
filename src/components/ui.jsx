// Piezas visuales reutilizables. Si un patrón se repite en 2+ componentes, va aquí.
import { useState } from "react";
import { V, A, alpha } from "../lib/theme.js";
import { CATEGORIAS } from "../data/catalogo.js";

/** Bloque plegable. `color` null → estilo neutro gris. El contenido se monta solo al abrir. */
export function Desplegable({ titulo, color, children, inicial = false }) {
  const [abierto, setAbierto] = useState(inicial);
  return (
    <div className="collapsible" style={color ? { borderColor: alpha(color, 0.3) } : undefined}>
      <button
        className="collapsible-head"
        aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}
        style={color ? { background: alpha(color, 0.08), color } : undefined}
      >
        <span>{titulo}</span>
        <span aria-hidden>{abierto ? "▲" : "▼"}</span>
      </button>
      {abierto && <div className="collapsible-body">{children}</div>}
    </div>
  );
}

/** Nota informativa con borde lateral. tipo: "ok" (verde) | "warn" (amarillo). */
export function Nota({ texto, tipo }) {
  const c = tipo === "ok" ? V : A;
  return <div className="nota" style={{ borderColor: c, background: alpha(c, 0.07) }}>{texto}</div>;
}

/** Fila de pastillas: items = [[etiqueta, valor, color], ...] */
export function Chips({ items, fondo }) {
  return (
    <div className="chips">
      {items.map(([l, v, col]) => (
        <span key={l} className="chip" style={{ color: col, background: fondo }}>{l} {v}</span>
      ))}
    </div>
  );
}

/** Barra de progreso fina. pct se recorta a 0–100. */
export function Barra({ pct, color, grande = false, ancho }) {
  return (
    <div className={grande ? "bar lg" : "bar"} style={ancho ? { width: ancho, flexShrink: 0 } : undefined}>
      <div style={{ width: Math.min(Math.max(pct, 0), 100) + "%", background: color }} />
    </div>
  );
}

/** Pestañas de categorías del catálogo. `children` = botones adicionales al final. */
export function TabsCategoria({ activa, onChange, children }) {
  return (
    <div className="tabs" role="tablist">
      {CATEGORIAS.map((cat) => (
        <button key={cat.key} role="tab" aria-selected={activa === cat.key} onClick={() => onChange(cat.key)}>
          {cat.emoji} {cat.label}
        </button>
      ))}
      {children}
    </div>
  );
}

/** Cabecera de tarjeta de comida: número, horario, nombre, kcal y botón omitir. */
export function CabeceraComida({ c, kcal, omitida = false, onOmitir }) {
  return (
    <div className={`meal-head${omitida ? " meal-omitida" : ""}`}>
      <div className="meal-num" aria-hidden>{c.num}</div>
      <div className="grow">
        <div className="meal-hora">{c.hora}</div>
        <h2 className="meal-nombre" style={{ color: omitida ? "var(--fg6)" : c.color }}>
          {omitida ? <s>{c.nombre}</s> : c.nombre}
        </h2>
        {omitida && <div className="t-xs" style={{ color: "var(--fg5)", marginTop: 2 }}>No registrada hoy</div>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
        {!omitida && (
          <div className="meal-kcal">
            <div className="meal-kcal-n">{kcal.toLocaleString("es-PE")}</div>
            <div className="meal-kcal-u">kcal</div>
          </div>
        )}
        {onOmitir && (
          <button className="btn-omitir" onClick={onOmitir} title={omitida ? "Reactivar comida" : "No la hice hoy"}>
            {omitida ? "↩ Reactivar" : "✕ Omitir"}
          </button>
        )}
      </div>
    </div>
  );
}

/** Input numérico de cantidad + unidad. Selecciona todo al enfocar. */
export function InputCantidad({ value, onChange, unidad, placeholder, ariaLabel, min = 0, step, className = "" }) {
  return (
    <span className="row" style={{ gap: 3 }}>
      <input
        type="number" inputMode="decimal" className={"num-input " + className}
        min={min} step={step ?? (unidad === "g" || unidad === "ml" ? 10 : 1)} value={value} placeholder={placeholder}
        aria-label={ariaLabel}
        onFocus={(e) => e.target.select()}
        onChange={(e) => onChange(e.target.value)}
      />
      {unidad && <span className="unit">{unidad}</span>}
    </span>
  );
}

/** Control segmentado (2–4 opciones excluyentes). opciones = [{ key, label, color? }] */
export function Segmentado({ opciones, valor, onChange, ariaLabel }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={ariaLabel}>
      {opciones.map((o) => {
        const on = valor === o.key;
        return (
          <button
            key={o.key} role="radio" aria-checked={on} onClick={() => onChange(o.key)}
            style={on && o.color ? { background: alpha(o.color, 0.16), color: o.color, borderColor: alpha(o.color, 0.5) } : undefined}
          >{o.label}</button>
        );
      })}
    </div>
  );
}

/**
 * Cantidad con botones − / +. `value` "" = sin editar (muestra `base`).
 * Paso: 10 para g/ml, 1 para unidades.
 */
export function Stepper({ value, base, onChange, unidad, ariaLabel, placeholder }) {
  const paso = /^(g|ml)$/.test(unidad) ? 10 : 1;
  const actual = value === "" || value === undefined ? base ?? "" : value;
  const mover = (d) => onChange(String(Math.max(0, Math.round(((Number(actual) || 0) + d * paso) * 10) / 10)));
  return (
    <span className="stepper">
      <button type="button" aria-label={"Menos " + ariaLabel} onClick={() => mover(-1)}>−</button>
      <input
        type="number" inputMode="decimal" min={0} value={actual} placeholder={placeholder ?? unidad}
        aria-label={`${ariaLabel} (${unidad})`}
        onFocus={(e) => e.target.select()}
        onChange={(e) => onChange(e.target.value)}
      />
      <button type="button" aria-label={"Más " + ariaLabel} onClick={() => mover(1)}>+</button>
      <span className="unit">{unidad}</span>
    </span>
  );
}

/**
 * "Te pasaste": una línea por macro excedido con los alimentos que más aportan.
 * items = [{ k, label, color, u, exceso, tops: [{ nombre, val }], extra? }]
 */
export function ExcesoPor({ items }) {
  if (!items.length) return null;
  return (
    <div className="exceso-por" role="status">
      {items.map(({ k, label, color, u, exceso, tops, extra }) => (
        <div key={k} className="exceso-fila">
          <b style={{ color }}>{label} +{exceso.toLocaleString("es-PE")}{u}</b>
          {tops.length > 0 && <span className="exceso-detalle"> · por {tops.map((t) => `${t.nombre} (${t.val}${u})`).join(", ")}</span>}
          {extra && <span className="exceso-detalle"> · {extra}</span>}
        </div>
      ))}
    </div>
  );
}
