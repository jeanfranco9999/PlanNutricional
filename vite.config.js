import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// `npm run build`         → dist/        (sitio normal + PWA, para GitHub Pages)
// `npm run build:single`  → dist-single/ (un solo index.html que abre con doble clic)
export default defineConfig(({ mode }) => {
  const single = mode === "single";
  return {
    base: "./", // rutas relativas: funciona en /PlanNutricional/ de GitHub Pages
    plugins: [react(), single && viteSingleFile()].filter(Boolean),
    define: { __SINGLE_FILE__: JSON.stringify(single) },
    build: single
      ? { outDir: "dist-single", copyPublicDir: false, rollupOptions: { external: ["tesseract.js"] } }
      : { outDir: "dist", rollupOptions: { external: ["tesseract.js"] } },
    server: { port: 5173 },
    preview: { port: 4173 },
  };
});
