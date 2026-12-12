/**
 * Datos editables de la presentación:
 * "Errores, accidentes y robos: cómo nació la música que escuchas"
 *
 * Para ajustar cualquier canción o segundo exacto, edita `videoId`, `start` y `end`
 * (en segundos). El botón "Abrir en YouTube" se genera automáticamente desde esos datos.
 */

export const DECK_META = {
  title: 'Errores, accidentes y robos',
  subtitle: 'Cómo nació la música que escuchas',
  duration: '12 – 15 min',
  blocks: [
    { num: '01', label: 'Accidentes técnicos' },
    { num: '02', label: 'Juicio en vivo' },
  ],
};

export const SLIDES = [
  {
    id: 'slide-01',
    number: '01',
    type: 'cover',
    kicker: 'SESIÓN MUSICAL · EN VIVO',
    titleLines: ['Errores,', 'accidentes', 'y robos'],
    subtitle: 'Cómo nació la música que escuchas',
    meta: [
      { label: 'DURACIÓN', value: '12–15 MIN' },
      { label: 'BLOQUE 01', value: '4 ACCIDENTES' },
      { label: 'BLOQUE 02', value: '4 JUICIOS' },
    ],
  },

  {
    id: 'slide-02',
    number: '02',
    type: 'premise',
    kicker: 'PREMISA · EL GANCHO',
    headlineBefore: 'El equipo ',
    headlineAccent: 'roto',
    headlineAfter: ' suena mejor.',
    stepPrompt: 'Avanzar diagrama',
    nodes: [
      {
        num: '01',
        title: 'Falla técnica',
        caption: 'Un error, un límite o un accidente de fábrica',
        icon: 'glitch',
      },
      {
        num: '02',
        title: 'Uso indebido',
        caption: 'Alguien exagera el fallo en lugar de arreglarlo',
        icon: 'overdrive',
      },
      {
        num: '03',
        title: 'Género nuevo',
        caption: 'El defecto se vuelve el estándar de una era',
        icon: 'genre',
        accent: true,
      },
    ],
  },

  {
    id: 'slide-03',
    number: '03',
    type: 'timeline-audio',
    kicker: 'ACCIDENTE 01 · GUITARRA ELÉCTRICA',
    title: 'La Distorsión',
    bigYear: '1951—64',
    stepPrompt: 'Activar 1964',
    milestones: [
      {
        year: '1951',
        name: 'Rocket 88',
        detail: 'Amplificador dañado en carretera, rellenado con papel periódico.',
      },
      {
        year: '1964',
        name: 'The Kinks',
        detail: 'Dave Davies corta la bocina con navaja en You Really Got Me.',
        highlight: true,
      },
    ],
    tracks: [
      {
        slot: 'AUDIO',
        title: 'You Really Got Me',
        artist: 'The Kinks (1964)',
        note: 'Riff inicial · bocina cortada',
        videoId: 'fTTsY-oz6Go',
        start: 0,
        end: 15,
      },
    ],
  },

  {
    id: 'slide-04',
    number: '04',
    type: 'contrast-pad',
    kicker: 'ACCIDENTE 02 · CAJA DE RITMOS',
    title: 'Roland TR-808',
    bigYear: '1980',
    stepPrompt: 'Revelar giro',
    blocks: [
      {
        tag: '1980 · FRACASO COMERCIAL',
        headline: 'Sonaba “falsa”',
        sub: 'Descontinuada tras 3 años por no imitar una batería real.',
        tone: 'sand',
      },
      {
        tag: 'CASAS DE EMPEÑO (~$100 USD)',
        headline: 'Base del Hip-Hop, Trap y Pop',
        sub: 'Productores jóvenes compraron el “error” barato y definieron el ritmo moderno.',
        tone: 'charcoal',
      },
    ],
    track: {
      slot: 'REFERENCIA',
      title: 'Planet Rock',
      artist: 'Afrika Bambaataa & The Soulsonic Force (1982)',
      note: 'Groove clásico de TR-808',
      videoId: '9J3lwZjHenA',
      start: 8,
      end: 23,
    },
    pads: [
      { id: 'kick', key: '1', label: 'Kick 808', sub: 'Sub-grave' },
      { id: 'snare', key: '2', label: 'Snare', sub: 'Seco / Snap' },
      { id: 'cowbell', key: '3', label: 'Cowbell', sub: '540 + 800 Hz' },
    ],
  },

  {
    id: 'slide-05',
    number: '05',
    type: 'stats-compare',
    kicker: 'ACCIDENTE 03 · EL SAMPLE MÁS USADO',
    title: 'El Amen Break',
    bigYear: '1969',
    stepPrompt: 'Revelar regalías',
    stats: [
      {
        value: '6 s',
        label: 'Solo de batería',
        sub: 'The Winstons · cara B',
      },
      {
        value: 'Miles',
        label: 'De canciones',
        sub: 'Hip-Hop, Jungle, Drum & Bass',
      },
      {
        value: '$0',
        label: 'En regalías',
        sub: 'Para Gregory Coleman',
        secret: true,
        secretPrompt: '¿Cuánto cobró?',
      },
    ],
    tracks: [
      {
        slot: 'A · 1969',
        title: 'Amen, Brother',
        artist: 'The Winstons',
        note: 'El break exacto (1:26)',
        videoId: 'GxZuq57_bYM',
        start: 86,
        end: 94,
      },
      {
        slot: 'B · 1998',
        title: 'Tema de Las Chicas Superpoderosas',
        artist: 'James L. Venable / Cartoon Network',
        note: 'Mismo break acelerado',
        videoId: 'f7MiaSr-0ug',
        start: 22,
        end: 37,
      },
    ],
  },

  {
    id: 'slide-06',
    number: '06',
    type: 'steps-audio',
    kicker: 'ACCIDENTE 04 · PROCESAMIENTO VOCAL',
    title: 'De buscar petróleo al Auto-Tune',
    bigYear: '1997',
    stepPrompt: 'Avanzar evolución',
    steps: [
      {
        num: '01',
        title: 'Ondas sísmicas',
        sub: 'Tecnología para detectar yacimientos de petróleo (Andy Hildebrand)',
        icon: 'seismic',
      },
      {
        num: '02',
        title: 'Corrector invisible',
        sub: 'Herramienta secreta de estudio para afinar tomas sin notarse',
        icon: 'pitch',
      },
      {
        num: '03',
        title: 'Efecto extremo',
        sub: 'Cher · T-Pain · Trap · IA vocal actual',
        icon: 'autotune',
        accent: true,
      },
    ],
    tracks: [
      {
        slot: 'AUDIO',
        title: 'Believe',
        artist: 'Cher (1998)',
        note: 'Quiebre vocal con retune al 0',
        videoId: 'nZXRV4MezEw',
        start: 36,
        end: 51,
      },
    ],
  },

  {
    id: 'slide-07',
    number: '07',
    type: 'section-divider',
    kicker: 'BLOQUE 02 · JUICIO EN VIVO',
    title: '¿Plagio o coincidencia?',
    stepPrompt: 'Mostrar regla',
    rules: [
      { num: '01', text: 'Escuchamos A y B' },
      { num: '02', text: 'Votan plagio o coincidencia' },
      { num: '03', text: 'Revelamos el veredicto' },
    ],
  },

  {
    id: 'slide-08',
    number: '08',
    type: 'trial',
    kicker: 'CASO 01 · CALENTAMIENTO',
    partyA: 'Vanilla Ice',
    partyB: 'Queen & Bowie',
    tracks: [
      {
        slot: 'PISTA A',
        title: 'Ice Ice Baby',
        artist: 'Vanilla Ice (1990)',
        note: 'Línea de bajo inicial',
        videoId: 'rog8ou-ZepE',
        start: 0,
        end: 15,
      },
      {
        slot: 'PISTA B',
        title: 'Under Pressure',
        artist: 'Queen & David Bowie (1981)',
        note: 'Línea de bajo original',
        videoId: 'a01QQZyl-_I',
        start: 0,
        end: 15,
      },
    ],
    verdict: {
      badge: 'ACUERDO MILLONARIO',
      summary:
        'Alegó que agregó “una nota extra” en el bajo; evitó el juicio pagando un acuerdo confidencial y cediendo créditos de composición a Queen y David Bowie.',
    },
  },

  {
    id: 'slide-09',
    number: '09',
    type: 'trial',
    kicker: 'CASO 02 · POP RECIENTE',
    partyA: 'Olivia Rodrigo',
    partyB: 'Paramore',
    tracks: [
      {
        slot: 'PISTA A',
        title: 'Good 4 U',
        artist: 'Olivia Rodrigo (2021)',
        note: 'Coro principal',
        videoId: 'gNi_6U5Pm_o',
        start: 49,
        end: 64,
      },
      {
        slot: 'PISTA B',
        title: 'Misery Business',
        artist: 'Paramore (2007)',
        note: 'Coro principal',
        videoId: 'aCyGvGEtOwc',
        start: 44,
        end: 59,
      },
    ],
    verdict: {
      badge: '50% DE REGALÍAS (SIN JUICIO)',
      summary:
        'Antes de llegar a corte, cedió créditos de composición y la mitad de las regalías a Hayley Williams y Josh Farro.',
    },
  },

  {
    id: 'slide-10',
    number: '10',
    type: 'trial',
    kicker: 'CASO 03 · GIRO INESPERADO',
    partyA: 'Ed Sheeran',
    partyB: 'Marvin Gaye',
    tracks: [
      {
        slot: 'PISTA A',
        title: 'Thinking Out Loud',
        artist: 'Ed Sheeran (2014)',
        note: 'Acordes y groove inicial',
        videoId: 'lp-EO5I60KA',
        start: 0,
        end: 17,
      },
      {
        slot: 'PISTA B',
        title: "Let's Get It On",
        artist: 'Marvin Gaye (1973)',
        note: 'Acordes y groove original',
        videoId: 'tQj1kPmQXwE',
        start: 0,
        end: 17,
      },
    ],
    verdict: {
      badge: 'INOCENTE (2023)',
      summary:
        'El jurado concluyó que nadie puede apropiarse de una progresión básica de acordes que forma parte del lenguaje común de la música.',
    },
  },

  {
    id: 'slide-11',
    number: '11',
    type: 'trial-triple',
    kicker: 'CASO 04 · DEBATE VIRAL',
    partyA: 'Dua Lipa',
    partyB: 'Artikal Sound System / Miguel Bosé',
    tracks: [
      {
        slot: 'PISTA A',
        title: 'Levitating',
        artist: 'Dua Lipa (2020)',
        note: 'Coro principal',
        videoId: 'WHuBW3qKm9g',
        start: 50,
        end: 65,
      },
      {
        slot: 'PISTA B · DEMANDA',
        title: 'Live Your Life',
        artist: 'Artikal Sound System (2017)',
        note: 'Coro en disputa',
        videoId: 'IKfGeCLAsvI',
        start: 35,
        end: 50,
      },
      {
        slot: 'PISTA C · VIRAL (NO DEMANDA)',
        title: 'Don Diablo',
        artist: 'Miguel Bosé (1980)',
        note: 'Comparación viral de internet, no demanda',
        videoId: 'UCODqwgKO1w',
        start: 42,
        end: 57,
        isViralRef: true,
      },
    ],
    verdict: {
      badge: 'DEMANDA DESESTIMADA (2023)',
      summary:
        'La corte rechazó el caso de Artikal Sound System por falta de pruebas de acceso previo; los patrones rítmicos de disco-pop son de uso común.',
    },
  },

  {
    id: 'slide-12',
    number: '12',
    type: 'closing',
    kicker: 'CIERRE · DEBATE ABIERTO',
    headlineLead: 'Nada nace de cero:',
    headlineMain: 'se rompe, se recicla o se demanda.',
    stepPrompt: 'Lanzar pregunta',
    questionLabel: 'PREGUNTA PARA EL GRUPO',
    question: '¿La música con IA es el nuevo Auto-Tune o aquí sí cruzamos la línea?',
  },
];
