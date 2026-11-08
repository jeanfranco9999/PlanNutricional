// Punto de entrada: estilos, montaje de la app y registro del service worker (PWA).
import { createRoot } from "react-dom/client";
import { App } from "./app.jsx";
import "../styles.css";

createRoot(document.getElementById("root")).render(<App />);

// Solo en producción y servido por HTTP(S); el build de un solo archivo no usa PWA.
if (import.meta.env.PROD && !__SINGLE_FILE__ && "serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => { /* sin offline: la app funciona igual */ });
  });
}
