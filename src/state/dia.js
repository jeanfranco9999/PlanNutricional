// Estado del día: qué se marcó, cantidades editadas, extras, plan y actividad.
// Se persiste en localStorage. Los componentes lo leen con useDia().
//
// Formato de claves (todas llevan el plan como prefijo para que marcar algo en
// el plan A no sume en el plan B):
//   fila marcada:  "A:c3-Pollo-plato::Arroz blanco cocido"
//   extra:         "A:c3-Pollo::extra::Palta"
//   cantidad:      "A:c3-Pollo-plato__Arroz blanco cocido"
import { useState, useEffect, useCallback, createContext, useContext, useMemo } from "../lib/react.js";
import { lsGet, lsSet } from "../lib/storage.js";
import { sumar } from "../lib/macros.js";
import { LS_KEY, VERSION, migrar } from "./migracion.js";


export const DayCtx = createContext(null);
/** Hook para leer el estado del día desde cualquier componente. */
export const useDia = () => useContext(DayCtx);

const quitar = (obj, key) => { const n = { ...obj }; delete n[key]; return n; };

export function useDiaState() {
  const [inicial] = useState(() => migrar(lsGet(LS_KEY, null)));
  const [modo, setModo] = useState(inicial.modo || "A");
  const [act, setAct] = useState(inicial.act || "gym");
  const [checked, setChecked] = useState(inicial.checked || {});
  const [macros, setMacros] = useState(inicial.macros || {});
  const [extras, setExtras] = useState(inicial.extras || []);
  const [cantidades, setCantidades] = useState(inicial.cantidades || {});

  useEffect(() => {
    lsSet(LS_KEY, { version: VERSION, modo, act, checked, macros, extras, cantidades });
  }, [modo, act, checked, macros, extras, cantidades]);

  /** Marca/desmarca una fila guardando sus macros en ese momento. */
  const toggle = useCallback((key, vals) => {
    setChecked((prev) => (prev[key] ? quitar(prev, key) : { ...prev, [key]: true }));
    setMacros((prev) => (prev[key] ? quitar(prev, key) : { ...prev, [key]: vals }));
  }, []);

  /** Actualiza los macros de una fila ya marcada (cuando cambia la cantidad). */
  const updateMacro = useCallback((key, vals) => setMacros((prev) => ({ ...prev, [key]: vals })), []);

  const setCantidad = useCallback((key, valor) => setCantidades((prev) => ({ ...prev, [key]: valor })), []);

  const addExtra = useCallback((key, nombre, vals) => {
    setExtras((prev) => (prev.some((e) => e.key === key) ? prev : [...prev, { key, nombre, vals }]));
    setMacros((prev) => ({ ...prev, [key]: vals }));
    setChecked((prev) => ({ ...prev, [key]: true }));
  }, []);

  const removeExtra = useCallback((key) => {
    setExtras((prev) => prev.filter((e) => e.key !== key));
    setMacros((prev) => quitar(prev, key));
    setChecked((prev) => quitar(prev, key));
  }, []);

  const reset = useCallback(() => {
    setChecked({}); setMacros({}); setExtras([]); setCantidades({});
  }, []);

  // Solo cuenta lo marcado en el plan activo.
  const prefijo = modo + ":";
  const consumed = useMemo(
    () => sumar(Object.entries(macros).filter(([k]) => k.startsWith(prefijo)).map(([, m]) => m)),
    [macros, prefijo],
  );
  const comidasConMarcas = useMemo(() => {
    const nums = new Set();
    Object.keys(checked).forEach((k) => {
      const m = k.match(/^([AB]):[cd](\d+)/);
      if (m && m[1] === modo) nums.add(m[2]);
    });
    return nums.size;
  }, [checked, modo]);

  return {
    modo, setModo, act, setAct,
    checked, macros, extras, cantidades,
    toggle, updateMacro, setCantidad, addExtra, removeExtra, reset,
    consumed, comidasConMarcas,
  };
}
