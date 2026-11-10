# Plan Nutricional — guía para Claude

App web de una sola página (español con voseo: "marcá", "tenés") con un plan nutricional
personal y un tracker diario de macros. **React 18 + Vite + JSX**, sin librerías de UI ni
de estado. PWA instalable que funciona offline. Datos solo en localStorage (no hay backend).

## Comandos
- `npm run dev` → servidor de desarrollo en http://localhost:5173
- `npm test` → tests de lógica y datos con `node:test` (sin dependencias). Correrlos siempre
  tras tocar `src/lib/`, `src/data/` o `src/state/migracion.js`.
- `npm run build` → `dist/` (sitio + PWA). `npm run preview` lo sirve en :4173.
- `npm run build:single` → `dist-single/index.html`: un solo archivo que abre con doble clic (sin PWA).
- Deploy: `.github/workflows/deploy.yml` corre tests + build y publica en GitHub Pages en cada push a `main`.

## Estructura
```
index.html              Shell: meta viewport/PWA, manifest, <script src=/src/main.jsx>
styles.css              Tokens (colores, escala tipográfica), clases de componentes y TODO el responsive
public/                 manifest.webmanifest, sw.js (service worker), íconos
src/main.jsx            Monta <App/> y registra el service worker (solo build normal)
src/app.jsx             Layout de la página; provee el estado por contexto
src/data/               SOLO datos (sin React). Lo que más se edita.
  planA.js / planB.js     Comidas de cada plan
  planes.js               PLANES, METAS por defecto, PERFIL_DEFECTO, REGLAS_DE_ORO
  catalogo.js             INGREDIENTES_CAT, CATEGORIAS, PARTES_POLLO, COMPLEMENTOS_PROT, SUGERENCIAS_FALTANTES
src/lib/                Lógica PURA (sin React, testeada)
  macros.js               Todo cálculo de macros
  metas.js                metasEfectivas (defecto + Ajustes), textoPerfil, proteinaPorKg
  fechas.js               fechaISO (hora local), fechaCorta
  theme.js                Colores para estilos inline dinámicos (V verde=prot, Z azul=carb, N naranja=grasa, A amarillo=kcal)
  storage.js              localStorage seguro
src/state/
  dia.jsx                 useDiaState() + DayCtx/useDia(): un solo objeto de estado + acciones
  migracion.js            LS_KEY, VERSION, migrar(), cerrarDiaSiCambio(), resumenHistorial() (puro, testeado)
src/components/*.jsx    Un componente (o familia) por archivo; piezas comunes en ui.jsx
tests/                  macros.test.js, estado.test.js, plan.test.js (coherencia de datos)
```

## Modelo de datos
Comida (en `planA.js`/`planB.js`):
```js
{ num:"3", hora:"3:00 pm · Almuerzo", nombre:"PLATO PERUANO", color:N,
  metaP:58,            // opcional: si existe, muestra la calculadora de ingredientes
  esDesayuno:true,     // opcional: tarjeta combinable (varias opciones a la vez)
  opciones:[{ emoji:"🍗", label:"Pollo", tipo:"ok"|"warn", nota:"…",
              metaPollo:46|null,   // = proteína de la fila de pechuga (lo verifica un test)
              plato:[Fila], batido:[Fila]? }] }
```
Fila: `{ ing:"Arroz blanco cocido", cant:"200 g", p:5, c:56, g:0, k:245 }` — `cant` es texto libre;
`parseCantidad()` extrae número + unidad (`g`/`ml`/`und`) para escalar cuando el usuario edita.
Las kcal de cada tarjeta se **calculan** sumando filas (no hay campo kcal en la comida).
Si una nota cita "NNg proteína total" o "NNg proteína en el plato", `tests/plan.test.js` exige que cuadre.
Ingrediente del catálogo: macros **por 100 g**; con `porUnidad` (g por unidad) se cuenta en unidades.

## Estado (localStorage `plannut_v1`, VERSION 3)
```js
{ version, fecha:"2026-11-08", modo:"A"|"B", act:"gym"|"rest",
  checked, macros, extras, cantidades,           // tracking del día
  historial:[{ fecha, modo, act, consumido, meta }],  // más reciente primero, máx. 120
  config:{ perfil:{...}, metas:{ A:{ gym:{ p:190 } } } } }  // overrides de Ajustes
```
Claves con prefijo de plan: `"A:c3-Pollo-plato::Arroz blanco cocido"` (fila), `"A:c3-Pollo::extra::Palta"`
(extra), `"A:c3-Pollo-plato__Arroz blanco cocido"` (cantidad). Desayuno usa `d` en vez de `c`.
Filtrar por comida con `perteneceA(clave, id)`. Al cambiar la fecha (carga, cada minuto o al volver a la
pestaña) `cerrarDiaSiCambio` archiva el día en `historial` y vacía el tracking.
Si cambiás la forma del estado: subí `VERSION`, agregá el paso en `migrar()` y un test en `estado.test.js`.

## Convenciones
- Datos en `src/data`, cálculos en `src/lib`, UI en `src/components`. No mezclar.
- No duplicar fórmulas en componentes: función en `src/lib` + test.
- Estilos: clases de `styles.css` (`.card`, `.panel`, `.tile`, `.caps`, `.t-xs`, `.grid-auto`, `.table-wrap`…);
  `style={}` inline solo para colores/valores dinámicos. Texto nunca < `--fs-xs` (11px); `--fs-caps` (10px) solo en MAYÚSCULAS.
- Breakpoints: `pointer:coarse` (táctil, inputs 16px para que iOS no haga zoom), `≤599px` y `≤374px`
  (tablas compactas para que entren 7 columnas), `≥600px` tablet, `≥960px` desktop (2 columnas).
  El orden de los @media importa: los de max-width van después de `pointer:coarse`.
- Si cambiás la estrategia de caché en `public/sw.js`, subí su `VERSION`.
- Verificación visual: `npm run build && npm run preview` y abrir con Playwright (Chromium preinstalado)
  a 320px, 390px y 1440px; comprobar que ningún `.table-wrap` tenga scroll horizontal.
