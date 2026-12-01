// "Agregá lo que comiste de más": suma al tracker ingredientes del catálogo o uno libre.
import { useState, useRef, useEffect } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { porCantidad } from "../lib/macros.js";
import { INGREDIENTES_CAT } from "../data/catalogo.js";
import { useDia } from "../state/dia.jsx";
import { lsGet, lsSet } from "../lib/storage.js";
import { Desplegable, TabsCategoria, InputCantidad } from "./ui.jsx";

const FORM_VACIO = { nombre: "", p: "", c: "", g: "", k: "", gr: "100" };
const CAMPOS_LIBRE = [["Prot g", "p"], ["Carb g", "c"], ["Grasa g", "g"], ["Kcal", "k"]];
const cantDefecto = (ing) => (ing.porUnidad ? 1 : 100);
const LS_CUSTOM = "plannut_ingredientes_custom";

/** Lee los ingredientes guardados por el usuario. */
function leerCustom() { return lsGet(LS_CUSTOM, []); }

/** Guarda un ingrediente personalizado (macros por 100g). Evita duplicados por nombre. */
function guardarCustom(nombre, por100) {
  const prev = leerCustom().filter((x) => x.nombre.toLowerCase() !== nombre.toLowerCase());
  lsSet(LS_CUSTOM, [{ nombre, ...por100 }, ...prev].slice(0, 50));
}

/** Parsea productos de Open Food Facts a nuestro formato. */
function parsearOFF(products) {
  return (products || [])
    .filter((p) => p.product_name && p.nutriments)
    .map((p) => ({
      nombre: p.product_name,
      p: Math.round(p.nutriments["proteins_100g"] ?? 0),
      c: Math.round(p.nutriments["carbohydrates_100g"] ?? 0),
      g: Math.round(p.nutriments["fat_100g"] ?? 0),
      k: Math.round(p.nutriments["energy-kcal_100g"] ?? Math.round((p.nutriments["energy_100g"] ?? 0) / 4.184)),
    }))
    .filter((x) => x.p + x.c + x.g > 0)
    .slice(0, 6);
}

/** Busca en Open Food Facts. Devuelve array de { nombre, p, c, g, k } por 100g. */
async function buscarOFF(query) {
  if (!query || query.trim().length < 2) return [];
  const q = encodeURIComponent(query);
  // Intentamos primero el endpoint search.pl (el más compatible con CORS)
  const urls = [
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=8&fields=product_name,nutriments`,
    `https://world.openfoodfacts.org/api/v2/search?search_terms=${q}&page_size=8&fields=product_name,nutriments`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const items = parsearOFF(data.products);
      if (items.length > 0) return items;
    } catch {
      // siguiente URL
    }
  }
  return [];
}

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
  const [cants, setCants] = useState({});
  const [libre, setLibre] = useState(false);
  const [form, setForm] = useState(FORM_VACIO);
  const [custom, setCustom] = useState(() => leerCustom());
  // búsqueda
  const [sugerencias, setSugerencias] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [buscado, setBuscado] = useState(false);
  const timerRef = useRef(null);

  const cantDe = (ing) => Number(cants[ing.label]) || cantDefecto(ing);

  // Recalcula macros al cambiar gramos (si ya hay datos por 100g guardados)
  const macrosPor100 = useRef(null);
  function setGr(gr) {
    const n = Number(gr) || 0;
    setForm((prev) => {
      if (!macrosPor100.current) return { ...prev, gr };
      const f = macrosPor100.current;
      return {
        ...prev, gr,
        p: n > 0 ? String(Math.round((f.p / 100) * n)) : "",
        c: n > 0 ? String(Math.round((f.c / 100) * n)) : "",
        g: n > 0 ? String(Math.round((f.g / 100) * n)) : "",
        k: n > 0 ? String(Math.round((f.k / 100) * n)) : "",
      };
    });
  }

  function elegirSugerencia(s) {
    macrosPor100.current = { p: s.p, c: s.c, g: s.g, k: s.k };
    const gr = Number(form.gr) || 100;
    setForm({
      nombre: s.nombre,
      gr: String(gr),
      p: String(Math.round((s.p / 100) * gr)),
      c: String(Math.round((s.c / 100) * gr)),
      g: String(Math.round((s.g / 100) * gr)),
      k: String(Math.round((s.k / 100) * gr)),
    });
    setSugerencias([]);
  }

  function onNombreChange(val) {
    macrosPor100.current = null;
    setForm((p) => ({ ...p, nombre: val, p: "", c: "", g: "", k: "" }));
    setBuscado(false);
    clearTimeout(timerRef.current);

    // Sugerencias locales inmediatas (guardados por el usuario)
    const q = val.trim().toLowerCase();
    const locales = q.length >= 1
      ? custom.filter((x) => x.nombre.toLowerCase().includes(q)).slice(0, 4).map((x) => ({ ...x, esLocal: true }))
      : [];
    setSugerencias(locales);

    if (val.trim().length < 3) return;
    timerRef.current = setTimeout(async () => {
      setBuscando(true);
      const res = await buscarOFF(val).catch(() => []);
      // Mezcla: locales primero, luego OFF sin duplicar nombre
      const nombresLocal = new Set(locales.map((x) => x.nombre.toLowerCase()));
      const remotos = res.filter((x) => !nombresLocal.has(x.nombre.toLowerCase()));
      setSugerencias([...locales, ...remotos]);
      setBuscado(true);
      setBuscando(false);
    }, 600);
  }

  // Limpiar timer al desmontar
  useEffect(() => () => clearTimeout(timerRef.current), []);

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

    // Guardar los macros por 100g para reutilizar
    const ref = macrosPor100.current || (gr > 0 ? {
      p: Math.round((vals.p / gr) * 100),
      c: Math.round((vals.c / gr) * 100),
      g: Math.round((vals.g / gr) * 100),
      k: Math.round((vals.k / gr) * 100),
    } : null);
    if (ref && form.nombre.trim()) {
      guardarCustom(form.nombre.trim(), ref);
      setCustom(leerCustom());
    }

    setForm(FORM_VACIO);
    macrosPor100.current = null;
    setSugerencias([]);
    setBuscado(false);
    setLibre(false);
  }

  const macrosOk = form.p !== "" || form.c !== "" || form.g !== "";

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

          {/* Campo nombre con búsqueda */}
          <div style={{ position: "relative", marginBottom: 8 }}>
            <input
              className="text-input" placeholder="Nombre (ej. Chocochips)" value={form.nombre}
              onChange={(e) => onNombreChange(e.target.value)}
              autoComplete="off"
            />
            {buscando && (
              <div className="t-xs muted" style={{ marginTop: 4 }}>🔍 Buscando en base de alimentos…</div>
            )}
            {!buscando && buscado && sugerencias.length === 0 && (
              <div className="t-xs muted" style={{ marginTop: 4 }}>Sin resultados — completá los macros manualmente.</div>
            )}
            {sugerencias.length > 0 && (
              <div className="off-sugerencias">
                {sugerencias.map((s, i) => (
                  <button key={i} className="off-sug-item" onClick={() => elegirSugerencia(s)}>
                    <div className="row-between" style={{ width: "100%", gap: 6 }}>
                      <span className="t-sm" style={{ color: "var(--fg2)" }}>{s.nombre}</span>
                      {s.esLocal && <span className="t-xs" style={{ color: V, flexShrink: 0 }}>⭐ guardado</span>}
                    </div>
                    <span className="t-xs muted" style={{ whiteSpace: "nowrap" }}>
                      <span style={{ color: V }}>{s.p}g P</span>
                      {" · "}<span style={{ color: Z }}>{s.c}g C</span>
                      {" · "}<span style={{ color: N }}>{s.g}g G</span>
                      {" · "}<span style={{ color: A }}>{s.k} kcal</span>
                      {" /100g"}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Gramos + macros autocalculados */}
          <div className="form-grid mb-8">
            <label>
              <span className="field-label">Gramos</span>
              <input
                type="number" inputMode="decimal" min={1} className="num-input wide"
                value={form.gr} onChange={(e) => setGr(e.target.value)}
                onFocus={(e) => e.target.select()}
              />
            </label>
            {CAMPOS_LIBRE.map(([lbl, field]) => (
              <label key={field}>
                <span className="field-label">{lbl}</span>
                <input
                  type="number" inputMode="decimal" min={0} className={`num-input wide${macrosPor100.current ? " is-auto" : ""}`}
                  value={form[field]} placeholder="0"
                  onChange={(e) => { macrosPor100.current = null; setForm((p) => ({ ...p, [field]: e.target.value })); }}
                  onFocus={(e) => e.target.select()}
                />
              </label>
            ))}
          </div>

          {macrosPor100.current && (
            <div className="t-xs muted mb-8">✨ Macros calculados automáticamente · editá si necesitás ajustar</div>
          )}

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
