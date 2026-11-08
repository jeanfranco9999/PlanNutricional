// Metas y perfil efectivos = valores por defecto (src/data/planes.js) + lo que el
// usuario cambió en Ajustes. Puro y testeado.
import { kcalDeMacros } from "./macros.js";

const MACROS = ["p", "c", "g", "k"];

/** Mezcla METAS por defecto con overrides { A: { gym: { p: 180 } } }. Ignora valores no positivos. */
export function metasEfectivas(defecto, overrides = {}) {
  const out = {};
  for (const [plan, porAct] of Object.entries(defecto)) {
    out[plan] = {};
    for (const [act, meta] of Object.entries(porAct)) {
      const o = overrides?.[plan]?.[act] || {};
      out[plan][act] = Object.fromEntries(MACROS.map((k) => [k, Number(o[k]) > 0 ? Number(o[k]) : meta[k]]));
    }
  }
  return out;
}

/** kcal que resultan de los macros de una meta (para avisar si no cuadra con la meta de kcal). */
export function kcalSegunMacros(meta) {
  return kcalDeMacros(meta.p, meta.c, meta.g);
}

/** Proteína por kg de peso corporal, redondeada a 1 decimal. */
export function proteinaPorKg(p, pesoKg) {
  return pesoKg > 0 ? Math.round((p / pesoKg) * 10) / 10 : null;
}

/** Texto de cabecera a partir del perfil. */
export function textoPerfil(perfil) {
  const partes = [];
  if (perfil.altura) partes.push(`${perfil.altura} m`);
  if (perfil.peso) partes.push(`${perfil.peso} kg`);
  if (perfil.diasGym) partes.push(`${perfil.diasGym} días gym`);
  if (perfil.entreno) partes.push(perfil.entreno);
  return partes.join(" · ");
}
