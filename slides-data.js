/**
 * slides-data.js
 * Contenido editable de la presentación:
 * "Tu cerebro en modo playlist: física del sonido, gustos y neurociencia"
 */

export const DECK_META = {
  deckTitle: 'Tu cerebro en modo playlist: física del sonido, gustos y neurociencia',
  coverTitle: '¿Por qué amas lo que escuchas?',
  duration: '12 – 15 min',
};

export const SLIDES = [
  {
    id: 'slide-01',
    number: '01',
    type: 'cover',
    kicker: 'SESIÓN INTERACTIVA · FÍSICA Y NEUROCIENCIA',
    titleBefore: '¿Por qué ',
    titleAccent: 'amas',
    titleAfter: ' lo que escuchas?',
    subtitle: 'Física del sonido, gustos y lo que pasa en tu cabeza',
    meta: [
      { label: 'DURACIÓN', value: '12–15 MIN' },
      { label: 'BLOQUE 01', value: 'SONIDO Y DOPAMINA' },
      { label: 'BLOQUE 02–03', value: 'GUSTOS Y MITOS' },
    ],
  },

  {
    id: 'slide-02',
    number: '02',
    type: 'consonance',
    kicker: 'BLOQUE 01 · TEORÍA DEL SONIDO EN 60 SEGUNDOS',
    headlineBefore: 'A tu cerebro le gustan las ',
    headlineAccent: 'fracciones simples.',
    baseNote: 'Base: 220 Hz (La3)',
    intervals: [
      {
        id: 'octave',
        key: '1',
        label: 'Octava (2:1)',
        hz: '220 + 440 Hz',
        desc: 'Estable · fusión total',
      },
      {
        id: 'fifth',
        key: '2',
        label: 'Quinta justa (3:2)',
        hz: '220 + 330 Hz',
        desc: 'Armonía brillante',
      },
      {
        id: 'dissonant',
        key: '3',
        label: 'Segunda menor / Tritono',
        hz: '220 + 234.7 Hz',
        desc: 'Tensión · choque físico (batimiento)',
      },
    ],
  },

  {
    id: 'slide-03',
    number: '03',
    type: 'wundt',
    kicker: 'BLOQUE 01 · PREDICCIÓN VS. SORPRESA',
    title: 'La trampa de la dopamina',
    curveTag: 'Curva de Wundt (U invertida)',
    axisX: 'Complejidad / Sorpresa →',
    axisY: '↑ Placer',
    zones: [
      {
        id: 'bored',
        range: [0, 33],
        value: 16,
        title: 'Muy predecible',
        tag: 'Aburrimiento',
        detail: 'Cero error de predicción: el cerebro desconecta la atención.',
      },
      {
        id: 'sweet',
        range: [34, 67],
        value: 50,
        title: 'Punto dulce',
        tag: 'Dopamina',
        detail: 'Patrón familiar con un giro justo a tiempo.',
      },
      {
        id: 'chaos',
        range: [68, 100],
        value: 86,
        title: 'Caos total',
        tag: 'Ruido',
        detail: 'Sin patrón reconocible: falla toda predicción.',
      },
    ],
  },

  {
    id: 'slide-04',
    number: '04',
    type: 'frisson',
    kicker: 'BLOQUE 01 · ESCALOFRÍO MUSICAL (FRISSON)',
    bigStat: '~50%',
    headline: 'de las personas sienten piel chinita con la música.',
    stepPrompt: 'Avanzar fase',
    phases: [
      {
        num: '01',
        title: 'Anticipación',
        detail: 'Antes del coro o drop (cuerpo estriado dorsal)',
      },
      {
        num: '02',
        title: 'Clímax',
        detail: 'Liberación de dopamina (núcleo accumbens)',
        accent: true,
      },
    ],
    poll: {
      optA: '+ Sí me pasa',
      optB: '+ Casi nunca',
    },
  },

  {
    id: 'slide-05',
    number: '05',
    type: 'filters',
    kicker: 'BLOQUE 02 · ¿POR QUÉ ESCUCHAMOS DISTINTO?',
    title: 'No es “buen gusto”, son 3 filtros invisibles.',
    stepPrompt: 'Mostrar siguiente filtro',
    columns: [
      {
        num: '01',
        tag: 'EDAD (12–22 AÑOS)',
        title: 'Impronta adolescente',
        term: 'Reminiscence Bump',
        fact: 'Tu cerebro fija el gusto musical mientras forma su identidad.',
      },
      {
        num: '02',
        tag: 'REPETICIÓN',
        title: 'Mera exposición',
        term: 'Familiaridad neural',
        fact: 'Lo repetido cuesta menos procesarlo y se vuelve agradable.',
      },
      {
        num: '03',
        tag: 'TRIBU',
        title: 'Señal social',
        term: 'Pertenencia grupal',
        fact: 'Escuchas lo que te conecta y sincroniza con tu entorno.',
        accent: true,
      },
    ],
  },

  {
    id: 'slide-06',
    number: '06',
    type: 'age-curve',
    kicker: 'BLOQUE 02 · PARÁLISIS MUSICAL',
    title: 'No es que la música nueva sea peor; es que tu cerebro ya cerró catálogo.',
    rigorNote: 'Tendencia aproximada según estudios de consumo en streaming',
    stepPrompt: 'Marcar caída 30–33',
    milestones: [
      { age: '15–24 años', label: 'Pico de exploración abierta' },
      { age: '30–33 años', label: 'Caída marcada: gana la nostalgia eficiente' },
    ],
  },

  {
    id: 'slide-07',
    number: '07',
    type: 'music-matrix',
    kicker: 'BLOQUE 02 · PSICOLOGÍA DIFERENCIAL (MODELO MUSIC)',
    title: 'Personalidad y música (sin horóscopos)',
    rigorNote: 'Correlaciones de tendencia, no reglas fijas.',
    quadrants: [
      {
        code: 'M',
        title: 'Meloso / Emocional',
        traits: 'Empatía alta · búsqueda de calidez',
        examples: 'R&B suave · Folk · Indie acústico',
      },
      {
        code: 'I',
        title: 'Intenso / Enérgico',
        traits: 'Apertura + descarga de activación',
        examples: 'Rock · Punk · Metal',
      },
      {
        code: 'S',
        title: 'Sofisticado / Complejo',
        traits: 'Curiosidad cognitiva · estructura rica',
        examples: 'Jazz · Clásica · Progresivo',
      },
      {
        code: 'C',
        title: 'Rítmico / Bailable',
        traits: 'Extroversión · sincronía social',
        examples: 'Hip-Hop · Electrónica · Latino · Funk',
      },
    ],
  },

  {
    id: 'slide-08',
    number: '08',
    type: 'section-divider',
    kicker: 'BLOQUE 03 · QUÉ PROVOCA CADA GÉNERO EN TU CEREBRO',
    title: 'Tu cerebro no sabe qué es “Reguetón” o “Metal”.',
    leadLabel: 'REACCIONA A 4 VARIABLES ACÚSTICAS:',
    stepPrompt: 'Iluminar variables',
    tags: [
      { num: '01', label: 'BPM' },
      { num: '02', label: 'Subgraves' },
      { num: '03', label: 'Textura' },
      { num: '04', label: 'Presencia de voz' },
    ],
  },

  {
    id: 'slide-09',
    number: '09',
    type: 'myth-groove',
    kicker: 'BLOQUE 03 · EL SECUESTRO MOTOR',
    title: 'Reguetón, Electrónica y Trap',
    myth: '“Es música simple que no activa nada.”',
    realityBadge: 'CORTEZA MOTORA + GANGLIOS BASALES',
    reality:
      'Los subgraves y el pulso constante (90–130 BPM) activan directamente los ganglios basales y la corteza motora: groove involuntario donde el cuerpo predice el golpe antes de pensar.',
    grooveBpm: '108 BPM',
  },

  {
    id: 'slide-10',
    number: '10',
    type: 'myth-fury',
    kicker: 'BLOQUE 03 · LA PARADOJA DE LA FURIA',
    title: 'Metal, Punk y Rock pesado',
    equation: [
      { label: 'Alta energía', sub: 'BPM acelerado' },
      { op: '+' },
      { label: 'Textura saturada', sub: 'Distorsión armónica' },
      { op: '=' },
      { label: 'Catarsis', sub: 'Baja la tensión', accent: true },
    ],
    myth: '“Aumenta la agresividad y el estrés.”',
    realityBadge: 'REGULACIÓN EMOCIONAL',
    reality:
      'En personas que disfrutan el género, la distorsión y la alta energía funcionan como regulación emocional: procesan la ira y reducen la tensión en lugar de dispararla.',
  },

  {
    id: 'slide-11',
    number: '11',
    type: 'myth-mozart',
    kicker: 'BLOQUE 03 · ATENCIÓN Y CORTEZA PREFRONTAL',
    title: 'Clásica, Jazz y Lo-Fi',
    channels: [
      {
        tag: 'CON LETRA (VOZ)',
        effect: 'Compite con tus áreas de lenguaje al leer o escribir.',
        tone: 'sand',
      },
      {
        tag: 'SIN LETRA / SÍNCOPA',
        effect: 'Lo-Fi y clásica liberan foco verbal; el Jazz exige predicción activa prefrontal.',
        tone: 'charcoal',
      },
    ],
    myth: '“Escuchar música clásica te vuelve más inteligente.”',
    realityBadge: 'EFECTO MOZART DESMENTIDO',
    reality:
      'El Efecto Mozart está desmentido. Al estudiar funciona la ausencia de letra (no compite con áreas de lenguaje); el Jazz, por su síncopa e improvisación, demanda mayor esfuerzo de predicción en la corteza prefrontal.',
  },

  {
    id: 'slide-12',
    number: '12',
    type: 'closing',
    kicker: 'CIERRE · MÚSICA TRISTE Y DEBATE GRUPAL',
    topBadge: 'BALADAS Y MÚSICA TRISTE',
    topTitle: 'La paradoja de llorar a gusto',
    topSummary:
      'Sin peligro real, la música triste activa empatía segura y respuestas hormonales calmantes (como la prolactina): consuelo, no daño.',
    stepPrompt: 'Lanzar pregunta al grupo',
    questionLabel: 'PREGUNTA FINAL PARA EL GRUPO',
    question:
      '¿Qué canción te da pena admitir que amas —o qué género tu cerebro simplemente no soporta— y cuál de estos mecanismos crees que es el culpable?',
  },
];
