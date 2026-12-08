// Reglas de oro del plan (se muestran en Ajustes).
import { REGLAS_DE_ORO } from "../data/planes.js";

export function ReglasDeOro() {
  return (
    <section className="panel" style={{ marginTop: 14, padding: 14 }}>
      <h2 className="panel-title">REGLAS DE ORO 💪</h2>
      <ul className="rules">
        {REGLAS_DE_ORO.map((t) => <li key={t}>{t}</li>)}
      </ul>
    </section>
  );
}
