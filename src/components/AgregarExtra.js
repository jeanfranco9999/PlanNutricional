// "Agregá lo que comiste de más": suma al tracker ingredientes del catálogo o uno libre.
import { h, useState } from "../lib/react.js";
import { V, Z } from "../lib/theme.js";
import { porCantidad } from "../lib/macros.js";
import { INGREDIENTES_CAT } from "../data/catalogo.js";
import { useDia } from "../state/dia.js";
import { Desplegable, TabsCategoria, InputCantidad } from "./ui.js";

const FORM_VACIO = { nombre: "", p: "", c: "", g: "", k: "", gr: "100" };
const cantDefecto = (ing) => (ing.porUnidad ? 1 : 100);

export function AgregarExtra({ comidaId }) {
  const dia = useDia();
  const extras = dia.extras.filter((e) => e.key.startsWith(comidaId + "::extra::"));
  const n = extras.length;
  const titulo = n > 0
    ? `＋ ${n} extra${n > 1 ? "s" : ""} agregado${n > 1 ? "s" : ""}`
    : "＋ Agregá lo que comiste de más o diferente";

  return h(Desplegable, { titulo, color: null },
    h(Contenido, { comidaId, extras }),
  );
}

function Contenido({ comidaId, extras }) {
  const dia = useDia();
  const [catTab, setCatTab] = useState("proteina");
  const [cants, setCants] = useState({}); // { label: string } — puede ser "" mientras edita
  const [libre, setLibre] = useState(false);
  const [form, setForm] = useState(FORM_VACIO);

  const cantDe = (ing) => Number(cants[ing.label]) || cantDefecto(ing);

  function addIng(ing) {
    const cant = cantDe(ing);
    const nombre = ing.label + (ing.porUnidad ? ` (${cant} und)` : ` (${cant}g)`);
    dia.addExtra(comidaId + "::extra::" + ing.label, nombre, porCantidad(ing, cant));
  }

  function addLibre() {
    if (!form.nombre.trim()) return;
    const gr = Number(form.gr) || 100;
    const vals = { p: Number(form.p) || 0, c: Number(form.c) || 0, g: Number(form.g) || 0, k: Number(form.k) || 0 };
    dia.addExtra(comidaId + "::extra::libre::" + form.nombre + Date.now(), `${form.nombre} (${gr}g)`, vals);
    setForm(FORM_VACIO);
    setLibre(false);
  }

  return h("div", null,
    extras.length > 0 && h("div", { style: { marginBottom: 10 } },
      h("div", { className: "label-caps", style: { marginBottom: 5 } }, "Extras marcados en el tracker"),
      extras.map((e) =>
        h("div", { key: e.key, style: { display: "flex", alignItems: "center", gap: 6, padding: "4px 0", borderBottom: "1px solid #1a1a1a" } },
          h("span", { style: { fontSize: 11, color: V, flex: 1, minWidth: 0 } }, e.nombre),
          h("span", { style: { fontSize: 10, color: "#666", whiteSpace: "nowrap" } }, e.vals.p + "g P · " + e.vals.k + " kcal"),
          h("button", { className: "btn-x", "aria-label": "Quitar " + e.nombre, onClick: () => dia.removeExtra(e.key) }, "✕"),
        ),
      ),
    ),

    h(TabsCategoria, {
      activa: libre ? null : catTab,
      onChange: (k) => { setCatTab(k); setLibre(false); },
      extra: h("button", {
        onClick: () => setLibre(!libre),
        style: { background: libre ? "rgba(95,159,212,.18)" : "#1a1a1a", fontSize: 10, color: libre ? Z : "#666" },
      }, "✏️ Libre"),
    }),

    libre && h("div", { style: { background: "#1a1a1a", borderRadius: 9, padding: "10px 11px", marginBottom: 4 } },
      h("div", { style: { fontSize: 9, color: Z, letterSpacing: 1, marginBottom: 8, textTransform: "uppercase" } }, "Ingrediente personalizado"),
      h("input", {
        className: "text-input", placeholder: "Nombre (ej. Proteína en polvo)", value: form.nombre,
        onChange: (e) => setForm((p) => ({ ...p, nombre: e.target.value })), style: { marginBottom: 6 },
      }),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(56px,1fr))", gap: 5, marginBottom: 8 } },
        [["Gramos", "gr"], ["Prot g", "p"], ["Carb g", "c"], ["Grasa g", "g"], ["Kcal", "k"]].map(([lbl, field]) =>
          h("label", { key: field },
            h("div", { style: { fontSize: 9, color: "#555", marginBottom: 2 } }, lbl),
            h("input", {
              type: "number", inputMode: "decimal", min: 0, className: "num-input", value: form[field],
              onChange: (e) => setForm((p) => ({ ...p, [field]: e.target.value })),
              onFocus: (e) => e.target.select(),
              style: { width: "100%", textAlign: "center" },
            }),
          ),
        ),
      ),
      h("button", {
        onClick: addLibre, disabled: !form.nombre.trim(),
        style: { width: "100%", padding: 9, borderRadius: 8, border: "none", fontSize: 11, fontWeight: 600,
          background: form.nombre.trim() ? "rgba(95,159,212,.2)" : "#222", color: form.nombre.trim() ? Z : "#555" },
      }, "＋ Agregar al tracker"),
    ),

    !libre && h("div", { className: "grid-auto" },
      INGREDIENTES_CAT[catTab].map((ing) => {
        const m = porCantidad(ing, cantDe(ing));
        const unidad = ing.porUnidad ? "und" : "g";
        return h("div", { key: ing.label, style: { background: "#1a1a1a", borderRadius: 8, padding: "7px 8px", border: "1px solid #242424" } },
          h("div", { style: { fontSize: 11, color: "#ccc", marginBottom: 4 } }, ing.emoji + " " + ing.label),
          h("div", { style: { marginBottom: 5 } },
            h(InputCantidad, {
              value: cants[ing.label] ?? cantDefecto(ing), unidad, min: ing.porUnidad ? 1 : 10,
              ariaLabel: "Cantidad de " + ing.label,
              onChange: (v) => setCants((p) => ({ ...p, [ing.label]: v })),
            }),
          ),
          h("div", { style: { fontSize: 9, color: "#666", marginBottom: 5 } }, m.p + "g P · " + m.k + " kcal"),
          h("button", {
            onClick: () => addIng(ing),
            style: { width: "100%", padding: "7px 0", borderRadius: 6, border: "none", background: "rgba(157,188,110,.15)", color: V, fontSize: 10, fontWeight: 600 },
          }, "＋ Agregar"),
        );
      }),
    ),
  );
}
