// "Agregá lo que comiste de más": suma al tracker ingredientes del catálogo o uno libre.
import { useState, useRef, useEffect } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { porCantidad } from "../lib/macros.js";
import { INGREDIENTES_CAT } from "../data/catalogo.js";
import { useDia } from "../state/dia.jsx";
import { lsGet, lsSet } from "../lib/storage.js";
import { Desplegable, TabsCategoria, InputCantidad, Segmentado } from "./ui.jsx";
import { FotoEtiqueta } from "./FotoEtiqueta.jsx";
import { MisProductos } from "./MisProductos.jsx";

const FORM_VACIO = { nombre: "", p: "", c: "", g: "", k: "", gr: "100" };
const CAMPOS_LIBRE = [["Prot g", "p"], ["Carb g", "c"], ["Grasa g", "g"], ["Kcal", "k"]];
const cantDefecto = (ing) => (ing.porUnidad ? 1 : 100);
const LS_CUSTOM = "plannut_ingredientes_custom";

/** Lee los ingredientes guardados por el usuario. */
function leerCustom() { return lsGet(LS_CUSTOM, []); }

/** Borra un ingrediente guardado por nombre. */
function borrarCustom(nombre) {
  lsSet(LS_CUSTOM, leerCustom().filter((x) => x.nombre.toLowerCase() !== nombre.toLowerCase()));
}

/** Guarda un ingrediente personalizado (macros por 100g). Evita duplicados por nombre. */
function guardarCustom(nombre, por100) {
  const prev = leerCustom().filter((x) => x.nombre.toLowerCase() !== nombre.toLowerCase());
  lsSet(LS_CUSTOM, [{ nombre, ...por100 }, ...prev].slice(0, 50));
}

/** Catálogo base de ingredientes comunes en español (macros por 100g). */
const CATALOGO_BASE = [
  { nombre:"Carne molida (res)",       p:17, c:0,  g:14, k:198 },
  { nombre:"Pechuga de pollo",         p:23, c:0,  g:2,  k:110 },
  { nombre:"Muslo de pollo",           p:17, c:0,  g:11, k:165 },
  { nombre:"Lomo de res",              p:21, c:0,  g:7,  k:149 },
  { nombre:"Atún en agua",             p:26, c:0,  g:1,  k:116 },
  { nombre:"Salmón",                   p:20, c:0,  g:13, k:208 },
  { nombre:"Huevo entero",             p:13, c:1,  g:10, k:143 },
  { nombre:"Claras de huevo",          p:11, c:0,  g:0,  k:52  },
  { nombre:"Leche entera",             p:3,  c:5,  g:4,  k:63  },
  { nombre:"Leche descremada",         p:3,  c:5,  g:0,  k:34  },
  { nombre:"Yogur griego",             p:9,  c:4,  g:0,  k:59  },
  { nombre:"Queso fresco",             p:18, c:2,  g:14, k:210 },
  { nombre:"Arroz blanco cocido",      p:3,  c:28, g:0,  k:130 },
  { nombre:"Arroz integral cocido",    p:3,  c:23, g:1,  k:112 },
  { nombre:"Papa amarilla cocida",     p:2,  c:18, g:0,  k:80  },
  { nombre:"Camote cocido",            p:1,  c:23, g:0,  k:90  },
  { nombre:"Fideos cocidos",           p:4,  c:28, g:1,  k:131 },
  { nombre:"Pan blanco",               p:9,  c:50, g:3,  k:265 },
  { nombre:"Pan integral",             p:8,  c:42, g:3,  k:220 },
  { nombre:"Avena",                    p:13, c:67, g:7,  k:389 },
  { nombre:"Palta / Aguacate",         p:2,  c:9,  g:15, k:160 },
  { nombre:"Aceite de oliva",          p:0,  c:0,  g:100,k:884 },
  { nombre:"Mantequilla de maní",      p:25, c:20, g:50, k:588 },
  { nombre:"Plátano",                  p:1,  c:23, g:0,  k:89  },
  { nombre:"Manzana",                  p:0,  c:14, g:0,  k:52  },
  { nombre:"Naranja",                  p:1,  c:12, g:0,  k:47  },
  { nombre:"Fresa",                    p:1,  c:8,  g:0,  k:32  },
  { nombre:"Arándanos",                p:1,  c:14, g:0,  k:57  },
  { nombre:"Lenteja cocida",           p:9,  c:20, g:0,  k:116 },
  { nombre:"Frejoles cocidos",         p:7,  c:20, g:0,  k:110 },
  { nombre:"Zanahoria",                p:1,  c:10, g:0,  k:41  },
  { nombre:"Brócoli",                  p:3,  c:7,  g:0,  k:34  },
  { nombre:"Espinaca",                 p:2,  c:4,  g:0,  k:23  },
  { nombre:"Proteína whey (polvo)",    p:80, c:5,  g:5,  k:385 },
  { nombre:"Chocolate negro 70%",      p:8,  c:46, g:43, k:598 },
  { nombre:"Chocochips",               p:8,  c:74, g:5,  k:401 },
  { nombre:"Miel",                     p:0,  c:82, g:0,  k:304 },
  { nombre:"Mayonesa",                 p:1,  c:1,  g:75, k:680 },
  { nombre:"Ketchup",                  p:1,  c:27, g:0,  k:112 },
];

/** Busca en el catálogo base local por nombre (insensible a mayúsculas). */
function buscarLocal(query) {
  const q = query.trim().toLowerCase();
  return CATALOGO_BASE.filter((x) => x.nombre.toLowerCase().includes(q));
}

/** Parsea productos de Open Food Facts filtrando por idioma español. */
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
    .slice(0, 4);
}

/** Filtra productos OFF: el nombre debe contener al menos una palabra del query. */
function filtrarPorRelevancia(items, query) {
  const palabras = query.trim().toLowerCase().split(/\s+/).filter((p) => p.length >= 3);
  if (palabras.length === 0) return items;
  return items.filter((x) => {
    const nombre = x.nombre.toLowerCase();
    return palabras.some((p) => nombre.includes(p));
  });
}

/** Busca en Open Food Facts con preferencia por resultados en español. */
async function buscarOFF(query) {
  if (!query || query.trim().length < 2) return [];
  const q = encodeURIComponent(query);
  // Busca primero con filtro de idioma español, luego sin filtro
  const urls = [
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=10&fields=product_name,nutriments&lc=es`,
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=10&fields=product_name,nutriments`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const items = parsearOFF(data.products);
      // Filtrar por relevancia del nombre — evita que "Fromage Blanc" aparezca al buscar "Carne"
      const relevantes = filtrarPorRelevancia(items, query);
      if (relevantes.length > 0) return relevantes;
    } catch { /* siguiente */ }
  }
  return [];
}

export function AgregarExtra({ comidaId }) {
  const dia = useDia();
  const extras = dia.extras.filter((e) => e.key.startsWith(comidaId + "::extra::"));
  const n = extras.length;
  const titulo = n > 0
    ? `＋ ${n} extra${n > 1 ? "s" : ""} agregado${n > 1 ? "s" : ""}`
    : leerCustom().length > 0
      ? `＋ Agregá algo más · ⭐ ${leerCustom().length} producto${leerCustom().length === 1 ? "" : "s"} guardado${leerCustom().length === 1 ? "" : "s"}`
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
  const [nuevo, setNuevo] = useState(false);        // pestaña "➕ Nuevo producto"
  const [modoNuevo, setModoNuevo] = useState("nombre"); // "nombre" (buscar/escribir) | "foto" (etiqueta)
  const libre = nuevo && modoNuevo === "nombre", foto = nuevo && modoNuevo === "foto";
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

    const q = val.trim().toLowerCase();
    if (q.length < 1) { setSugerencias([]); return; }

    // Sugerencias locales inmediatas: guardados ⭐ primero, luego catálogo base
    const guardados = custom
      .filter((x) => x.nombre.toLowerCase().includes(q))
      .slice(0, 3)
      .map((x) => ({ ...x, esLocal: true }));
    const nombresGuardados = new Set(guardados.map((x) => x.nombre.toLowerCase()));
    const delCatalogo = buscarLocal(q)
      .filter((x) => !nombresGuardados.has(x.nombre.toLowerCase()))
      .slice(0, 4);
    const locales = [...guardados, ...delCatalogo];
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
    const nombre = ing.label + (ing.porUnidad ? ` (${cant} ${ing.nombreUnidad || "und"})` : ` (${cant}g)`);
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
    setNuevo(false);
  }

  /** Producto de la etiqueta (foto o escrita a mano): se agrega y se guarda como ⭐ para reutilizarlo. */
  function agregarDesdeFoto({ nombre, gramos, por100, detalle, porcion }) {
    const f = gramos / 100;
    const vals = { p: Math.round(por100.p * f), c: Math.round(por100.c * f), g: Math.round(por100.g * f), k: Math.round(por100.k * f) };
    dia.addExtra(comidaId + "::extra::foto::" + nombre + Date.now(), `${nombre} (${detalle || gramos + "g"})`, vals);
    guardarCustom(nombre, { ...por100, ...(porcion ? { porcion } : {}) });
    setCustom(leerCustom());
    setNuevo(false);
  }

  /** Producto de "⭐ Mis productos": se agrega sin volver a guardarlo. */
  function agregarGuardado({ nombre, gramos, por100, detalle }) {
    const f = gramos / 100;
    const vals = { p: Math.round(por100.p * f), c: Math.round(por100.c * f), g: Math.round(por100.g * f), k: Math.round(por100.k * f) };
    dia.addExtra(comidaId + "::extra::mio::" + nombre + Date.now(), `${nombre} (${detalle})`, vals);
  }

  const macrosOk = form.p !== "" || form.c !== "" || form.g !== "";

  return (
    <div>
      {custom.length > 0 && (
        <MisProductos items={custom} onAgregar={agregarGuardado}
          onBorrar={(n) => { borrarCustom(n); setCustom(leerCustom()); }} />
      )}
      {custom.length > 0 && <div className="caps mb-6">O agregá otra cosa</div>}
      <TabsCategoria activa={nuevo ? null : catTab} onChange={(k) => { setCatTab(k); setNuevo(false); }}>
        <button className="tab-libre" aria-pressed={nuevo} onClick={() => setNuevo(!nuevo)}>➕ Nuevo producto</button>
      </TabsCategoria>

      {nuevo && (
        <div className="mb-8">
          <Segmentado ariaLabel="Cómo agregar el producto nuevo" valor={modoNuevo} onChange={setModoNuevo}
            opciones={[{ key: "nombre", label: "🔍 Por nombre" }, { key: "foto", label: "📷 Con la etiqueta" }]} />
        </div>
      )}

      {foto ? (
        <FotoEtiqueta onAgregar={agregarDesdeFoto} />
      ) : libre ? (
        <div className="box">
          <div className="caps mb-8" style={{ color: "var(--blue)" }}>Producto nuevo · se guarda en ⭐ Mis productos</div>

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
                <div className="tile-title mb-4">{ing.emoji} {ing.label}{ing.favorita && <span className="rec-tag"> ⭐ favorita</span>}</div>
                <div className="mb-4">
                  <InputCantidad
                    value={cants[ing.label] ?? cantDefecto(ing)} unidad={ing.porUnidad ? (ing.nombreUnidad || "und") : "g"}
                    min={ing.nombreUnidad ? 0.5 : ing.porUnidad ? 1 : 10} step={ing.nombreUnidad ? 0.5 : undefined} ariaLabel={"Cantidad de " + ing.label}
                    onChange={(v) => setCants((p) => ({ ...p, [ing.label]: v }))}
                  />
                </div>
                <div className="tile-sub mb-6">{m.p}g P · {m.k} kcal</div>
                {ing.receta && <div className="t-xs soft mb-6 tile-receta">🧾 {ing.receta}</div>}
                <button className="btn-add" onClick={() => addIng(ing)}>＋ Agregar</button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
