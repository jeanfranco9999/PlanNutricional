// "Agregá lo que comiste de más": suma al tracker ingredientes del catálogo o uno libre.
import { useState, useRef, useEffect } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { porCantidad } from "../lib/macros.js";
import { nombreExtra, normalizar } from "../lib/texto.js";
import { CATALOGO_BASE, CATEGORIAS } from "../data/catalogo.js";
import { listaUnificada } from "../lib/buscador.js";
import { useDia } from "../state/dia.jsx";
import { lsGet, lsSet } from "../lib/storage.js";
import { Desplegable, Segmentado } from "./ui.jsx";
import { FotoEtiqueta } from "./FotoEtiqueta.jsx";
import { TextoVoz } from "./TextoVoz.jsx";
import { Producto } from "./Producto.jsx";
import { ListaCombos, useCombos } from "./MisCombos.jsx";
import { TilesBebida } from "./TilesBebida.jsx";

const FORM_VACIO = { nombre: "", p: "", c: "", g: "", k: "", gr: "100" };
const CAMPOS_LIBRE = [["Prot g", "p"], ["Carb g", "c"], ["Grasa g", "g"], ["Kcal", "k"]];
const LIMITE_LISTA = 12; // filas visibles de la lista unificada antes de "Ver todos"
const LS_CUSTOM = "plannut_ingredientes_custom";

/** Lee los ingredientes guardados por el usuario. */
function leerCustom() { return lsGet(LS_CUSTOM, []); }

/** Borra un ingrediente guardado por nombre. */
function marcarLiquidoCustom(nombre, ml) {
  lsSet(LS_CUSTOM, leerCustom().map((x) => (x.nombre.toLowerCase() === nombre.toLowerCase() ? { ...x, ml } : x)));
}

function borrarCustom(nombre) {
  lsSet(LS_CUSTOM, leerCustom().filter((x) => x.nombre.toLowerCase() !== nombre.toLowerCase()));
}

/** Guarda un ingrediente personalizado (macros por 100g). Evita duplicados por nombre. */
function guardarCustom(nombre, por100) {
  const prev = leerCustom().filter((x) => x.nombre.toLowerCase() !== nombre.toLowerCase());
  lsSet(LS_CUSTOM, [{ nombre, ...por100 }, ...prev].slice(0, 50));
}

/** Busca en el catálogo base local por nombre o alias (sin mayúsculas ni tildes). Primero los que empiezan con lo escrito. */
function buscarLocal(query) {
  const q = normalizar(query).trim();
  const nombres = (x) => [x.nombre, ...(x.alias || [])].map(normalizar);
  const empieza = (x) => nombres(x).some((n) => n.split(/\s+/).some((w) => w.startsWith(q)));
  return CATALOGO_BASE.filter((x) => nombres(x).some((n) => n.includes(q)))
    .sort((a, b) => Number(empieza(b)) - Number(empieza(a)));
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
  const [filtro, setFiltro] = useState("todo");      // "todo" | "mios" | categoría | "bebida"
  const [busqueda, setBusqueda] = useState("");
  const [verTodos, setVerTodos] = useState(false);
  const combos = useCombos();
  const [nuevo, setNuevo] = useState(false);        // pestaña "➕ Nuevo producto"
  const [modoNuevo, setModoNuevo] = useState("nombre"); // "nombre" (buscar/escribir) | "foto" (etiqueta) | "voz" (voz o texto)
  const libre = nuevo && modoNuevo === "nombre", foto = nuevo && modoNuevo === "foto", voz = nuevo && modoNuevo === "voz";
  const [form, setForm] = useState(FORM_VACIO);
  const [custom, setCustom] = useState(() => leerCustom());
  // búsqueda
  const [sugerencias, setSugerencias] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [buscado, setBuscado] = useState(false);
  const timerRef = useRef(null);

  // Recalcula macros al cambiar gramos (si ya hay datos por 100g guardados)
  const macrosPor100 = useRef(null);
  function setGr(gr) {
    const n = Number(gr) || 0;
    setForm((prev) => {
      if (!macrosPor100.current) return { ...prev, gr };
      const f = macrosPor100.current;
      return {
        ...prev, gr,
        p: n > 0 ? String(Math.round((f.p / 100) * n * 10) / 10) : "",
        c: n > 0 ? String(Math.round((f.c / 100) * n * 10) / 10) : "",
        g: n > 0 ? String(Math.round((f.g / 100) * n * 10) / 10) : "",
        k: n > 0 ? String(Math.round((f.k / 100) * n * 10) / 10) : "",
      };
    });
  }

  function elegirSugerencia(s) {
    macrosPor100.current = { p: s.p, c: s.c, g: s.g, k: s.k };
    const gr = Number(form.gr) || 100;
    setForm({
      nombre: s.nombre,
      gr: String(gr),
      p: String(Math.round((s.p / 100) * gr * 10) / 10),
      c: String(Math.round((s.c / 100) * gr * 10) / 10),
      g: String(Math.round((s.g / 100) * gr * 10) / 10),
      k: String(Math.round((s.k / 100) * gr * 10) / 10),
    });
    setSugerencias([]);
  }

  /** Cambiar el nombre NO borra lo que ya completaste: podés elegir un producto parecido y renombrarlo a mano. */
  function onNombreChange(val) {
    setForm((p) => ({ ...p, nombre: val }));
    setBuscado(false);
    clearTimeout(timerRef.current);

    const q = normalizar(val).trim();
    if (q.length < 1) { setSugerencias([]); return; }

    // Sugerencias locales inmediatas: guardados ⭐ primero, luego catálogo base
    const guardados = custom
      .filter((x) => normalizar(x.nombre).includes(q))
      .slice(0, 3)
      .map((x) => ({ ...x, esLocal: true }));
    const nombresGuardados = new Set(guardados.map((x) => x.nombre.toLowerCase()));
    const delCatalogo = buscarLocal(q)
      .filter((x) => !nombresGuardados.has(x.nombre.toLowerCase()))
      .slice(0, 4);
    const locales = [...guardados, ...delCatalogo];
    setSugerencias(locales);

    // Open Food Facts solo trae productos envasados (a veces de otros países): si ya hay coincidencias
    // propias no se consulta solo; queda el botón "🌐 Buscar también en internet".
    if (val.trim().length < 3 || locales.length > 0) return;
    timerRef.current = setTimeout(() => consultarOFF(val, locales), 600);
  }

  async function consultarOFF(val, locales) {
    setBuscando(true);
    const res = await buscarOFF(val).catch(() => []);
    const nombresLocal = new Set(locales.map((x) => x.nombre.toLowerCase()));
    const remotos = res.filter((x) => !nombresLocal.has(x.nombre.toLowerCase())).map((x) => ({ ...x, remoto: true }));
    setSugerencias([...locales, ...remotos]);
    setBuscado(true);
    setBuscando(false);
  }

  // Limpiar timer al desmontar
  useEffect(() => () => clearTimeout(timerRef.current), []);

  /** Alimento de la lista unificada: ⭐ míos y catálogo comparten la misma fila. */
  function agregarItem(p) {
    if (p.item.origen === "mio") return agregarGuardado(p);
    const gramos = Math.round(p.gramos);
    const nombre = p.item.nombre + (p.unidad === "pieza" ? ` (${Number(p.cuanto) || 0} und)` : p.unidad === "ml" ? ` (${gramos}ml)` : ` (${gramos}g)`);
    dia.addExtra(comidaId + "::extra::" + p.item.nombre, nombre, porCantidad(p.por100, gramos));
  }

  function addLibre() {
    if (!form.nombre.trim()) return;
    const gr = Number(form.gr) || 100;
    const vals = { p: Number(form.p) || 0, c: Number(form.c) || 0, g: Number(form.g) || 0, k: Number(form.k) || 0 };
    dia.addExtra(comidaId + "::extra::libre::" + form.nombre.trim(), `${form.nombre} (${gr}g)`, vals);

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
    dia.addExtra(comidaId + "::extra::foto::" + nombre, `${nombre} (${detalle || gramos + "g"})`, vals);
    guardarCustom(nombre, { ...por100, ...(porcion ? { porcion } : {}) });
    setCustom(leerCustom());
    setNuevo(false);
  }

  /** Producto de "⭐ Mis productos": se agrega sin volver a guardarlo. */
  function agregarGuardado({ nombre, gramos, por100, detalle }) {
    const f = gramos / 100;
    const vals = { p: Math.round(por100.p * f), c: Math.round(por100.c * f), g: Math.round(por100.g * f), k: Math.round(por100.k * f) };
    dia.addExtra(comidaId + "::extra::mio::" + nombre, `${nombre} (${detalle})`, vals);
  }

  /** Alimentos dictados/escritos ya revisados: misma clave que el catálogo, así que repetirlos suma. */
  function agregarVarios(items) {
    for (const it of items) dia.addExtra(comidaId + "::extra::" + it.ref.nombre, nombreExtra(it), it.vals);
  }

  const macrosOk = form.p !== "" || form.c !== "" || form.g !== "";

  return (
    <div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={!nuevo && filtro === "todo"} onClick={() => { setFiltro("todo"); setNuevo(false); setVerTodos(false); }}>Todo</button>
        {combos.length > 0 && (
          <button role="tab" aria-selected={!nuevo && filtro === "combos"} onClick={() => { setFiltro("combos"); setNuevo(false); }}>⭐ Combos</button>
        )}
        {custom.length > 0 && (
          <button role="tab" aria-selected={!nuevo && filtro === "mios"} onClick={() => { setFiltro("mios"); setNuevo(false); setVerTodos(false); }}>⭐ Míos</button>
        )}
        {CATEGORIAS.map((cat) => (
          <button key={cat.key} role="tab" aria-selected={!nuevo && filtro === cat.key} onClick={() => { setFiltro(cat.key); setNuevo(false); setVerTodos(false); }}>
            {cat.emoji} {cat.label}
          </button>
        ))}
        <button className="tab-libre" aria-pressed={nuevo} onClick={() => setNuevo(!nuevo)}>➕ Nuevo producto</button>
      </div>

      {nuevo && (
        <div className="mb-8">
          <Segmentado ariaLabel="Cómo agregar el producto nuevo" valor={modoNuevo} onChange={setModoNuevo}
            opciones={[{ key: "nombre", label: "🔍 Nombre" }, { key: "foto", label: "📷 Etiqueta" }, { key: "voz", label: "🎙️ Voz o texto" }]} />
        </div>
      )}

      {voz ? (
        <TextoVoz custom={custom} onAgregar={agregarVarios} />
      ) : foto ? (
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
            {!buscando && !buscado && form.nombre.trim().length >= 3 && sugerencias.length > 0 && !sugerencias.some((x) => x.remoto) && (
              <button className="btn-link" style={{ marginTop: 4 }} onClick={() => consultarOFF(form.nombre, sugerencias.filter((x) => !x.remoto))}>
                🌐 Buscar también en internet (productos envasados)
              </button>
            )}
            {!buscando && buscado && sugerencias.length === 0 && (
              <div className="t-xs muted" style={{ marginTop: 4 }}>Sin resultados — completá los macros manualmente.</div>
            )}
            {sugerencias.length > 0 && (
              <div className="off-sugerencias">
                <button className="off-sug-item" onClick={() => setSugerencias([])}>
                  <span className="t-sm" style={{ color: "var(--blue)" }}>✎ Ninguno: escribo los valores yo</span>
                </button>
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
      ) : filtro === "combos" && combos.length > 0 ? (
        <ListaCombos comidaId={comidaId} />
      ) : filtro === "bebida" && !busqueda.trim() ? (
        <>
          <Buscador valor={busqueda} onChange={setBusqueda} />
          <TilesBebida comidaId={comidaId} />
        </>
      ) : (
        <ListaAlimentos custom={custom} filtro={filtro} busqueda={busqueda} onBusqueda={setBusqueda}
          verTodos={verTodos} onVerTodos={() => setVerTodos(true)}
          onAgregar={agregarItem} onBorrar={(n) => { borrarCustom(n); setCustom(leerCustom()); }}
          onLiquido={(n, ml) => { marcarLiquidoCustom(n, ml); setCustom(leerCustom()); }} />
      )}
    </div>
  );
}

function Buscador({ valor, onChange }) {
  return (
    <input className="text-input mb-6" placeholder="Buscar alimento… (ej. huevo, papaya, rapiditas)" value={valor}
      onChange={(e) => onChange(e.target.value)} aria-label="Buscar alimento" autoComplete="off" />
  );
}

/** Lista única: ⭐ mis productos + catálogo, con buscador y filtros (nada de secciones separadas). */
function ListaAlimentos({ custom, filtro, busqueda, onBusqueda, verTodos, onVerTodos, onAgregar, onBorrar, onLiquido }) {
  const lista = listaUnificada(custom, filtro, busqueda);
  const recortar = !verTodos && !busqueda.trim() && filtro === "todo" && lista.length > LIMITE_LISTA;
  const visibles = recortar ? lista.slice(0, LIMITE_LISTA) : lista;
  return (
    <div>
      <Buscador valor={busqueda} onChange={onBusqueda} />
      {visibles.map((it) => <Producto key={it.origen + it.nombre + (it.ml ?? "")} it={it} onAgregar={onAgregar} onBorrar={onBorrar} onLiquido={onLiquido} />)}
      {recortar && <button className="btn-link" onClick={onVerTodos}>Ver los {lista.length - LIMITE_LISTA} restantes</button>}
      {!lista.length && <div className="empty">No hay alimentos con “{busqueda}”. Probá con ➕ Nuevo producto.</div>}
    </div>
  );
}
