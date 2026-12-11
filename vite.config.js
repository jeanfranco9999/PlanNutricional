import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { execSync } from "node:child_process";

// Sello de versión (commit corto + fecha) para verificar qué versión corre en el dispositivo.
const commit = (process.env.COMMIT_REF || (() => { try { return execSync("git rev-parse HEAD").toString(); } catch { return "dev"; } })()).slice(0, 7);
const BUILD = `${commit} · ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`;

// `npm run build`         → dist/        (sitio normal + PWA, para GitHub Pages)
// `npm run build:single`  → dist-single/ (un solo index.html que abre con doble clic)
export default defineConfig(({ mode }) => {
  const single = mode === "single";
  return {
    base: "./", // rutas relativas: funciona en /PlanNutricional/ de GitHub Pages
    plugins: [react(), single && viteSingleFile()].filter(Boolean),
    define: { __SINGLE_FILE__: JSON.stringify(single), __BUILD__: JSON.stringify(BUILD) },
    build: single ? { outDir: "dist-single", copyPublicDir: false } : { outDir: "dist" },
    server: { port: 5173 },
    preview: { port: 4173 },
  };
});
