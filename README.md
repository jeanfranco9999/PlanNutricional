# Plan Nutricional

Plan de comidas personalizado con tracker diario de macros (proteína, carbos, grasa, kcal).
Funciona en celular, tablet y escritorio, se instala como app y anda sin conexión.
Todo se guarda en el navegador: progreso del día, historial y ajustes.

## Usar
```bash
npm install
npm run dev              # desarrollo → http://localhost:5173
npm run build            # versión final en dist/ (para GitHub Pages)
npm run build:single     # dist-single/index.html → un solo archivo, abre con doble clic
npm test
```

### Publicar en GitHub Pages
Una sola vez: **Settings → Pages → Source: GitHub Actions**. Después, cada push a `main`
corre los tests y publica automáticamente.

### Instalar en el celular
Abrí la página publicada → menú del navegador → **Agregar a pantalla de inicio**.

## Funciones
- Tracker del día con sugerencias de lo que falta
- **Historial**: cada día se guarda solo a la medianoche
- **Ajustes**: perfil y metas diarias editables (y restaurables)
- Calculadoras de ingredientes y de partes de pollo

## Editar el plan
- Comidas: `src/data/planA.js` (día normal) y `src/data/planB.js` (día tardío)
- Metas por defecto, perfil y reglas: `src/data/planes.js`
- Ingredientes y sugerencias: `src/data/catalogo.js`

Ver `CLAUDE.md` para la arquitectura completa.
