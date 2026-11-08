// Piezas visuales reutilizables. Si un patrón se repite en 2+ componentes, va aquí.
import { h, useState } from "../lib/react.js";
import { V, A, alpha } from "../lib/theme.js";
import { CATEGORIAS } from "../data/catalogo.js";

/** Bloque plegable con cabecera coloreada. `color` null → estilo neutro gris. */
export function Desplegable({ titulo, color, children, inicial = false }) {
  const [abierto, setAbierto] = useState(inicial);
  const borde = color ? alpha(color, 0.3) : "#2a2a2a";
  return h("div", { className: "collapsible", style: { border: `1px solid ${borde}` } },
    h("button", {
      className: "collapsible-head",
      "aria-expanded": abierto,
      onClick: () => setAbierto(!abierto),
      style: { background: color ? alpha(color, 0.08) : "#161616" },
    },
      h("span", { style: { fontSize: 11, color: color || "#888", fontWeight: 600, letterSpacing: 0.5 } }, titulo),
      h("span", { "aria-hidden": true, style: { fontSize: 13, color: color || "#555" } }, abierto ? "▲" : "▼"),
    ),
    abierto && h("div", { className: "collapsible-body" }, children),
  );
}

/** Nota informativa con borde lateral. tipo: "ok" (verde) | "warn" (amarillo). */
export function Nota({ texto, tipo }) {
  const c = tipo === "ok" ? V : A;
  return h("div", { style: {
    borderLeft: `3px solid ${c}`, background: alpha(c, 0.07),
    borderRadius: 3, padding: "8px 11px", fontSize: 11, color: "#888", lineHeight: 1.5, marginTop: 8,
  } }, texto);
}

/** Fila de pastillas: items = [[etiqueta, valor, color], ...] */
export function Chips({ items, fondo = "#222" }) {
  return h("div", { className: "chips" },
    items.map(([l, v, col]) => h("span", { key: l, className: "chip", style: { color: col, background: fondo } }, l + " " + v)),
  );
}

/** Barra de progreso fina. */
export function Barra({ pct, color, alto = 4, ancho }) {
  return h("div", { style: { height: alto, borderRadius: alto / 2, background: "#222", overflow: "hidden", width: ancho } },
    h("div", { style: { width: Math.min(Math.max(pct, 0), 100) + "%", height: "100%", background: color, transition: "width .3s" } }),
  );
}

/** Pestañas de categorías del catálogo. `extra` = botones adicionales al final. */
export function TabsCategoria({ activa, onChange, extra }) {
  return h("div", { className: "tabs", role: "tablist" },
    CATEGORIAS.map((cat) => {
      const on = activa === cat.key;
      return h("button", {
        key: cat.key, role: "tab", "aria-selected": on, onClick: () => onChange(cat.key),
        style: { background: on ? "rgba(224,122,80,.18)" : "#1a1a1a", fontSize: 10, color: on ? "#e07a50" : "#666", letterSpacing: 0.5 },
      }, cat.emoji + " " + cat.label);
    }),
    extra,
  );
}

/** Cabecera de tarjeta de comida: número, horario, nombre y kcal. */
export function CabeceraComida({ c }) {
  return h("div", { style: { display: "flex", alignItems: "center", gap: 10, padding: "12px 14px 10px", borderBottom: "1px solid #222" } },
    h("div", { "aria-hidden": true, style: { fontSize: 38, fontWeight: 900, opacity: 0.1, minWidth: 32, lineHeight: 1 } }, c.num),
    h("div", { style: { flex: 1, minWidth: 0 } },
      h("div", { style: { fontSize: 9, letterSpacing: 2, textTransform: "uppercase", color: "#555", marginBottom: 2 } }, c.hora),
      h("h2", { style: { fontWeight: 700, fontSize: 15, color: c.color, letterSpacing: 0.3 } }, c.nombre),
    ),
    h("div", { style: { textAlign: "center", background: "#222", borderRadius: 8, padding: "4px 9px" } },
      h("div", { style: { fontSize: 16, fontWeight: 800, color: A, lineHeight: 1 } }, c.kcal),
      h("div", { style: { fontSize: 8, color: "#555", letterSpacing: 1 } }, "kcal"),
    ),
  );
}

/** Input numérico de cantidad + unidad. Selecciona todo al enfocar. */
export function InputCantidad({ value, onChange, unidad, placeholder, ariaLabel, min = 0, resaltado = true }) {
  return h("div", { style: { display: "flex", alignItems: "center", gap: 3 } },
    h("input", {
      type: "number", inputMode: "decimal", className: "num-input",
      min, step: unidad === "und" ? 1 : 10, value, placeholder,
      "aria-label": ariaLabel,
      onFocus: (e) => e.target.select(),
      onChange: (e) => onChange(e.target.value),
      style: resaltado ? undefined : { borderColor: "#252525", color: "#555" },
    }),
    h("span", { style: { fontSize: 9, color: "#555" } }, unidad),
  );
}
