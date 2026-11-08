# Plan Nutricional — guía para Claude

App web de una sola página (en español rioplatense/peruano: "marcá", "tenés") con un plan
nutricional personal y un tracker diario de macros. **Sin build**: HTML + ES modules +
React 18 UMD desde cdnjs. No hay JSX: se usa `h()` (= `React.createElement`).

## Comandos
- `npm start` → sirve en http://localhost:5173 (los ES modules **no** funcionan abriendo el archivo con doble clic / `file://`).
  Alternativa sin Node: `python3 -m http.server 5173`.
- `npm test` → tests de la lógica pura con `node:test` (sin dependencias). Correrlos tras tocar `src/lib/`, `src/data/` o `src/state/migracion.js`.

## Estructura
```
index.html              Shell: meta viewport, CSS, React UMD, <script type=module src=src/main.js>
styles.css              Variables de color, layout y TODO lo responsive (@media). Mobile-first.
src/main.js             Monta <App/>
src/app.js              Layout de la página; provee el estado del día por contexto
src/data/               SOLO datos (sin React). Lo que más se edita.
  planA.js / planB.js     Comidas de cada plan
  planes.js               Registro PLANES, METAS diarias, PERFIL, REGLAS_DE_ORO
  catalogo.js             INGREDIENTES_CAT, CATEGORIAS, PARTES_POLLO, COMPLEMENTOS_PROT, SUGERENCIAS_FALTANTES
src/lib/
  macros.js               Lógica nutricional PURA (testeada). Todo cálculo de macros va acá.
  theme.js                Colores (V verde=prot, Z azul=carb, N naranja=grasa, A amarillo=kcal) + alpha()
  react.js                Re-exporta React/hooks/h desde el global UMD
  storage.js              localStorage seguro
src/state/
  dia.js                  useDiaState() + DayCtx/useDia(): checked, macros, extras, cantidades, modo, act
  migracion.js            LS_KEY, VERSION y migrar() del estado guardado (puro, testeado)
src/components/         Un componente (o familia) por archivo; piezas comunes en ui.js
tests/                  *.test.js con node:test
```

## Modelo de datos
Comida (en `planA.js`/`planB.js`):
```js
{ num:"3", hora:"3:00 pm · Almuerzo", nombre:"PLATO PERUANO", color:N, kcal:"~750",
  metaP:58,            // opcional: si existe, muestra la calculadora de ingredientes
  esDesayuno:true,     // opcional: tarjeta combinable (varias opciones a la vez)
  opciones:[{ emoji:"🍗", label:"Pollo", tipo:"ok"|"warn", nota:"…",
              metaPollo:46|null,   // g de proteína para la calculadora de pollo
              plato:[Fila], batido:[Fila]? }] }
```
Fila: `{ ing:"Arroz blanco cocido", cant:"200 g", p:5, c:56, g:0, k:245 }` — `cant` es texto libre;
`parseCantidad()` extrae número + unidad (`g`/`ml`/`und`) para escalar cuando el usuario edita.
Ingrediente del catálogo: macros **por 100 g**; con `porUnidad` (g por unidad) se cuenta en unidades.

## Estado y claves
Toda clave lleva el plan como prefijo para no mezclar planes:
`"A:c3-Pollo-plato::Arroz blanco cocido"` (fila marcada), `"A:c3-Pollo::extra::Palta"` (extra),
`"A:c3-Pollo-plato__Arroz blanco cocido"` (cantidad editada). Desayuno usa `d` en vez de `c`.
Usar `perteneceA(clave, id)` para filtrar por comida. Si cambiás la forma del estado guardado,
subí `VERSION` en `migracion.js`, agregá el paso en `migrar()` y un test.

## Convenciones
- Datos en `src/data`, cálculos en `src/lib/macros.js`, UI en `src/components`. No mezclar.
- No duplicar fórmulas de macros en componentes: agregar una función a `macros.js` + test.
- Layout/responsive con clases de `styles.css` (`.card`, `.panel`, `.grid-auto`, `.grid-4`, `.table-wrap`…);
  estilos inline solo para colores/valores dinámicos.
- Breakpoints: `<375px` teléfonos chicos, `pointer:coarse` táctil (inputs 16px para que iOS no haga zoom),
  `≥600px` tablet, `≥960px` desktop (comidas en 2 columnas, desayuno a todo el ancho).
- Textos de UI en español con voseo, igual que el resto de la app.
- Verificación visual: servir la app y abrirla con Playwright (Chromium está preinstalado) a 390px y 1440px.
