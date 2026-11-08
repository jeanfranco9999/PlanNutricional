// Secciones estáticas de la página: cabecera, selector de día, resumen de metas y reglas.
import { h } from "../lib/react.js";
import { V, Z, N, A, LILA, alpha } from "../lib/theme.js";
import { PLANES, METAS, PERFIL, REGLAS_DE_ORO } from "../data/planes.js";
import { useDia } from "../state/dia.js";

export function Cabecera() {
  const { modo } = useDia();
  const [t1, t2] = PLANES[modo].titulo;
  return h("div", { className: "header", style: { textAlign: "center", paddingBottom: 16, borderBottom: "1px solid #2a2a2a" } },
    h("div", { style: { display: "inline-block", background: V, color: "#000", fontSize: 9, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", padding: "3px 10px", borderRadius: 2, marginBottom: 8 } },
      "Plan personalizado · Perú"),
    h("h1", { style: { fontSize: "clamp(24px, 6vw, 40px)", fontWeight: 900, letterSpacing: 1.5, lineHeight: 0.95 } },
      t1, h("span", { style: { color: N } }, t2)),
    h("div", { style: { marginTop: 7, fontSize: 11, color: "#666" } }, PERFIL),
  );
}

function Opcion({ activo, color, emoji, titulo, detalle, onClick }) {
  return h("button", {
    onClick, "aria-pressed": activo,
    style: { padding: "10px 8px", borderRadius: 10, textAlign: "center", border: `2px solid ${activo ? color : "#2a2a2a"}`, background: activo ? alpha(color, 0.12) : "#111" },
  },
    h("div", { style: { fontSize: 18, marginBottom: 3 } }, emoji),
    h("div", { style: { fontSize: 11, fontWeight: 700, color: activo ? color : "#888" } }, titulo),
    h("div", { style: { fontSize: 9, color: "#666", marginTop: 2 } }, detalle),
  );
}

export function SelectorDia() {
  const { modo, setModo, act, setAct } = useDia();
  const metas = METAS[modo];
  const titulo = (t) => h("div", { className: "label-caps", style: { letterSpacing: 2, marginBottom: 8, textAlign: "center" } }, t);
  return h("section", { className: "panel" },
    titulo("¿Cómo es tu día hoy?"),
    h("div", { className: "grid-2", style: { marginBottom: 10 } },
      Object.values(PLANES).map((p) =>
        h(Opcion, { key: p.id, activo: modo === p.id, color: p.color, emoji: p.emoji, titulo: p.nombre, detalle: p.resumen, onClick: () => setModo(p.id) })),
    ),
    h("div", { style: { borderTop: "1px solid #222", paddingTop: 10 } },
      titulo("Actividad de hoy"),
      h("div", { className: "grid-2" },
        h(Opcion, { activo: act === "gym", color: Z, emoji: "🏋️", titulo: "Día de gym", detalle: `${metas.gym.c}g C · ${metas.gym.k} kcal`, onClick: () => setAct("gym") }),
        h(Opcion, { activo: act === "rest", color: LILA, emoji: "🛌", titulo: "Día de descanso", detalle: `${metas.rest.c}g C · ${metas.rest.k} kcal`, onClick: () => setAct("rest") }),
      ),
      h("div", { style: { marginTop: 8, fontSize: 10, color: "#666", lineHeight: 1.5, paddingLeft: 4 } },
        act === "gym"
          ? "💪 Día gym: más carbos para energía y recuperación. Proteína igual."
          : "🛌 Día descanso: menos carbos y calorías. Proteína igual para no perder músculo."),
    ),
  );
}

/** Metas del día (derivadas de METAS, no hardcodeadas). */
export function ResumenMetas({ meta }) {
  const items = [[meta.k.toLocaleString("es-PE"), A, "Calorías"], [meta.p + "g", V, "Proteína"], [meta.c + "g", Z, "Carbos"], [meta.g + "g", N, "Grasa"]];
  return h("section", { className: "panel totales grid-4", style: { gap: 7, alignContent: "center" } },
    items.map(([n, c, l]) =>
      h("div", { key: l, style: { textAlign: "center", padding: "6px 0" } },
        h("div", { style: { fontSize: "clamp(18px, 4.5vw, 26px)", fontWeight: 800, color: c, lineHeight: 1 } }, n),
        h("div", { style: { fontSize: 8, letterSpacing: 1.5, textTransform: "uppercase", color: "#555", marginTop: 4 } }, "Meta " + l),
      )),
  );
}

export function ReglasDeOro() {
  return h("section", { className: "panel", style: { padding: 14, marginTop: 14 } },
    h("h2", { style: { fontWeight: 700, fontSize: 14, color: N, marginBottom: 10 } }, "REGLAS DE ORO 💪"),
    h("ul", { style: { listStyle: "none", columnWidth: 320, columnGap: 28 } },
      REGLAS_DE_ORO.map((t, i) =>
        h("li", { key: i, style: { fontSize: 12, color: "#777", padding: "6px 0 6px 13px", position: "relative", lineHeight: 1.5, borderBottom: "1px solid #1a1a1a", breakInside: "avoid" } },
          h("span", { "aria-hidden": true, style: { position: "absolute", left: 0, color: N } }, "→"), t)),
    ),
  );
}
