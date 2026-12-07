// Plan B — "Día tardío": 3 comidas desde las 11am.
// Esquema de cada comida/opción/fila: ver CLAUDE.md → "Modelo de datos".
// Las kcal de cada tarjeta se calculan sumando las filas; no se escriben a mano.
// tests/plan.test.js verifica que los totales citados en las notas cuadren.
import { V, N, A } from "../lib/theme.js";

export const comidasB = [
  {num:"1",hora:"11:00 am – 12:00 pm · Desayuno-almuerzo",nombre:"ARROZ + HUEVOS + BATIDO",color:V,
    opciones:[
      {emoji:"🥚",label:"Huevo",
        plato:[
          {ing:"Arroz blanco cocido",cant:"180 g",p:5,c:50,g:0,k:220},
          {ing:"Huevos enteros",cant:"4 und",p:24,c:1,g:20,k:296},
          {ing:"Aceite vegetal",cant:"1 cdta",p:0,c:0,g:5,k:44},
        ],
        batido:[
          {ing:"Yogur Quark",cant:"200 g",p:24,c:7,g:1,k:132},
          {ing:"Huevos al batido",cant:"2 und",p:12,c:0,g:10,k:148},
          {ing:"Avena cruda",cant:"60 g",p:7,c:40,g:4,k:230},
          {ing:"Leche entera",cant:"150 ml",p:5,c:7,g:5,k:95},
          {ing:"Mantequilla de maní",cant:"20 g",p:5,c:4,g:11,k:126},
          {ing:"Plátano mediano",cant:"1 und",p:1,c:23,g:0,k:89},
        ],
        nota:"✅ 4 huevos = 24g proteína (29g en todo el plato, con el arroz) — misma meta que con pollo. Primera comida del día.",tipo:"ok",metaPollo:null},
      {emoji:"🍗",label:"Pollo",
        plato:[
          {ing:"Arroz blanco cocido",cant:"180 g",p:5,c:50,g:0,k:220},
          {ing:"Pechuga a la plancha (ref.)",cant:"100 g",p:23,c:0,g:2,k:110},
          {ing:"Aceite vegetal",cant:"1 cdta",p:0,c:0,g:5,k:44},
        ],
        batido:[
          {ing:"Yogur Quark",cant:"200 g",p:24,c:7,g:1,k:132},
          {ing:"Huevos al batido",cant:"2 und",p:12,c:0,g:10,k:148},
          {ing:"Avena cruda",cant:"60 g",p:7,c:40,g:4,k:230},
          {ing:"Leche entera",cant:"150 ml",p:5,c:7,g:5,k:95},
          {ing:"Mantequilla de maní",cant:"20 g",p:5,c:4,g:11,k:126},
          {ing:"Plátano mediano",cant:"1 und",p:1,c:23,g:0,k:89},
        ],
        nota:"🍗 Usá la calculadora para cambiar la parte del pollo.",tipo:"ok",metaPollo:23},
      {emoji:"🐟",label:"Atún",
        plato:[
          {ing:"Arroz blanco cocido",cant:"180 g",p:5,c:50,g:0,k:220},
          {ing:"Atún en lata al agua",cant:"80 g",p:22,c:0,g:1,k:96},
          {ing:"Aceite de oliva",cant:"1 cdta",p:0,c:0,g:5,k:44},
        ],
        batido:[
          {ing:"Yogur Quark",cant:"200 g",p:24,c:7,g:1,k:132},
          {ing:"Huevos al batido",cant:"2 und",p:12,c:0,g:10,k:148},
          {ing:"Avena cruda",cant:"60 g",p:7,c:40,g:4,k:230},
          {ing:"Leche entera",cant:"150 ml",p:5,c:7,g:5,k:95},
          {ing:"Mantequilla de maní",cant:"20 g",p:5,c:4,g:11,k:126},
          {ing:"Plátano mediano",cant:"1 und",p:1,c:23,g:0,k:89},
        ],
        nota:"🐟 Sin cocción en el plato. Abrís la lata y listo.",tipo:"warn",metaPollo:null},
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
      {emoji:"🍳",label:"Pan+Huevo",
        plato:[
          {ing:"Pan integral",cant:"3 rebanadas ~90g",p:7,c:38,g:3,k:198},
          {ing:"Huevos revueltos",cant:"4 und",p:24,c:2,g:20,k:296},
          {ing:"Aceite vegetal (para sartén)",cant:"1 cdta",p:0,c:0,g:5,k:44},
        ],
        batido:[
          {ing:"Yogur Quark",cant:"200 g",p:24,c:7,g:1,k:132},
          {ing:"Huevos al batido",cant:"2 und",p:12,c:0,g:10,k:148},
          {ing:"Avena cruda",cant:"60 g",p:7,c:40,g:4,k:230},
          {ing:"Leche entera",cant:"150 ml",p:5,c:7,g:5,k:95},
          {ing:"Mantequilla de maní",cant:"20 g",p:5,c:4,g:11,k:126},
          {ing:"Plátano mediano",cant:"1 und",p:1,c:23,g:0,k:89},
        ],
        nota:"🍳 31g proteína en el plato + 54g del batido = 85g total. Rapidísimo — pan + huevos revueltos en 5 minutos.",tipo:"ok",metaPollo:null},
    ]},
  {num:"2",hora:"3:00 pm – 4:00 pm · Almuerzo fuerte",nombre:"PLATO PERUANO",color:N,metaP:51,
    opciones:[
      {emoji:"🍗",label:"Pollo",
        plato:[
          {ing:"Arroz blanco cocido",cant:"220 g",p:6,c:62,g:0,k:270},
          {ing:"Pechuga a la plancha (ref.)",cant:"220 g",p:51,c:0,g:4,k:242},
          {ing:"Menestra (lentejas/frijol)",cant:"1 taza cocida ~150g",p:12,c:28,g:0,k:165},
          {ing:"Ensalada + aceite de oliva",cant:"libre + 1 cdta",p:1,c:5,g:5,k:65},
        ],
        nota:"✅ Tu comida más grande del día — más arroz y más pollo que en el plan normal. Usá la calculadora para otras partes.",tipo:"ok",metaPollo:51},
      {emoji:"🥚",label:"Huevo",
        plato:[
          {ing:"Arroz blanco cocido",cant:"220 g",p:6,c:62,g:0,k:270},
          {ing:"Huevos enteros",cant:"9 und",p:54,c:3,g:45,k:666},
          {ing:"Menestra (lentejas/frijol)",cant:"1 taza cocida ~150g",p:12,c:28,g:0,k:165},
          {ing:"Ensalada + aceite de oliva",cant:"libre + 1 cdta",p:1,c:5,g:5,k:65},
        ],
        nota:"✅ 9 huevos = 54g proteína + arroz y menestra = 73g total — misma meta que con pollo.",tipo:"warn",metaPollo:null},
      {emoji:"🐟",label:"Pescado",
        plato:[
          {ing:"Arroz blanco cocido",cant:"220 g",p:6,c:62,g:0,k:270},
          {ing:"Jurel / caballa / bonito",cant:"220 g",p:44,c:0,g:9,k:253},
          {ing:"Menestra (lentejas/frijol)",cant:"1 taza cocida ~150g",p:12,c:28,g:0,k:165},
          {ing:"Ensalada + aceite de oliva",cant:"libre + 1 cdta",p:1,c:5,g:5,k:65},
        ],
        nota:"🐟 Jurel y caballa son baratos y casi igual de proteicos que el pollo.",tipo:"ok",metaPollo:null},
    ]},
  {num:"3",hora:"10:00 pm – 11:00 pm · Post-entreno + pre-sueño",nombre:"CENA NOCTURNA",color:A,metaP:41,
    opciones:[
      {emoji:"🍗",label:"Pollo",
        plato:[
          {ing:"Arroz cocido o camote",cant:"150 g",p:4,c:42,g:0,k:185},
          {ing:"Pechuga a la plancha (ref.)",cant:"180 g",p:41,c:0,g:4,k:198},
          {ing:"Huevos enteros",cant:"2 und",p:12,c:1,g:10,k:148},
          {ing:"Yogur Quark postre",cant:"150 g",p:18,c:6,g:0,k:99},
        ],
        nota:"✅ Cena más proteica que en el plan normal porque solo son 3 comidas. Usá la calculadora para otras partes.",tipo:"ok",metaPollo:41},
      {emoji:"🥚",label:"Huevo",
        plato:[
          {ing:"Arroz cocido o camote",cant:"150 g",p:4,c:42,g:0,k:185},
          {ing:"Huevos enteros",cant:"9 und",p:54,c:3,g:45,k:666},
          {ing:"Yogur Quark postre",cant:"150 g",p:18,c:6,g:0,k:99},
        ],
        nota:"✅ 76g proteína total — misma meta que con pollo. 9 huevos reemplazan el pollo completo.",tipo:"warn",metaPollo:null},
      {emoji:"🐟",label:"Atún",
        plato:[
          {ing:"Arroz cocido o camote",cant:"150 g",p:4,c:42,g:0,k:185},
          {ing:"Atún en lata al agua",cant:"170 g (1 lata grande)",p:40,c:0,g:2,k:178},
          {ing:"Huevos enteros",cant:"2 und",p:12,c:1,g:10,k:148},
          {ing:"Yogur Quark postre",cant:"150 g",p:18,c:6,g:0,k:99},
        ],
        nota:"🐟 Rapidísima de preparar post-entreno. Atún + huevo + Quark.",tipo:"ok",metaPollo:null},
    ]},
];

