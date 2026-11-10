// Estado de la app: tracking del día, plan/actividad, historial y ajustes.
// Se persiste en localStorage. Los componentes lo leen con useDia().
//
// Formato de claves (todas llevan el plan como prefijo para no mezclar planes):
//   fila marcada:  "A:c3-Pollo-plato::Arroz blanco cocido"
//   extra:         "A:c3-Pollo::extra::Palta"
//   cantidad:      "A:c3-Pollo-plato__Arroz blanco cocido"
import { useState, useEffect, useCallback, createContext, useContext, useMemo } from "react";
import { lsGet, lsSet } from "../lib/storage.js";
import { fechaISO } from "../lib/fechas.js";
import { metasEfectivas, textoPerfil } from "../lib/metas.js";
import { METAS, PERFIL_DEFECTO } from "../data/planes.js";
import { LS_KEY, VERSION, DIA_VACIO, migrar, cerrarDiaSiCambio, consumidoDelPlan } from "./migracion.js";

export const DayCtx = createContext(null);
/** Hook para leer el estado desde cualquier componente. */
export const useDia = () => useContext(DayCtx);

const quitar = (obj, key) => { const n = { ...obj }; delete n[key]; return n; };

function estadoInicial() {
  const hoy = fechaISO();
  const base = migrar(lsGet(LS_KEY, null), hoy) || {
    version: VERSION, fecha: hoy, modo: "A", act: "gym", ...DIA_VACIO, historial: [], config: { perfil: {}, metas: {} },
  };
  const metas = metasEfectivas(METAS, base.config?.metas);
  return cerrarDiaSiCambio(base, hoy, (m, a) => metas[m][a]);
}

export function useDiaState() {
  const [estado, setEstado] = useState(estadoInicial);
  const { modo, act, checked, macros, extras, cantidades, historial, config } = estado;

  useEffect(() => { lsSet(LS_KEY, estado); }, [estado]);

  const metas = useMemo(() => metasEfectivas(METAS, config.metas), [config.metas]);
  const perfil = useMemo(() => ({ ...PERFIL_DEFECTO, ...config.perfil }), [config.perfil]);

  // Cambio de día con la app abierta (pasada la medianoche o al volver a la pestaña).
  useEffect(() => {
    const revisar = () => setEstado((e) => {
      const m = metasEfectivas(METAS, e.config.metas);
      return cerrarDiaSiCambio(e, fechaISO(), (pl, a) => m[pl][a]);
    });
    const id = setInterval(revisar, 60_000);
    document.addEventListener("visibilitychange", revisar);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", revisar); };
  }, []);

  const set = useCallback((cambio) => setEstado((e) => ({ ...e, ...(typeof cambio === "function" ? cambio(e) : cambio) })), []);

  const acciones = useMemo(() => ({
    setModo: (modo) => set({ modo }),
    setAct: (act) => set({ act }),
    /** Marca/desmarca una fila guardando sus macros en ese momento. */
    toggle: (key, vals) => set((e) => e.checked[key]
      ? { checked: quitar(e.checked, key), macros: quitar(e.macros, key) }
      : { checked: { ...e.checked, [key]: true }, macros: { ...e.macros, [key]: vals } }),
    /** Actualiza los macros de una fila ya marcada (cuando cambia la cantidad). */
    updateMacro: (key, vals) => set((e) => ({ macros: { ...e.macros, [key]: vals } })),
    setCantidad: (key, valor) => set((e) => ({ cantidades: { ...e.cantidades, [key]: valor } })),
    addExtra: (key, nombre, vals) => set((e) => ({
      extras: e.extras.some((x) => x.key === key) ? e.extras : [...e.extras, { key, nombre, vals }],
      macros: { ...e.macros, [key]: vals }, checked: { ...e.checked, [key]: true },
    })),
    removeExtra: (key) => set((e) => ({
      extras: e.extras.filter((x) => x.key !== key), macros: quitar(e.macros, key), checked: quitar(e.checked, key),
    })),
    /** Vacía el día actual sin guardarlo en el historial. */
    reset: () => set({ ...DIA_VACIO }),
    borrarHistorial: () => set({ historial: [] }),
    setPerfil: (campo, valor) => set((e) => ({ config: { ...e.config, perfil: { ...e.config.perfil, [campo]: valor } } })),
    setMeta: (plan, act, macro, valor) => set((e) => {
      const ms = e.config.metas || {};
      return { config: { ...e.config, metas: { ...ms, [plan]: { ...ms[plan], [act]: { ...ms[plan]?.[act], [macro]: valor } } } } };
    }),
    restaurarAjustes: () => set((e) => ({ config: { ...e.config, perfil: {}, metas: {} } })),
  }), [set]);

  const consumed = useMemo(() => consumidoDelPlan(macros, modo), [macros, modo]);
  const comidasConMarcas = useMemo(() => {
    const nums = new Set();
    Object.keys(checked).forEach((k) => {
      const m = k.match(/^([AB]):[cd](\d+)/);
      if (m && m[1] === modo) nums.add(m[2]);
    });
    return nums.size;
  }, [checked, modo]);

  return {
    ...acciones,
    modo, act, checked, macros, extras, cantidades, historial, config,
    metas, meta: metas[modo][act], perfil, perfilTexto: textoPerfil(perfil),
    consumed, comidasConMarcas,
  };
}
