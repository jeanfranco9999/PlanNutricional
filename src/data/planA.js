// Plan A — "Día normal": 4 comidas desde las 10am.
// Esquema de cada comida/opción/fila: ver CLAUDE.md → "Modelo de datos".
// Las kcal de cada tarjeta se calculan sumando las filas; no se escriben a mano.
// tests/plan.test.js verifica que los totales citados en las notas cuadren.
import { V, N, A, Z } from "../lib/theme.js";

export const comidasA = [
  {num:"1",hora:"10:00 am · Desayuno completo",nombre:"CARBO + PROTEÍNA + BATIDO",color:V,metaP:70,esDesayuno:true,
    opciones:[
      {emoji:"🥚",label:"Huevo",
        plato:[
          {ing:"Arroz blanco cocido",cant:"150 g",p:4,c:42,g:0,k:185},
          {ing:"Huevos enteros",cant:"3 und",p:18,c:1,g:15,k:222},
          {ing:"Aceite vegetal",cant:"1 cdta",p:0,c:0,g:5,k:44},
        ],
        batido:[
          {ing:"Yogur Quark",cant:"200 g",p:24,c:7,g:1,k:132},
          {ing:"Huevos al batido",cant:"2 und",p:12,c:0,g:10,k:148},
          {ing:"Avena cruda (más = más espeso)",cant:"65 g",p:7,c:44,g:4,k:249},
          {ing:"Leche entera (menos = más espeso)",cant:"120 ml",p:4,c:6,g:4,k:76},
          {ing:"Mantequilla de maní",cant:"15 g",p:4,c:3,g:8,k:95},
          {ing:"Plátano (congelar noche anterior 🧊)",cant:"1 und",p:1,c:23,g:0,k:89},
        ],
        nota:"✅ 22g proteína en el plato + 52g del batido = 74g total.",tipo:"ok",metaPollo:null},
      {emoji:"🐟",label:"Atún",
        plato:[
          {ing:"Arroz blanco cocido",cant:"150 g",p:4,c:42,g:0,k:185},
          {ing:"Atún en lata al agua",cant:"80 g (1 lata chica)",p:22,c:0,g:1,k:96},
          {ing:"Aceite de oliva",cant:"1 cdta",p:0,c:0,g:5,k:44},
        ],
        batido:[
          {ing:"Yogur Quark",cant:"200 g",p:24,c:7,g:1,k:132},
          {ing:"Huevos al batido",cant:"2 und",p:12,c:0,g:10,k:148},
          {ing:"Avena cruda (más = más espeso)",cant:"65 g",p:7,c:44,g:4,k:249},
          {ing:"Leche entera (menos = más espeso)",cant:"120 ml",p:4,c:6,g:4,k:76},
          {ing:"Mantequilla de maní",cant:"15 g",p:4,c:3,g:8,k:95},
          {ing:"Plátano (congelar noche anterior 🧊)",cant:"1 und",p:1,c:23,g:0,k:89},
        ],
        nota:"🐟 26g proteína en el plato + 52g del batido = 78g total. Sin cocción, abrís la lata.",tipo:"warn",metaPollo:null},
      {emoji:"🥞",label:"Panqueques",
        plato:[
          {ing:"Avena cruda (base de la masa)",cant:"80 g",p:11,c:54,g:5,k:310},
          {ing:"Yogur Quark (cremosidad + proteína)",cant:"150 g",p:18,c:6,g:0,k:99},
          {ing:"Yogur griego Yoleit",cant:"100 g",p:6,c:7,g:0,k:53},
          {ing:"Leche entera",cant:"100 ml",p:3,c:5,g:4,k:63},
          {ing:"Huevos enteros (liga la masa)",cant:"2 und",p:12,c:1,g:10,k:148},
          {ing:"Plátano maduro (endulza natural 🍌)",cant:"1 und ~100g",p:1,c:23,g:0,k:89},
          {ing:"Arándanos frescos/congelados 🫐",cant:"80 g",p:1,c:14,g:0,k:57},
        ],
        nota:"🥞 52g proteína todo en uno — sin batido aparte. Avena molida + yogur Quark + yogur griego Yoleit + leche + huevos + plátano pisado → sartén sin aceite → arándanos encima.",tipo:"ok",metaPollo:null},
      {emoji:"🍳",label:"Revuelto",
        plato:[
          {ing:"Pan integral",cant:"3 rebanadas ~90g",p:7,c:38,g:3,k:198},
          {ing:"Huevos revueltos",cant:"4 und",p:24,c:2,g:20,k:296},
          {ing:"Aceite vegetal (para sartén)",cant:"1 cdta",p:0,c:0,g:5,k:44},
        ],
        batido:[
          {ing:"Yogur Quark",cant:"200 g",p:24,c:7,g:1,k:132},
          {ing:"Huevos al batido",cant:"2 und",p:12,c:0,g:10,k:148},
          {ing:"Avena cruda",cant:"65 g",p:7,c:44,g:4,k:249},
          {ing:"Leche entera",cant:"120 ml",p:4,c:6,g:4,k:76},
          {ing:"Mantequilla de maní",cant:"15 g",p:4,c:3,g:8,k:95},
          {ing:"Plátano (congelar noche anterior 🧊)",cant:"1 und",p:1,c:23,g:0,k:89},
        ],
        nota:"🍳 31g proteína en el plato + 52g del batido = 83g total. Pan + huevos revueltos en 5 minutos.",tipo:"ok",metaPollo:null},
    ]},
  {num:"2",hora:"1:30 pm · Snack rápido",nombre:"SNACK PROTEICO",color:Z,metaP:23,
    opciones:[
      {emoji:"🥚",label:"Huevo",
        plato:[
          {ing:"Huevos sancochados",cant:"4 und",p:24,c:1,g:20,k:296},
          {ing:"Camote cocido",cant:"100 g",p:1,c:23,g:0,k:90},
          {ing:"Fruta (mandarina/manzana)",cant:"1 und",p:0,c:15,g:0,k:60},
        ],
        nota:"✅ 4 huevos = 24g proteína ≈ misma meta que con pollo. Sancochá los huevos la noche anterior.",tipo:"ok",metaPollo:null},
      {emoji:"🍗",label:"Pollo",
        plato:[
          {ing:"Pechuga cocida",cant:"100 g",p:23,c:0,g:3,k:110},
          {ing:"Camote cocido",cant:"100 g",p:1,c:23,g:0,k:90},
          {ing:"Fruta (mandarina/manzana)",cant:"1 und",p:0,c:15,g:0,k:60},
        ],
        nota:"🍗 23g proteína. Usá la calculadora para otras partes del pollo.",tipo:"ok",metaPollo:23},
      {emoji:"🐟",label:"Atún",
        plato:[
          {ing:"Atún en lata al agua",cant:"80 g (1 lata chica)",p:22,c:0,g:1,k:96},
          {ing:"Pan integral",cant:"2 rebanadas",p:6,c:24,g:2,k:138},
          {ing:"Fruta (mandarina/manzana)",cant:"1 und",p:0,c:15,g:0,k:60},
        ],
        nota:"🐟 22g proteína ≈ misma meta. El más rápido: abrís la lata, en el pan y listo.",tipo:"warn",metaPollo:null},
    ]},
  {num:"3",hora:"3:00 pm · Almuerzo fuerte",nombre:"PLATO PERUANO",color:N,metaP:58,
    opciones:[
      {emoji:"🍗",label:"Pollo",
        plato:[
          {ing:"Arroz blanco cocido",cant:"200 g",p:5,c:56,g:0,k:245},
          {ing:"Pechuga a la plancha",cant:"200 g",p:46,c:0,g:4,k:220},
          {ing:"Menestra (lentejas/frijol)",cant:"1 taza ~150g",p:12,c:28,g:0,k:165},
          {ing:"Ensalada + aceite de oliva",cant:"libre + 1 cdta",p:1,c:5,g:5,k:65},
        ],
        nota:"✅ 64g proteína total. La base del plan. Usá la calculadora para otras partes del pollo.",tipo:"ok",metaPollo:46},
      {emoji:"🥚",label:"Huevo",
        plato:[
          {ing:"Arroz blanco cocido",cant:"200 g",p:5,c:56,g:0,k:245},
          {ing:"Huevos enteros",cant:"8 und",p:48,c:3,g:40,k:592},
          {ing:"Menestra (lentejas/frijol)",cant:"1 taza ~150g",p:12,c:28,g:0,k:165},
          {ing:"Ensalada + aceite de oliva",cant:"libre + 1 cdta",p:1,c:5,g:5,k:65},
        ],
        nota:"✅ 66g proteína total — misma meta que con pollo. 8 huevos compensan los 200g de pechuga.",tipo:"ok",metaPollo:null},
      {emoji:"🐟",label:"Pescado",
        plato:[
          {ing:"Arroz blanco cocido",cant:"200 g",p:5,c:56,g:0,k:245},
          {ing:"Jurel / caballa / bonito",cant:"200 g",p:40,c:0,g:8,k:230},
          {ing:"Menestra (lentejas/frijol)",cant:"1 taza ~150g",p:12,c:28,g:0,k:165},
          {ing:"Ensalada + aceite de oliva",cant:"libre + 1 cdta",p:1,c:5,g:5,k:65},
        ],
        nota:"✅ 58g proteína total — misma meta. Jurel y caballa son baratos y muy proteicos.",tipo:"ok",metaPollo:null},
    ]},
  {num:"4",hora:"10:00–11:00 pm · Post-entreno",nombre:"CENA NOCTURNA",color:A,metaP:57,
    opciones:[
      {emoji:"🍗",label:"Pollo",
        plato:[
          {ing:"Arroz cocido o camote",cant:"150 g",p:4,c:42,g:0,k:185},
          {ing:"Pechuga a la plancha",cant:"150 g",p:34,c:0,g:3,k:165},
          {ing:"Huevos enteros",cant:"2 und",p:12,c:1,g:10,k:148},
          {ing:"Yogur Quark postre",cant:"150 g",p:18,c:6,g:0,k:99},
        ],
        nota:"✅ 68g proteína total. Pollo + huevo + Quark = proteína rápida y lenta toda la noche.",tipo:"ok",metaPollo:34},
      {emoji:"🥚",label:"Huevo",
        plato:[
          {ing:"Arroz cocido o camote",cant:"150 g",p:4,c:42,g:0,k:185},
          {ing:"Huevos enteros",cant:"8 und",p:48,c:3,g:40,k:592},
          {ing:"Yogur Quark postre",cant:"150 g",p:18,c:6,g:0,k:99},
        ],
        nota:"✅ 70g proteína total — misma meta. 8 huevos reemplazan el pollo + los 2 huevos extra del plan base.",tipo:"ok",metaPollo:null},
      {emoji:"🐟",label:"Atún",
        plato:[
          {ing:"Arroz cocido o camote",cant:"150 g",p:4,c:42,g:0,k:185},
          {ing:"Atún en lata al agua",cant:"170 g (1 lata grande)",p:40,c:0,g:2,k:178},
          {ing:"Huevos enteros",cant:"2 und",p:12,c:1,g:10,k:148},
          {ing:"Yogur Quark postre",cant:"150 g",p:18,c:6,g:0,k:99},
        ],
        nota:"✅ 74g proteína total. Atún + huevo + Quark, rapidísimo post-entreno.",tipo:"ok",metaPollo:null},
    ]},
];

