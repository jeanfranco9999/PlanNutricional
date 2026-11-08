// "Agregá lo que comiste de más": suma al tracker ingredientes del catálogo o uno libre.
import { useState } from "react";
import { V } from "../lib/theme.js";
import { porCantidad } from "../lib/macros.js";
import { INGREDIENTES_CAT } from "../data/catalogo.js";
import { useDia } from "../state/dia.jsx";
import { Desplegable, TabsCategoria, InputCantidad } from "./ui.jsx";

const FORM_VACIO = { nombre: "", p: "", c: "", g: "", k: "", gr: "100" };
const CAMPOS_LIBRE = [["Gramos", "gr"], ["Prot g", "p"], ["Carb g", "c"], ["Grasa g", "g"], ["Kcal", "k"]];
const cantDefecto = (ing) => (ing.porUnidad ? 1 : 100);

export function AgregarExtra({ comidaId }) {
  const dia = useDia();
  const extras = dia.extras.filter((e) => e.key.startsWith(comidaId + "::extra::"));
  const n = extras.length;
  const titulo = n > 0
    ? `＋ ${n} extra${n > 1 ? "s" : ""} agregado${n > 1 ? "s" : ""}`
    : "＋ Agregá lo que comiste de más o diferente";
  return (
    <Desplegable titulo={titulo} color={null}>
      <Contenido comidaId={comidaId} extras={extras} />
    </Desplegable>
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

  return (
    <div>
      {extras.length > 0 && (
        <div className="mb-10">
          <div className="caps mb-4">Extras marcados en el tracker</div>
          {extras.map((e) => (
            <div key={e.key} className="list-item">
              <span className="t-sm grow" style={{ color: V }}>{e.nombre}</span>
              <span className="t-xs muted" style={{ whiteSpace: "nowrap" }}>{e.vals.p}g P · {e.vals.k} kcal</span>
              <button className="btn-x" aria-label={"Quitar " + e.nombre} onClick={() => dia.removeExtra(e.key)}>✕</button>
            </div>
          ))}
        </div>
      )}

      <TabsCategoria activa={libre ? null : catTab} onChange={(k) => { setCatTab(k); setLibre(false); }}>
        <button className="tab-libre" aria-pressed={libre} onClick={() => setLibre(!libre)}>✏️ Libre</button>
      </TabsCategoria>

      {libre ? (
        <div className="box">
          <div className="caps mb-8" style={{ color: "var(--blue)" }}>Ingrediente personalizado</div>
          <input
            className="text-input mb-8" placeholder="Nombre (ej. Proteína en polvo)" value={form.nombre}
            onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
          />
          <div className="form-grid mb-8">
            {CAMPOS_LIBRE.map(([lbl, field]) => (
              <label key={field}>
                <span className="field-label">{lbl}</span>
                <input
                  type="number" inputMode="decimal" min={0} className="num-input wide" value={form[field]}
                  onChange={(e) => setForm((p) => ({ ...p, [field]: e.target.value }))}
                  onFocus={(e) => e.target.select()}
                />
              </label>
            ))}
          </div>
          <button className="btn-primary" onClick={addLibre} disabled={!form.nombre.trim()}>＋ Agregar al tracker</button>
        </div>
      ) : (
        <div className="grid-auto">
          {INGREDIENTES_CAT[catTab].map((ing) => {
            const m = porCantidad(ing, cantDe(ing));
            return (
              <div key={ing.label} className="tile">
                <div className="tile-title mb-4">{ing.emoji} {ing.label}</div>
                <div className="mb-4">
                  <InputCantidad
                    value={cants[ing.label] ?? cantDefecto(ing)} unidad={ing.porUnidad ? "und" : "g"}
                    min={ing.porUnidad ? 1 : 10} ariaLabel={"Cantidad de " + ing.label}
                    onChange={(v) => setCants((p) => ({ ...p, [ing.label]: v }))}
                  />
                </div>
                <div className="tile-sub mb-6">{m.p}g P · {m.k} kcal</div>
                <button className="btn-add" onClick={() => addIng(ing)}>＋ Agregar</button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
