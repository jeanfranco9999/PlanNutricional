// Barra fija superior: progreso del día vs meta y sugerencias de lo que falta.
import { h, useState } from "../lib/react.js";
import { V, Z, N, A, ROJO, COLOR_MACRO } from "../lib/theme.js";
import { cantidadParaCubrir, kcalDeMacros } from "../lib/macros.js";
import { SUGERENCIAS_FALTANTES } from "../data/catalogo.js";
import { useDia } from "../state/dia.js";
import { Barra } from "./ui.js";

export function TrackerDia({ meta, totalComidas }) {
  const { consumed, comidasConMarcas, reset } = useDia();
  const [verDetalle, setVerDetalle] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const falta = {
    p: Math.max(0, meta.p - consumed.p), c: Math.max(0, meta.c - consumed.c),
    g: Math.max(0, meta.g - consumed.g), k: Math.max(0, meta.k - consumed.k),
  };
  const hayFaltante = falta.p > 5 || falta.c > 10 || falta.g > 5 || falta.k > 100;
  const totalChecked = consumed.p + consumed.c + consumed.g + consumed.k;
  const urgente = comidasConMarcas >= 1 && hayFaltante;
  const casiFinal = comidasConMarcas >= totalComidas - 1 && hayFaltante;
  const todoOk = !hayFaltante && totalChecked > 0;

  const statusColor = todoOk ? V : casiFinal ? ROJO : urgente ? A : "#666";
  const statusIcon = todoOk ? "✅" : casiFinal ? "⚠️" : urgente ? "🔔" : "📊";
  const mostrarPanel = verDetalle || casiFinal;

  const bars = [
    { label: "P", k: "p", color: V }, { label: "C", k: "c", color: Z },
    { label: "G", k: "g", color: N }, { label: "Kcal", k: "k", color: A },
  ];

  return h("header", { className: "tracker" },
    h("div", { className: "container tracker-inner" },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, gap: 8 } },
        h("span", { style: { fontSize: 9, letterSpacing: 2, textTransform: "uppercase", color: statusColor } }, statusIcon + " Tu día — lo que comiste"),
        h("button", {
          onClick: () => setVerDetalle((v) => !v), "aria-expanded": mostrarPanel,
          style: { border: "none", fontSize: 10, padding: "4px 8px", borderRadius: 6,
            color: urgente || casiFinal ? statusColor : "#777", background: urgente || casiFinal ? "rgba(239,192,67,.1)" : "none" },
        }, casiFinal ? "⚠️ Ver lo que falta" : urgente ? "🔔 Qué agregar" : verDetalle ? "▲ ocultar" : "▼ detalle"),
      ),
      h("div", { className: "grid-4" },
        bars.map(({ label, k, color }) => {
          const val = consumed[k], max = meta[k];
          const over = val > max;
          const u = k === "k" ? "" : " g";
          return h("div", { key: k },
            h(Barra, { pct: max > 0 ? (val / max) * 100 : 0, color: over ? ROJO : color, alto: 5 }),
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", marginTop: 3 } },
              h("span", { style: { fontSize: 10, color: over ? ROJO : color, fontWeight: 700 } }, label + ": " + val + u),
              h("span", { style: { fontSize: 9, color: "#555" } }, "/" + max + u),
            ),
          );
        }),
      ),
      totalChecked === 0 && h("div", { style: { fontSize: 10, color: "#555", marginTop: 4, textAlign: "center" } }, "Marcá ✓ los ingredientes que comiste para ver el progreso"),
      totalChecked > 0 && h("div", { style: { display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 6, marginTop: 4 } },
        !confirmReset
          ? h("button", { onClick: () => setConfirmReset(true), style: { background: "none", border: "none", fontSize: 10, color: "#555", padding: "2px 4px" } }, "🗑 reiniciar día")
          : h("div", { style: { display: "flex", alignItems: "center", gap: 6 } },
              h("span", { style: { fontSize: 10, color: "#888" } }, "¿Borrar todo?"),
              h("button", { onClick: () => { reset(); setConfirmReset(false); }, style: { background: "rgba(224,80,80,.2)", border: "1px solid rgba(224,80,80,.4)", borderRadius: 4, fontSize: 10, color: ROJO, padding: "3px 10px" } }, "Sí"),
              h("button", { onClick: () => setConfirmReset(false), style: { background: "none", border: "1px solid #333", borderRadius: 4, fontSize: 10, color: "#777", padding: "3px 10px" } }, "No"),
            ),
      ),

      mostrarPanel && hayFaltante && h("div", { className: "tracker-detail", style: {
        marginTop: 10, background: "#111", borderRadius: 10, padding: "10px 12px",
        border: `1px solid ${casiFinal ? "rgba(224,80,80,.35)" : "rgba(239,192,67,.2)"}`,
      } },
        h("div", { style: { fontSize: 9, letterSpacing: 1.5, textTransform: "uppercase", color: casiFinal ? ROJO : A, marginBottom: 10 } },
          casiFinal ? "⚠️ Poco tiempo — agregá esto al siguiente plato:" : "🔔 Para cerrar el día, en el siguiente plato sumá:"),
        h("div", { className: "sugerencias" },
          ["p", "c", "g"].map((macro) => {
            const grupo = SUGERENCIAS_FALTANTES[macro];
            if (falta[macro] <= grupo.umbral) return null;
            return h(GrupoSugerencias, { key: macro, macro, grupo, falta: falta[macro] });
          }),
        ),
      ),

      mostrarPanel && !hayFaltante && totalChecked > 0 && h("div", { style: {
        marginTop: 10, background: "rgba(157,188,110,.08)", borderRadius: 10, padding: 12, border: "1px solid rgba(157,188,110,.25)", textAlign: "center",
      } },
        h("div", { style: { fontSize: 20, marginBottom: 4 } }, "🏆"),
        h("div", { style: { fontSize: 12, color: V, fontWeight: 700 } },
          consumed.p >= meta.p && consumed.c >= meta.c ? "¡Día cerrado perfectamente! Llegaste a todas las metas." : "¡Vas muy bien! Seguí así."),
      ),
    ),
  );
}

/** Calcula cuánto de cada alimento sugerido cubre lo que falta del macro. */
function calcularSugerencia(s, macro, falta) {
  if (s.porUnidad) {
    const und = Math.ceil(falta / s.porUnidad[macro]);
    const p = Math.round(und * s.porUnidad.p), c = Math.round(und * s.porUnidad.c), g = Math.round(und * s.porUnidad.g);
    return { cantidad: `${und} ${s.nombreUnidad}`, p, c, g, k: kcalDeMacros(p, c, g) };
  }
  const gr = cantidadParaCubrir(falta, s.por100[macro], s.paso);
  const p = Math.round((gr / 100) * s.por100.p), c = Math.round((gr / 100) * s.por100.c), g = Math.round((gr / 100) * s.por100.g);
  return { cantidad: gr + "g", p, c, g, k: kcalDeMacros(p, c, g) };
}

function GrupoSugerencias({ macro, grupo, falta }) {
  const color = COLOR_MACRO[macro];
  const sufijo = { p: "g P", c: "g C", g: "g G" }[macro];
  return h("div", null,
    h("div", { style: { fontSize: 9, color, letterSpacing: 1, textTransform: "uppercase", marginBottom: 5 } }, grupo.titulo.replace("{n}", falta)),
    h("div", { style: { display: "flex", flexDirection: "column", gap: 4 } },
      grupo.items.map((s) => {
        const r = calcularSugerencia(s, macro, falta);
        return h("div", { key: s.alimento, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: "#1a1a1a", borderRadius: 8, padding: "7px 10px", border: "1px solid #2a2a2a" } },
          h("div", { style: { display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 } },
            h("span", { style: { fontSize: 18 } }, s.emoji),
            h("div", { style: { minWidth: 0 } },
              h("div", { style: { fontSize: 11, color: "#ddd", fontWeight: 600 } }, s.alimento),
              h("div", { style: { fontSize: 10, color: "#666", marginTop: 1 } }, s.nota),
            ),
          ),
          h("div", { style: { textAlign: "right", flexShrink: 0 } },
            h("div", { style: { fontSize: 13, color, fontWeight: 800 } }, r.cantidad),
            h("div", { style: { fontSize: 9, color: "#555", marginTop: 1 } },
              h("span", { style: { color } }, r[macro] + sufijo), " · ", h("span", { style: { color: A } }, r.k + " kcal")),
          ),
        );
      }),
    ),
  );
}
