// Registro por voz o texto: "2 huevos, 200 g de arroz y una palta" → lista para REVISAR → agregar a la comida.
// El parser vive en lib/texto.js. El dictado usa la Web Speech API del navegador (Chrome/Edge, necesita internet).
import { useEffect, useMemo, useRef, useState } from "react";
import { V, A } from "../lib/theme.js";
import { INGREDIENTES_CAT, CATALOGO_BASE } from "../data/catalogo.js";
import { construirDiccionario, interpretarTexto, conCantidad } from "../lib/texto.js";
import { sumar } from "../lib/macros.js";
import { InputCantidad } from "./ui.jsx";

const SR = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
const ERRORES = {
  "not-allowed": "No hay permiso para usar el micrófono. Activalo en los permisos del sitio y probá de nuevo.",
  "service-not-allowed": "El navegador no deja usar el dictado. Escribí lo que comiste.",
  "no-speech": "No escuché nada. Tocá 🎙️ y hablá de nuevo.",
  "audio-capture": "No encuentro el micrófono.",
  network: "El dictado necesita internet. Podés escribir lo que comiste.",
};

/** Dictado: devuelve { escuchando, error, iniciar, parar }. `onTexto(t)` en vivo y `onFin()` al terminar. */
function useDictado(onTexto, onFin) {
  const rec = useRef(null);
  const cb = useRef({ onTexto, onFin });
  cb.current = { onTexto, onFin };
  const [escuchando, setEscuchando] = useState(false);
  const [error, setError] = useState("");

  const iniciar = () => {
    if (!SR) return;
    setError("");
    const r = new SR();
    r.lang = "es-PE"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    r.onresult = (e) => cb.current.onTexto(Array.from(e.results).map((x) => x[0].transcript).join(" "));
    r.onerror = (e) => setError(ERRORES[e.error] || `No pude escuchar (${e.error}). Escribí lo que comiste.`);
    r.onend = () => { setEscuchando(false); cb.current.onFin(); };
    try { r.start(); rec.current = r; setEscuchando(true); } catch { setError("No pude iniciar el micrófono."); }
  };
  useEffect(() => () => { try { rec.current?.abort(); } catch { /* ya cerrado */ } }, []);
  return { escuchando, error, iniciar, parar: () => rec.current?.stop(), disponible: !!SR };
}

export function TextoVoz({ custom, onAgregar }) {
  const dic = useMemo(() => construirDiccionario({ plan: INGREDIENTES_CAT, base: CATALOGO_BASE, custom }), [custom]);
  const [texto, setTexto] = useState("");
  const [items, setItems] = useState(null);
  const [hecho, setHecho] = useState(0);
  const textoRef = useRef("");
  textoRef.current = texto;

  const interpretar = (t = textoRef.current) => { setHecho(0); setItems(interpretarTexto(t, dic)); };
  const voz = useDictado((t) => setTexto(t), () => { if (textoRef.current.trim()) interpretar(); });

  const validos = (items || []).filter((i) => i.ref && i.cant > 0);
  const total = sumar(validos.map((i) => i.vals));
  const cambiar = (id, v) => setItems((l) => l.map((i) => (i.id === id ? { ...conCantidad(i, v), txt: v } : i)));
  const quitar = (id) => setItems((l) => l.filter((i) => i.id !== id));
  const agregar = () => { onAgregar(validos); setHecho(validos.length); setItems(null); setTexto(""); };

  return (
    <div className="box">
      <div className="caps mb-8" style={{ color: "var(--blue)" }}>Contá lo que comiste · lo revisás antes de agregar</div>
      <textarea
        className="text-input voz-texto" rows={2} value={texto} aria-label="Lo que comiste"
        placeholder="ej. 2 huevos, 200 g de arroz y una palta"
        onChange={(e) => { setTexto(e.target.value); setItems(null); }}
      />
      <div className="voz-botones">
        {voz.disponible && (
          <button type="button" className={"btn-mic" + (voz.escuchando ? " on" : "")}
            onClick={voz.escuchando ? voz.parar : voz.iniciar} aria-pressed={voz.escuchando}>
            {voz.escuchando ? "⏹ Escuchando… tocá para parar" : "🎙️ Dictar"}
          </button>
        )}
        <button type="button" className="btn-primary" disabled={!texto.trim() || voz.escuchando} onClick={() => interpretar()}>Interpretar</button>
      </div>
      {!voz.disponible && <div className="t-xs muted mt-6">Este navegador no tiene dictado por voz: escribí lo que comiste (o usá el micrófono del teclado).</div>}
      {voz.error && <div className="t-xs mt-6" style={{ color: A }}>{voz.error}</div>}
      {hecho > 0 && <div className="t-xs mt-6" style={{ color: V }}>✓ Agregaste {hecho} alimento{hecho > 1 ? "s" : ""}. Los ves en "Lo que llevás".</div>}

      {items && items.length === 0 && <div className="t-xs muted mt-6">No entendí nada. Probá: "2 huevos y 150 g de pollo".</div>}
      {items && items.length > 0 && (
        <div className="voz-lista">
          {items.map((it) => it.ref ? (
            <div key={it.id} className="voz-item">
              <div className="voz-top">
                <span className="t-sm">{it.ref.emoji ? it.ref.emoji + " " : ""}<b>{it.ref.nombre}</b></span>
                <button className="btn-link" onClick={() => quitar(it.id)} aria-label={`Quitar ${it.ref.nombre}`}>✕</button>
              </div>
              <div className="voz-top">
                <InputCantidad value={it.txt ?? it.cant} unidad={it.unidad} min={0} step={it.unidad === "und" ? 1 : 10}
                  ariaLabel={`Cantidad de ${it.ref.nombre}`} onChange={(v) => cambiar(it.id, v)} />
                <span className="t-xs soft">{it.unidad === "und" && it.gramos ? `${it.gramos} g · ` : ""}<b style={{ color: V }}>{it.vals.p}g P</b> · {it.vals.k} kcal</span>
              </div>
              {it.estado === "sin-cantidad" && <div className="voz-flag">No dijiste cantidad: puse {it.unidad === "und" ? "1 unidad" : `${it.cant} ${it.unidad}`}. Corregila.</div>}
              {it.estado === "ok" && it.aprox && <div className="voz-flag">≈ Cantidad estimada con una medida casera: revisala.</div>}
              {it.dudoso && <div className="voz-flag">¿Es este alimento? Entendí "{it.texto}".</div>}
            </div>
          ) : (
            <div key={it.id} className="voz-item voz-miss">
              <div className="t-sm">No encontré «{it.busqueda}»</div>
              <div className="t-xs soft">Agregalo en 🔍 Nombre (o con la etiqueta) y queda guardado para la próxima.</div>
              <button className="btn-link" onClick={() => quitar(it.id)}>Quitar</button>
            </div>
          ))}
          {validos.length > 0 && (
            <>
              <div className="t-xs soft">Total: <b style={{ color: V }}>{Math.round(total.p)}g P</b> · {total.k} kcal</div>
              <button className="btn-primary" onClick={agregar}>＋ Agregar {validos.length} alimento{validos.length > 1 ? "s" : ""}</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
