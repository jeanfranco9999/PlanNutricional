// Componente raíz: enrutado por hash (#/, #/comida/2, #/progreso, #/ajustes) para que el
// botón "atrás" del celular funcione, y contexto con el estado + datos del plan.
import { useState, useEffect, useCallback } from "react";
import { PLANES } from "./data/planes.js";
import { indiceComidaActual, minutosDe } from "./lib/comidas.js";
import { DayCtx, useDiaState } from "./state/dia.jsx";
import { Inicio } from "./components/Inicio.jsx";
import { VistaComida } from "./components/VistaComida.jsx";
import { Progreso, PaginaAjustes } from "./components/Paginas.jsx";

const rutaActual = () => (window.location.hash.replace(/^#/, "") || "/");

function useRuta() {
  const [ruta, setRuta] = useState(rutaActual);
  useEffect(() => {
    const on = () => { setRuta(rutaActual()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const ir = useCallback((r) => { if (rutaActual() !== r) window.location.hash = r; }, []);
  return [ruta, ir];
}

/** Minutos del día, actualizados cada minuto (para saber qué comida toca). */
function useMinutos() {
  const [m, setM] = useState(minutosDe);
  useEffect(() => { const id = setInterval(() => setM(minutosDe()), 60_000); return () => clearInterval(id); }, []);
  return m;
}

export function App() {
  const dia = useDiaState();
  const [ruta, ir] = useRuta();
  const plan = PLANES[dia.modo];
  const actualIdx = indiceComidaActual(plan.comidas, useMinutos());
  const valor = { ...dia, plan, actualIdx };

  const comida = ruta.match(/^\/comida\/(\d+)$/);
  let pantalla;
  if (comida) pantalla = <VistaComida key={dia.fechaVista + comida[1]} idx={Number(comida[1])} ir={ir} />;
  else if (ruta === "/progreso") pantalla = <Progreso ir={ir} />;
  else if (ruta === "/ajustes") pantalla = <PaginaAjustes ir={ir} />;
  else pantalla = <Inicio ir={ir} />;

  return <DayCtx.Provider value={valor}>{pantalla}</DayCtx.Provider>;
}
