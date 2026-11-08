# Plan Nutricional

Plan de comidas personalizado con tracker diario de macros (proteína, carbos, grasa, kcal).
Funciona en celular, tablet y escritorio. Guarda el progreso en el navegador (localStorage).

## Usar
```bash
npm start            # o: python3 -m http.server 5173
# abrir http://localhost:5173
```
> Tiene que servirse por HTTP (los módulos JS no cargan con `file://`). Funciona tal cual en GitHub Pages.

## Tests
```bash
npm test
```

## Editar el plan
- Comidas: `src/data/planA.js` (día normal) y `src/data/planB.js` (día tardío)
- Metas diarias, perfil y reglas: `src/data/planes.js`
- Ingredientes y sugerencias: `src/data/catalogo.js`

Ver `CLAUDE.md` para la arquitectura completa.
