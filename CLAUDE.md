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
- Deploy: GitHub Pages publica `main` con `.github/workflows/deploy.yml` (https://jeanfranco9999.github.io/PlanNutricional/). Antes era Netlify.

## Estructura
```
index.html              Shell: meta viewport/PWA, manifest, <script src=/src/main.jsx>
styles.css              Tokens (colores, escala tipográfica), clases de componentes y TODO el responsive
public/                 manifest.webmanifest, sw.js (service worker), íconos
src/main.jsx            Monta <App/> y registra el service worker (solo build normal)
src/app.jsx             Enrutado por hash (#/ · #/comida/N · #/progreso · #/ajustes) + contexto
                        (estado del día visto + plan + actualIdx)
src/data/               SOLO datos (sin React). Lo que más se edita.
  planA.js / planB.js     Comidas de cada plan
  planes.js               PLANES, METAS por defecto, PERFIL_DEFECTO, REGLAS_DE_ORO
  catalogo.js             INGREDIENTES_CAT, CATALOGO_BASE (búsqueda por nombre y voz/texto; `porUnidad`, `medidas`, `alias`), BEBIDAS (recetas con ingredientes editables) + BASE_BEBIDAS, CATEGORIAS, PARTES_POLLO, COMPLEMENTOS_PROT, SUGERENCIAS_FALTANTES
src/lib/                Lógica PURA (sin React, testeada)
  macros.js               Todo cálculo de macros
  comidas.js              idComida/claveComida, opcionesDe/eleccionDe (opciones del plan YA ajustadas al tipo de día),
                          horario y comida "de ahora", estadoComida, siguientePendiente, filasDePlatoPropio ("Mis platos")
  descanso.js             Día de descanso: mitad de arroz/camote/pan/avena y sin plátano en el batido (opcionParaDia).
                          Nunca leer `op.plato` crudo en la UI: pasar por opcionesDe(c, misPlatos, dia.act)
  horario.js              Cambiar tipo de día sin perder lo comido: cambiarActividad (gym↔descanso: fija en `cantidades` lo ya marcado)
                          y cambiarHorario (plan A↔B: pasa todo a la comida equivalente; si la fila no existe allá, va como extra)
  armar.js                🧑‍🍳 Armar con lo que tengo: metaDeComida (mediana de las opciones, p = metaP), esProteina, armarComida
                          (proteína opcional + cantidad, menos lo ya comido en la comida → lo que falta → armarCombos con la despensa `plannut_despensa`)
  combinar.js             Qué se come solo y qué no (REGLAS por palabras del nombre, sirve para ⭐ propios): avena → con leche/yogur,
                          yogur → con fruta, rapiditas/pan → con proteína. evaluarCombo(nombres, contexto) → { faltan, pares };
                          armarCombos({ evaluar }) descarta combos con faltan > 0 y premia las parejas (batido)
  recomendar.js           historialDeUso(dias) + recomendarDia(): mejor opción por comida pendiente según lo que queda
                          del día (p/c/g/kcal, gym o descanso) y lo que sueles elegir/sumar
  bebidas.js              Bebidas = recetas con ingredientes editables: macrosBebida(b, cants), textoReceta, claveBebida
  peso.js                 Peso diario: validarPeso, tendencia (regresión), ritmoSemanal, sugerirAjuste (±160 kcal solo de carbos,
                          nunca bajo MIN_KCAL) y ajustarMetas. Objetivo fijo: bajar grasa (0.2–1 % del peso/semana)
  combo.js                Combos: armarCombos(falta {p,c,g,k}, { pool, preferidos }) → 1–3 alimentos con cantidades prácticas que
                          cierran lo que falta (beam search; pasarse de carbos/grasa pesa más que quedarse corto). poolDeCombos,
                          extrasDeCombo (claves de extras de la comida, así repetir suma), habituales, textoDiff
  texto.js                Voz/texto: interpretarTexto("2 huevos y 200 g de arroz", dic) → items con cantidad y macros;
                          construirDiccionario (⭐ propios > plan > catálogo base). Puro; nunca agrega sin revisión
  metas.js                metasEfectivas (defecto + Ajustes), textoPerfil, proteinaPorKg
  fechas.js               fechaISO (hora local), fechaCorta, sumarDias, etiquetaDia ("Hoy"/"Ayer")
  etiqueta.js             Foto de etiqueta → valores por 100 g: preprocesar() (umbral adaptativo) y leerEtiqueta()
                          (filas por altura, columna "100 g", decimales perdidos, unidad pegada "249"→24,
                          kJ/kcal, proteína deducida por posición). Puro; casos reales en tests/fixtures/ocr-*.json
  ocr.js                  (navegador, no puro) Tesseract.js cargado a demanda; dos lecturas (original psm 3 y
                          preprocesada psm 11) y se queda con la mejor. Motor e idioma desde cdn.jsdelivr.net
  theme.js                Colores para estilos inline dinámicos (V verde=prot, Z azul=carb, N naranja=grasa, A amarillo=kcal)
  storage.js              localStorage seguro
  liquidos.js             esLiquido(it)/unidadMedida(it): líquidos (leche, bebidas, jugos…) se miden en ml (1 ml ≈ 1 g); `ml:true/false` explícito manda
                          sobre la deducción por nombre. Los extras líquidos se registran como "Leche (250 ml)"
  misCombos.js            ⭐ Mis combos (puro): itemsDeExtras (extras de una comida → items con gramos), extraDeItem (misma clave que la lista,
                          así repetir suma), macrosCombo, alternativas (reemplazos con perfil de macros y densidad parecidos)
  buscador.js             Lista unificada de alimentos (míos + catálogo + base) con buscador y filtros: listaUnificada()
  cuerpo.js               Medidas del cuerpo (todas OPCIONALES; localStorage `plannut_medidas` {fecha:{cintura,cuello,brazo,pecho,muslo}} en cm): limpiarRegistro,
                          grasaNavy (cintura+cuello+altura, ±3–4 %), composicion, puntos, lectura (compara 1ª y última medida, ≥14 días, ≥1 cm)
  menuHabitual.js         platosHabituales(dias, id): conjuntos de extras repetidos por comida (comidas cerradas, misma lista de alimentos = mismo plato)
  respaldo.js             Copia de seguridad: armarRespaldo / leerRespaldo (claves plannut*) / fusionarProductos; UI en Ajustes
src/state/
  dia.jsx                 useDiaState(): estado + fechaVista; TODAS las acciones de registro van al día visto
  migracion.js            VERSION, migrar(), cerrarDiaSiCambio(), registroDelDia(), aplicarEnDia() (puro, testeado)
src/components/
  Inicio.jsx              Pantalla del día: ‹ día ›, lo que falta, tipo de día, "Siguiente", lista de comidas,
                          "¿qué como?" plegado
  VistaComida.jsx         UNA comida por pantalla: "🍽️ Lo que llevás" arriba (TODO lo marcado, plan + extras, con ✕;
                          itemsMarcados() en lib) · 1 ¿Qué comiste? (plan + ⭐ Mis platos) · 2 Marcá (− / +)
                          · 3 ¿Algo más? · barra inferior "✓ Listo → siguiente"
  ArmarComida.jsx         Opción "🧑‍🍳 Con lo que tengo" en el paso 1 de cada comida: proteína + cantidad → combos con
                          "🏠 Lo que tengo" (despensa editable) que completan lo mismo que la barra "Faltan en este plato" (plan de la opción elegida − lo comido); "Comí esto" los suma como extras
  CombosHabituales.jsx    🎯 Paso 3 de cada comida, ARRIBA de los extras sueltos: "Lo que sueles comer en esta comida" = los conjuntos de extras que de verdad
                          agregaste juntos en esa comida (platosHabituales, tus cantidades de la última vez, por veces). Solo sin historial: combos por
                          macros con tus alimentos más usados (masUsados) para cerrar lo que falta del plato
  ListaIngr.jsx           Filas de ingredientes (casilla + Stepper)
  AgregarExtra.jsx        Extras ("¿Algo más?"): UNA lista unificada (buscador + filtros Todo/⭐ Míos/Proteína/Carbo/Verdura/Grasa/
                          Bebida; ⭐ míos y catálogo con la misma fila `Producto`; lógica en lib/buscador.js) y UNA sola pestaña
                          "➕ Nuevo producto" (🔍 Nombre: catálogo/Open Food Facts · 📷 Etiqueta · 🎙️ Voz o texto).
                          No volver a separar ⭐ Mis productos del catálogo ni las pestañas de "Nuevo producto".
                          No lista lo ya marcado: eso vive solo en "Lo que llevás".
                          Productos guardados en localStorage `plannut_ingredientes_custom`:
                          [{ nombre, p, c, g, k (por 100 g), porcion?: { g, cant, unidad } }]
  MisCombos.jsx           ⭐ Combos guardados (localStorage `plannut_combos`: [{ id, nombre, items:[{ nombre, gramos, por100, origen, porUnidad? }] }]):
                          GuardarCombo (debajo de "¿Algo más?", desde los extras de la comida) y ListaCombos (filtro "⭐ Combos"):
                          cantidades editables, "↻ No tengo" → alternativas, "＋ Agregar combo"
  EditarExtra.jsx         ✎ en "Llevás": cambia cantidad y unidad (und/g/ml) de un extra ya agregado (dia.editarExtra; misma clave, nombre y macros nuevos)
  TilesBebida.jsx         Pestaña "🥤 Bebida": cada bebida con sus ingredientes editables (avena, leche, agua…) y macros en vivo
  Producto.jsx            Fila de un alimento (⭐ guardado o del catálogo): agregar con un toque en porciones/piezas/unidades/g; borrar solo ⭐
  FotoEtiqueta.jsx        Tomar/elegir foto (o escribir la etiqueta a mano) → revisar TAL COMO VIENE en el paquete
                          (por porción "2 piezas = 56 g" o por 100 g) → cuánto comiste en porciones/piezas/gramos
                          → agregar y guardar ⭐. Conversiones en etiqueta.js (aPor100, gramosComidos…)
  Peso.jsx                PesoRapido (fila en Inicio: peso del día visto, editable) y PesoProgreso (gráfico, ritmo, sugerencia
                          de metas con botón "Aplicar"; guarda `config.ajustePeso` y solo cuenta registros posteriores)
  TextoVoz.jsx            Tercera opción de "➕ Nuevo producto" (🎙️ Voz o texto): dictado con Web Speech API (es-PE, necesita
                          internet; si no hay, solo texto) → revisión con cantidades editables → agregar como extras
  Cuerpo.jsx              📏 Medidas del cuerpo en Progreso (debajo del peso): guardás lo que tengas, estima grasa/magra y lee la evolución
  Paginas.jsx             Progreso (historial, tocar un día lo abre) y Ajustes (+ reglas de oro)
  Combos.jsx              ComboCard + CombosDia (dentro de "¿Qué como para completar el día?" de Inicio). QueComerHoy muestra además
                          un combo de ajuste por comida (lo que falta del objetivo tras la mejor opción). Solo en Inicio, plegado
  QueComerHoy.jsx        "💡 Qué comer hoy" (Inicio, plegado, solo hoy): recomendación por comida; tocar una la elige
  Sugerencias.jsx · CalcPollo.jsx · Historial.jsx · Ajustes.jsx · ui.jsx (piezas comunes)
tests/                  macros, estado, plan (coherencia de datos), navegacion (días, comidas, Mis platos),
                        etiqueta (lectura de etiquetas con salidas OCR reales en fixtures/)
```

## Principios de UX (no romperlos)
- Una comida por pantalla; la pantalla del día es solo un resumen y un índice.
- Cada pantalla muestra lo suyo: lo que falta del DÍA va solo en Inicio; en la pantalla de una comida,
  la barra inferior muestra lo que falta de ESE PLATO (plan de la opción elegida − lo marcado + extras).
  Las sugerencias van SOLO en Inicio y plegadas: nunca dentro de la lista de un plato. Excepción pedida por Jean:
  "🧑‍🍳 Con lo que tengo" en el paso 1 (es una forma de elegir qué comiste, cerrada por defecto) y
  "🎯 Lo que sueles comer" en el paso 3 (combos arriba, extras sueltos abajo).
- Todo día anterior se puede abrir y corregir (‹ › en Inicio o desde Progreso).
- Personalización: "⭐ Guardar como mi plato" crea una opción propia para esa comida (`misPlatos`).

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

## Estado (localStorage `plannut_v1`, VERSION 5)
Ver el comentario de cabecera de `src/state/migracion.js`. Resumen: el registro de HOY vive en el nivel
superior (`modo, act, checked, macros, extras, cantidades, eleccion, hechas`); los días anteriores se guardan
COMPLETOS en `dias[fecha]` (últimos 60) y su resumen en `historial`. `misPlatos[claveComida]` = opciones propias. `pesos[fecha]` = kg (top-level, fuera del registro de comidas).
`eleccion[id]` = opciones elegidas por comida; `hechas[id]` = comida cerrada con "Listo".
Claves con prefijo de plan: `"A:c3-Pollo-plato::Arroz blanco cocido"` (fila), `"A:c3::extra::Palta"`
(extra, por COMIDA), `"A:c3-Pollo-plato__Arroz blanco cocido"` (cantidad). Desayuno usa `d` (`idComida()`).
Filtrar por comida con `perteneceA(clave, id)`. Al cambiar la fecha `cerrarDiaSiCambio` archiva el día.
Si cambiás la forma del estado: subí `VERSION`, agregá el paso en `migrar()` y un test.

## Convenciones
- Datos en `src/data`, cálculos en `src/lib`, UI en `src/components`. No mezclar.
- No duplicar fórmulas en componentes: función en `src/lib` + test.
- Estilos: clases de `styles.css` (`.card`, `.panel`, `.tile`, `.caps`, `.t-xs`, `.grid-auto`, `.table-wrap`…);
  `style={}` inline solo para colores/valores dinámicos. Texto nunca < `--fs-xs` (11px); `--fs-caps` (10px) solo en MAYÚSCULAS.
- Breakpoints: `pointer:coarse` (táctil, inputs 16px para que iOS no haga zoom), `≤599px` y `≤374px`
  (tablas compactas para que entren 7 columnas), `≥600px` tablet, `≥960px` desktop (2 columnas).
  El orden de los @media importa: los de max-width van después de `pointer:coarse`.
- Si cambiás la estrategia de caché en `public/sw.js`, subí su `VERSION`.
- Contraste: grises de texto `--fg3…--fg6` ≥ 4.5:1 sobre los fondos.
- OCR: nunca agregar valores leídos sin pasar por la pantalla de revisión. No agrandar fotos chicas
  (empeora el OCR); solo achicar las de más de 2000 px. Si cambiás etiqueta.js, corré los tests de fixtures.
- Verificación visual: `npm run build && npm run preview` y abrir con Playwright (Chromium preinstalado)
  a 320px, 390px y 1440px; comprobar que no haya scroll horizontal ni `.ing-row` desbordadas.
