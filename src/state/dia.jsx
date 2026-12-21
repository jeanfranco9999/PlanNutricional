// Estado de la app: registro por día (hoy y días anteriores), plan/actividad, "Mis platos",
// historial y ajustes. Se persiste en localStorage. Los componentes lo leen con useDia().
//
// Todas las acciones de registro actúan sobre el DÍA QUE SE ESTÁ VIENDO (fechaVista),
// que puede ser hoy o un día anterior (ver aplicarEnDia en migracion.js).
//
// Formato de claves (todas llevan el plan como prefijo para no mezclar planes):
//   fila marcada:  "A:c3-Pollo-plato::Arroz blanco cocido"
//   extra:         "A:c3::extra::Palta"            (por comida, no por opción)
//   cantidad:      "A:c3-Pollo-plato__Arroz blanco cocido"
import { agregarOSumar } from "../lib/extras.js";
import { ajustarMetas } from "../lib/peso.js";
import { useState, useEffect, useCallback, createContext, useContext, useMemo } from "react";
import { lsGet, lsSet } from "../lib/storage.js";
import { fechaISO } from "../lib/fechas.js";
import { metasEfectivas, textoPerfil } from "../lib/metas.js";
import { METAS, PERFIL_DEFECTO, PLANES } from "../data/planes.js";
import { cambiarHorario, cambiarActividad } from "../lib/horario.js";
import {
  LS_KEY, VERSION, DIA_VACIO, migrar, cerrarDiaSiCambio, consumidoDelPlan,
  registroDelDia, aplicarEnDia, soloResumen,
} from "./migracion.js";

export const DayCtx = createContext(null);
/** Hook para leer el estado desde cualquier componente. */
export const useDia = () => useContext(DayCtx);

const quitar = (obj, key) => { const n = { ...obj }; delete n[key]; return n; };
const metaDeEstado = (e) => { const m = metasEfectivas(METAS, e.config?.metas); return (pl, a) => m[pl][a]; };

function estadoInicial() {
  const hoy = fechaISO();
  const base = migrar(lsGet(LS_KEY, null), hoy) || {
    version: VERSION, fecha: hoy, modo: "A", act: "gym", ...DIA_VACIO,
    dias: {}, historial: [], misPlatos: {}, pesos: {}, config: { perfil: {}, metas: {} },
  };
  return cerrarDiaSiCambio(base, hoy, metaDeEstado(base));
}

export function useDiaState() {
  const [estado, setEstado] = useState(estadoInicial);
  const [fechaVista, setFechaVista] = useState(() => estado.fecha);
  const { historial, config, misPlatos = {}, pesos = {} } = estado;

  useEffect(() => { lsSet(LS_KEY, estado); }, [estado]);

  const metas = useMemo(() => metasEfectivas(METAS, config.metas), [config.metas]);
  const perfil = useMemo(() => ({ ...PERFIL_DEFECTO, ...config.perfil }), [config.perfil]);

  // Cambio de día con la app abierta (pasada la medianoche o al volver a la pestaña).
  useEffect(() => {
    const revisar = () => setEstado((e) => {
      const n = cerrarDiaSiCambio(e, fechaISO(), metaDeEstado(e));
      if (n !== e) setFechaVista((f) => (f === e.fecha ? n.fecha : f)); // si mirabas "hoy", seguís en hoy
      return n;
    });
    const id = setInterval(revisar, 60_000);
    document.addEventListener("visibilitychange", revisar);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", revisar); };
  }, []);

  const set = useCallback((cambio) => setEstado((e) => ({ ...e, ...(typeof cambio === "function" ? cambio(e) : cambio) })), []);
  /** Cambia el registro del día que se está viendo. */
  const setDia = useCallback((cambio) => setEstado((e) => aplicarEnDia(e, fechaVista, cambio, metaDeEstado(e))), [fechaVista]);

  const acciones = useMemo(() => ({
    setFechaVista,
    /** Cambia Día normal ↔ tardío pasando lo registrado a las comidas equivalentes del otro plan. */
    setModo: (modo) => setEstado((e) => aplicarEnDia(e, fechaVista,
      (d) => cambiarHorario(d, PLANES[d.modo], PLANES[modo], e.misPlatos), metaDeEstado(e))),
    /** Cambia gym ↔ descanso manteniendo la cantidad que comiste en lo ya marcado. */
    setAct: (act) => setEstado((e) => aplicarEnDia(e, fechaVista,
      (d) => cambiarActividad(d, PLANES[d.modo]?.comidas || [], e.misPlatos, act), metaDeEstado(e))),
    /** Marca/desmarca una fila guardando sus macros en ese momento. */
    toggle: (key, vals) => setDia((d) => d.checked[key]
      ? { checked: quitar(d.checked, key), macros: quitar(d.macros, key) }
      : { checked: { ...d.checked, [key]: true }, macros: { ...d.macros, [key]: vals } }),
    /** Marca o desmarca varias filas a la vez. lista = [{ key, vals }] */
    setMarcas: (lista, on) => setDia((d) => {
      const checked = { ...d.checked }, macros = { ...d.macros };
      for (const { key, vals } of lista) {
        if (on) { checked[key] = true; macros[key] = vals; } else { delete checked[key]; delete macros[key]; }
      }
      return { checked, macros };
    }),
    /** Actualiza los macros de una fila ya marcada (cuando cambia la cantidad). */
    updateMacro: (key, vals) => setDia((d) => ({ macros: { ...d.macros, [key]: vals } })),
    setCantidad: (key, valor) => setDia((d) => ({ cantidades: { ...d.cantidades, [key]: valor } })),
    /** Agrega un extra; si ya existe (misma clave) suma la cantidad y los macros. */
    addExtra: (key, nombre, vals) => setDia((d) => {
      const r = agregarOSumar(d.extras, key, nombre, vals);
      return { extras: r.extras, macros: { ...d.macros, [key]: r.vals }, checked: { ...d.checked, [key]: true } };
    }),
    /** Cambia cantidad/unidad de un extra ya agregado (reemplaza su nombre y macros; mantiene la clave). */
    editarExtra: (key, nombre, vals) => setDia((d) => ({
      extras: d.extras.map((x) => (x.key === key ? { ...x, nombre, vals } : x)),
      macros: { ...d.macros, [key]: vals },
    })),
    removeExtra: (key) => setDia((d) => ({
      extras: d.extras.filter((x) => x.key !== key), macros: quitar(d.macros, key), checked: quitar(d.checked, key),
    })),
    /** Opciones elegidas en una comida (labels). */
    setEleccion: (id, labels) => setDia((d) => ({ eleccion: { ...d.eleccion, [id]: labels } })),
    /** Cierra ("Listo") o reabre una comida. */
    setHecha: (id, on) => setDia((d) => ({ hechas: on ? { ...d.hechas, [id]: true } : quitar(d.hechas, id) })),
    /** Vacía el registro del día que se está viendo. */
    reset: () => setDia(() => ({ ...DIA_VACIO })),
    borrarHistorial: () => set({ historial: [], dias: {} }),
    /** Guarda un plato propio para una comida (clave sin plan: "c3", "d1"). */
    guardarPlato: (clave, plato) => set((e) => ({
      misPlatos: { ...e.misPlatos, [clave]: [plato, ...((e.misPlatos || {})[clave] || []).filter((p) => p.label !== plato.label)] },
    })),
    borrarPlato: (clave, id) => set((e) => ({
      misPlatos: { ...e.misPlatos, [clave]: ((e.misPlatos || {})[clave] || []).filter((p) => p.id !== id) },
    })),
    setPerfil: (campo, valor) => set((e) => ({ config: { ...e.config, perfil: { ...e.config.perfil, [campo]: valor } } })),
    setMeta: (plan, act, macro, valor) => set((e) => {
      const ms = e.config.metas || {};
      return { config: { ...e.config, metas: { ...ms, [plan]: { ...ms[plan], [act]: { ...ms[plan]?.[act], [macro]: valor } } } } };
    }),
    restaurarAjustes: () => set((e) => ({ config: { ...e.config, perfil: {}, metas: {}, ajustePeso: undefined } })),
    /** Guarda el peso (kg) de un día; `kg` ya validado. Por defecto, el día que se está viendo. */
    setPeso: (kg, fecha) => set((e) => ({ pesos: { ...(e.pesos || {}), [fecha || fechaVista]: kg } })),
    borrarPeso: (fecha) => set((e) => ({ pesos: quitar(e.pesos || {}, fecha || fechaVista) })),
    /** Aplica el ajuste de kcal sugerido por la tendencia de peso (solo carbos) y recuerda la fecha. */
    aplicarAjustePeso: (deltaKcal) => set((e) => ({
      config: { ...e.config, metas: ajustarMetas(metasEfectivas(METAS, e.config.metas), deltaKcal), ajustePeso: e.fecha },
    })),
    /** Marca una comida como omitida (no la hice hoy) o la reactiva. */
    toggleOmitida: (comidaId) => setDia((d) => {
      const omitidas = new Set(d.omitidas || []);
      if (omitidas.has(comidaId)) omitidas.delete(comidaId); else omitidas.add(comidaId);
      return { omitidas: [...omitidas] };
    }),
  }), [set, setDia, fechaVista]);

  const reg = useMemo(() => registroDelDia(estado, fechaVista), [estado, fechaVista]);
  // Excluir macros de comidas omitidas del total consumido del día
  const consumed = useMemo(() => {
    const omitidas = reg.omitidas || [];
    if (!omitidas.length) return consumidoDelPlan(reg.macros, reg.modo);
    // Filtrar claves que pertenezcan a alguna comida omitida
    const macrosFiltrados = Object.fromEntries(
      Object.entries(reg.macros || {}).filter(([k]) =>
        !omitidas.some((id) => k.startsWith(id + "-") || k.startsWith(id + "::"))
      )
    );
    return consumidoDelPlan(macrosFiltrados, reg.modo);
  }, [reg]);

  return {
    ...acciones,
    hoy: estado.fecha, fechaVista, esHoy: fechaVista === estado.fecha,
    soloResumen: soloResumen(estado, fechaVista),
    resumenVista: historial.find((h) => h.fecha === fechaVista) || null,
    ...reg, // modo, act, checked, macros, extras, cantidades, eleccion, hechas, omitidas del día visto
    historial, config, misPlatos, pesos, dias: estado.dias || {},
    metas, meta: metas[reg.modo][reg.act], perfil, perfilTexto: textoPerfil(perfil),
    consumed,
  };
}
