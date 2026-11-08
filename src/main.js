// Punto de entrada: monta la app en #root.
import { h, ReactDOM } from "./lib/react.js";
import { App } from "./app.js";

ReactDOM.createRoot(document.getElementById("root")).render(h(App));
