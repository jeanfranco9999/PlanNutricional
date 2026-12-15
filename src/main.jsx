// Punto de entrada: estilos, montaje de la app y registro del service worker (PWA).
import { createRoot } from "react-dom/client";
import { App } from "./app.jsx";
import "../styles.css";
import { lsGet, lsSet } from "./lib/storage.js";
import { sembrarProductos } from "./lib/respaldo.js";
import { PRODUCTOS_INICIALES } from "./data/productosIniciales.js";

// Primera vez en este dispositivo: deja listos los ⭐ productos propios (una sola vez).
{
  const r = sembrarProductos(lsGet("plannut_ingredientes_custom", []), PRODUCTOS_INICIALES, lsGet("plannut_semilla_productos", false));
  if (r.sembrado) { lsSet("plannut_ingredientes_custom", r.productos); lsSet("plannut_semilla_productos", true); }
}

createRoot(document.getElementById("root")).render(<App />);

// Solo en producción y servido por HTTP(S); el build de un solo archivo no usa PWA.
if (import.meta.env.PROD && !__SINGLE_FILE__ && "serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => { /* sin offline: la app funciona igual */ });
  });
}
