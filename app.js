import { DECK_META, SLIDES } from './slides-data.js';
import { SoundLabEngine } from './audio-engine.js';

/* ==========================================================================
   STATE & DOM REFERENCES
   ========================================================================== */
const audio = new SoundLabEngine();

const state = {
  index: 0,
  isTransitioning: false,
  stepsRevealed: {},   // { [slideId]: number }
  mythsOpen: {},       // { [slideId]: boolean }
  poll: { a: 0, b: 0 }, // Slide 04 Frisson poll
  wundtValue: 50,      // Slide 03 slider (0..100)
  selectedWaveMode: 'octave', // Slide 02 displayed wave even when paused
};

const elContainer = document.getElementById('slides-container');
const elStage = document.getElementById('deck-stage');
const elCounter = document.getElementById('slide-counter');
const elProgress = document.getElementById('progress-fill');
const elBtnPrev = document.getElementById('btn-prev');
const elBtnNext = document.getElementById('btn-next');
const elBtnStep = document.getElementById('btn-step');
const elStepLabel = document.getElementById('step-pill-label');
const elBtnMute = document.getElementById('btn-mute');
const elMuteLabel = document.getElementById('mute-label');
const elBtnFs = document.getElementById('btn-fullscreen');
const elAnnouncer = document.getElementById('live-announcer');

let oscRafId = null;
let oscPhase = 0;
let groovePulseRafId = null;

/* ==========================================================================
   HELPERS
   ========================================================================== */
function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function announce(msg) {
  if (!elAnnouncer) return;
  elAnnouncer.textContent = '';
  requestAnimationFrame(() => {
    elAnnouncer.textContent = msg;
  });
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isMythSlide(slide) {
  return (
    slide.type === 'myth-groove' ||
    slide.type === 'myth-fury' ||
    slide.type === 'myth-mozart'
  );
}

function getMaxSteps(slide) {
  if (isMythSlide(slide)) return 2;
  switch (slide.type) {
    case 'frisson':
      return 2;
    case 'filters':
      return 3;
    case 'age-curve':
      return 2;
    case 'closing':
      return 2;
    default:
      return 1;
  }
}

/* ==========================================================================
   SVG GRAPHICS & DIAGRAMS
   ========================================================================== */
function getSvgIcon(name) {
  const icons = {
    play: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor"/></svg>`,
    stop: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  };
  return icons[name] || '';
}

function renderCoverArtSvg() {
  return `
    <svg class="cover-svg" viewBox="0 0 320 320" role="img" aria-label="Diagrama minimalista de ondas acústicas sincronizadas con un pulso neural en verde lima">
      <rect x="16" y="16" width="288" height="288" rx="28" fill="#18181B"/>
      <circle cx="160" cy="160" r="112" fill="none" stroke="#F7F5F0" stroke-opacity="0.14" stroke-width="1.4"/>
      <circle cx="160" cy="160" r="82" fill="none" stroke="#F7F5F0" stroke-opacity="0.22" stroke-width="1.4"/>
      <circle cx="160" cy="160" r="52" fill="none" stroke="#F7F5F0" stroke-opacity="0.32" stroke-width="1.4"/>
      <path d="M36 160 H92 L110 118 L134 206 L160 88 L186 214 L208 134 L226 160 H284" fill="none" stroke="#C6F600" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="160" cy="88" r="6" fill="#C6F600"/>
      <text x="160" y="276" text-anchor="middle" fill="#F7F5F0" fill-opacity="0.72" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600" letter-spacing="1.6">220 Hz → DOPAMINA</text>
    </svg>
  `;
}

function getWundtPoint(val) {
  // Mapea slider 0..100 a coordenadas SVG (x: 54..466, curva gaussiana invertida y: 184..42)
  const t = Math.max(0, Math.min(100, Number(val))) / 100;
  const x = 54 + t * 412;
  const norm = (t - 0.5) / 0.34;
  const bell = Math.exp(-0.5 * norm * norm);
  const y = 186 - bell * 138;
  return { x, y };
}

function renderWundtSvg(val) {
  // Generamos la curva suave con la misma ecuación para que el punto viaje exacto sobre ella
  const samples = [];
  for (let i = 0; i <= 50; i++) {
    const p = getWundtPoint(i * 2);
    samples.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  const pt = getWundtPoint(val);

  return `
    <svg class="wundt-svg" id="wundt-svg" viewBox="0 0 520 230" role="img" aria-label="Gráfica de Curva de Wundt en U invertida: placer según complejidad y sorpresa">
      <!-- Zona dulce sombreada -->
      <rect x="190" y="10" width="140" height="184" rx="8" fill="#18181B" fill-opacity="0.06"/>
      <text x="260" y="25" text-anchor="middle" fill="#52525B" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">ZONA DOPAMINA</text>

      <!-- Ejes -->
      <line x1="48" y1="194" x2="480" y2="194" stroke="#18181B" stroke-width="1.8"/>
      <line x1="48" y1="26" x2="48" y2="194" stroke="#18181B" stroke-width="1.8"/>

      <!-- Etiquetas de ejes -->
      <text x="264" y="220" text-anchor="middle" fill="#52525B" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600">COMPLEJIDAD / SORPRESA →</text>
      <text x="18" y="114" text-anchor="middle" fill="#52525B" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600" transform="rotate(-90 18 114)">PLACER ↑</text>

      <!-- Curva en U invertida -->
      <path d="${samples.join(' ')}" fill="none" stroke="#18181B" stroke-width="4" stroke-linecap="round"/>

      <!-- Línea guía vertical y marcador móvil -->
      <line id="wundt-guide" x1="${pt.x.toFixed(1)}" y1="${pt.y.toFixed(1)}" x2="${pt.x.toFixed(1)}" y2="194" stroke="#18181B" stroke-dasharray="4 4" stroke-width="1.5"/>
      <circle id="wundt-dot-outer" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="12" fill="#18181B"/>
      <circle id="wundt-dot-inner" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="6.5" fill="#C6F600"/>
    </svg>
  `;
}

function renderAgeCurveSvg(slideId) {
  return `
    <svg class="age-svg" viewBox="0 0 760 250" role="img" aria-label="Gráfica de tendencia: pico de descubrimiento musical entre 15 y 24 años y caída después de los 30 a 33 años">
      <!-- Líneas guía horizontales -->
      <line x1="64" y1="54" x2="716" y2="54" stroke="#F7F5F0" stroke-opacity="0.12" stroke-width="1"/>
      <line x1="64" y1="126" x2="716" y2="126" stroke="#F7F5F0" stroke-opacity="0.12" stroke-width="1"/>
      <line x1="64" y1="198" x2="716" y2="198" stroke="#F7F5F0" stroke-opacity="0.28" stroke-width="1.5"/>

      <!-- Banda pico adolescente (15-24) -->
      <rect x="165" y="34" width="165" height="164" rx="8" fill="#C6F600" fill-opacity="0.11"/>

      <!-- Curva estilizada de descubrimiento -->
      <path
        d="M 74 148 C 125 110, 175 48, 245 48 C 315 48, 365 88, 430 144 C 485 182, 575 188, 704 190"
        fill="none"
        stroke="#C6F600"
        stroke-width="4.5"
        stroke-linecap="round"
      />

      <!-- Punto Pico 15–24 -->
      <circle cx="245" cy="48" r="8" fill="#C6F600"/>
      <text x="245" y="26" text-anchor="middle" fill="#C6F600" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">PICO: 15–24 AÑOS</text>

      <!-- Punto Caída 30–33 (revelable con Espacio) -->
      <g class="age-drop-group" data-step-item="${slideId}" data-step-index="2">
        <line x1="430" y1="68" x2="430" y2="198" stroke="#F7F5F0" stroke-opacity="0.45" stroke-dasharray="4 4" stroke-width="1.5"/>
        <circle cx="430" cy="144" r="8" fill="#F7F5F0"/>
        <rect x="444" y="96" width="244" height="50" rx="8" fill="#C6F600"/>
        <text x="458" y="117" fill="#18181B" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">30–33 AÑOS · PARÁLISIS</text>
        <text x="458" y="135" fill="#18181B" font-family="Inter, sans-serif" font-size="12" font-weight="600">Cae la búsqueda de música nueva</text>
      </g>

      <!-- Etiquetas de edad eje X -->
      <text x="74" y="224" text-anchor="middle" fill="#F7F5F0" fill-opacity="0.72" font-family="JetBrains Mono, monospace" font-size="12">12</text>
      <text x="245" y="224" text-anchor="middle" fill="#C6F600" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">15–24</text>
      <text x="430" y="224" text-anchor="middle" fill="#F7F5F0" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">30–33</text>
      <text x="570" y="224" text-anchor="middle" fill="#F7F5F0" fill-opacity="0.72" font-family="JetBrains Mono, monospace" font-size="12">40</text>
      <text x="704" y="224" text-anchor="middle" fill="#F7F5F0" fill-opacity="0.72" font-family="JetBrains Mono, monospace" font-size="12">50+</text>
    </svg>
  `;
}

/* ==========================================================================
   SLIDE TEMPLATES
   ========================================================================== */
function renderHeader(slide) {
  return `
    <header class="slide-header">
      <div class="slide-kicker">
        <span class="kicker-dot" aria-hidden="true"></span>
        <span>${escapeHtml(slide.kicker)}</span>
      </div>
      <div class="slide-index-badge">${slide.number} / ${String(SLIDES.length).padStart(2, '0')}</div>
    </header>
  `;
}

function renderMythVsReality(slide) {
  const panelId = `myth-panel-${slide.id}`;
  return `
    <div class="myth-box">
      <div class="myth-box-left">
        <span class="myth-kicker">MITO COMÚN</span>
        <p class="myth-quote">${escapeHtml(slide.myth)}</p>
      </div>
    </div>

    <div class="myth-shell" data-myth-shell="${slide.id}">
      <button
        type="button"
        class="myth-trigger"
        data-myth-toggle="${slide.id}"
        aria-expanded="false"
        aria-controls="${panelId}"
      >
        <span class="myth-trigger-left">
          <span class="myth-dot" aria-hidden="true"></span>
          <span data-myth-label="${slide.id}">Revelar realidad neurocientífica</span>
        </span>
        <span class="myth-hint">Espacio</span>
      </button>

      <div class="myth-grid" id="${panelId}">
        <div class="myth-inner">
          <div class="myth-content">
            <span class="lime-tag">${escapeHtml(slide.realityBadge)}</span>
            <p class="myth-reality-text">${escapeHtml(slide.reality)}</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderSlideBody(slide) {
  switch (slide.type) {
    case 'cover':
      return `
        <div class="cover-layout">
          <div>
            <h1 class="cover-title">
              ${escapeHtml(slide.titleBefore)}<span class="cover-accent">${escapeHtml(slide.titleAccent)}</span>${escapeHtml(slide.titleAfter)}
            </h1>
            <p class="cover-subtitle">${escapeHtml(slide.subtitle)}</p>
            <div class="cover-meta-row">
              ${slide.meta
                .map(
                  (m) => `
                <div class="cover-meta-item">
                  <span class="cover-meta-label">${escapeHtml(m.label)}</span>
                  <span class="cover-meta-value">${escapeHtml(m.value)}</span>
                </div>`
                )
                .join('')}
            </div>
          </div>
          <div class="cover-art">
            ${renderCoverArtSvg()}
          </div>
        </div>
      `;

    case 'consonance':
      return `
        <h2 class="consonance-headline">
          ${escapeHtml(slide.headlineBefore)}<span class="consonance-accent">${escapeHtml(slide.headlineAccent)}</span>
        </h2>

        <div class="osc-monitor" aria-label="Osciloscopio de interferencia de ondas en tiempo real">
          <div class="osc-topbar">
            <span class="osc-ratio-badge" id="osc-ratio-badge">PROPORCIÓN 2 : 1</span>
            <span class="osc-hz-readout" id="osc-hz-readout">220 Hz + 440 Hz · En espera (pulsa un botón)</span>
          </div>
          <canvas class="osc-canvas" id="osc-canvas" width="900" height="200"></canvas>
        </div>

        <div class="interval-grid" role="group" aria-label="Pares de frecuencias sobre 220 Hz">
          ${slide.intervals
            .map(
              (item) => `
            <button
              type="button"
              class="interval-btn"
              data-interval="${item.id}"
              aria-pressed="false"
            >
              <div class="interval-btn-top">
                <span class="interval-name">${escapeHtml(item.label)}</span>
                <span class="interval-key">[${item.key}]</span>
              </div>
              <span class="interval-desc">${escapeHtml(item.desc)} · ${escapeHtml(item.hz)}</span>
            </button>`
            )
            .join('')}
        </div>
      `;

    case 'wundt': {
      const activeZone = slide.zones[1];
      return `
        <div class="matrix-top">
          <h2 class="slide-h2">${escapeHtml(slide.title)}</h2>
          <span class="rigor-pill">${escapeHtml(slide.curveTag)}</span>
        </div>

        <div class="wundt-layout">
          <div class="wundt-chart-card">
            ${renderWundtSvg(state.wundtValue)}
          </div>

          <div class="wundt-controls-card">
            <div class="wundt-zone-pills" role="group" aria-label="Zonas rápidas de la curva">
              ${slide.zones
                .map(
                  (z, idx) => `
                <button
                  type="button"
                  class="zone-pill-btn${idx === 1 ? ' is-active' : ''}"
                  data-wundt-preset="${z.value}"
                  data-zone-id="${z.id}"
                >
                  ${escapeHtml(z.tag)}
                </button>`
                )
                .join('')}
            </div>

            <div>
              <label for="wundt-range" class="myth-kicker">NIVEL DE SORPRESA MUSICAL</label>
              <input
                type="range"
                id="wundt-range"
                class="wundt-slider"
                min="0"
                max="100"
                step="1"
                value="${state.wundtValue}"
                aria-valuetext="${escapeHtml(activeZone.title)} (${escapeHtml(activeZone.tag)})"
              >
            </div>

            <div class="wundt-status-box is-sweet" id="wundt-status-box">
              <div class="wundt-zone-title">
                <span id="wundt-zone-title">${escapeHtml(activeZone.title)}</span>
                <span class="lime-tag" id="wundt-zone-tag">${escapeHtml(activeZone.tag)}</span>
              </div>
              <p class="wundt-zone-detail" id="wundt-zone-detail">${escapeHtml(activeZone.detail)}</p>
            </div>

            <button type="button" class="wundt-play-btn" id="btn-wundt-play">
              <span id="wundt-play-icon">${getSvgIcon('play')}</span>
              <span id="wundt-play-text">Escuchar patrón en esta zona</span>
            </button>
          </div>
        </div>
      `;
    }

    case 'frisson':
      return `
        <div class="frisson-hero">
          <span class="frisson-stat">${escapeHtml(slide.bigStat)}</span>
          <h2 class="frisson-lead">${escapeHtml(slide.headline)}</h2>
        </div>

        <div class="phase-2">
          <button type="button" class="phase-card" data-step-item="${slide.id}" data-step-index="1">
            <span class="phase-num">FASE ${escapeHtml(slide.phases[0].num)}</span>
            <span class="phase-title">${escapeHtml(slide.phases[0].title)}</span>
            <span class="phase-detail">${escapeHtml(slide.phases[0].detail)}</span>
          </button>

          <div class="phase-arrow" data-step-item="${slide.id}" data-step-index="2" aria-hidden="true">
            ${getSvgIcon('arrowRight')}
          </div>

          <button type="button" class="phase-card is-accent" data-step-item="${slide.id}" data-step-index="2">
            <span class="phase-num">FASE ${escapeHtml(slide.phases[1].num)}</span>
            <span class="phase-title">${escapeHtml(slide.phases[1].title)}</span>
            <span class="phase-detail">${escapeHtml(slide.phases[1].detail)}</span>
          </button>
        </div>

        <div class="poll-module" role="region" aria-label="Encuesta en vivo sobre escalofrío musical">
          <div class="poll-controls">
            <div class="poll-btns">
              <button type="button" class="poll-btn poll-btn--a" data-poll="a">
                <span>${escapeHtml(slide.poll.optA)}</span>
                <span class="poll-count" id="poll-count-a">0</span>
              </button>
              <button type="button" class="poll-btn poll-btn--b" data-poll="b">
                <span>${escapeHtml(slide.poll.optB)}</span>
                <span class="poll-count" id="poll-count-b">0</span>
              </button>
            </div>
            <div class="poll-meta">
              <span id="poll-readout">Encuesta del grupo · sin votos</span>
              <button type="button" class="poll-reset" id="poll-reset">Reiniciar</button>
            </div>
          </div>
          <div class="poll-track" aria-hidden="true">
            <div class="poll-fill-a" id="poll-fill-a"></div>
            <div class="poll-fill-b" id="poll-fill-b"></div>
          </div>
        </div>
      `;

    case 'filters':
      return `
        <h2 class="slide-h2">${escapeHtml(slide.title)}</h2>

        <div class="filters-grid">
          ${slide.columns
            .map(
              (col, idx) => `
            <button
              type="button"
              class="filter-col${col.accent ? ' is-accent' : ''}"
              data-step-item="${slide.id}"
              data-step-index="${idx + 1}"
            >
              <span class="filter-num">${escapeHtml(col.num)}</span>
              <div>
                <div class="filter-tag">${escapeHtml(col.tag)} · ${escapeHtml(col.term)}</div>
                <h3 class="filter-title">${escapeHtml(col.title)}</h3>
                <p class="filter-fact">${escapeHtml(col.fact)}</p>
              </div>
            </button>`
            )
            .join('')}
        </div>
      `;

    case 'age-curve':
      return `
        <h2 class="slide-h2">${escapeHtml(slide.title)}</h2>

        <div class="age-chart-shell">
          <div class="age-chart-top">
            <span class="lime-tag">APERTURA A MÚSICA NUEVA POR EDAD</span>
            <span class="osc-hz-readout">${escapeHtml(slide.rigorNote)}</span>
          </div>
          ${renderAgeCurveSvg(slide.id)}
        </div>
      `;

    case 'music-matrix':
      return `
        <div class="matrix-top">
          <h2 class="slide-h2">${escapeHtml(slide.title)}</h2>
          <span class="rigor-pill">${escapeHtml(slide.rigorNote)}</span>
        </div>

        <div class="matrix-2x2">
          ${slide.quadrants
            .map(
              (q) => `
            <article class="matrix-cell">
              <div class="matrix-cell-head">
                <h3 class="matrix-title">${escapeHtml(q.title)}</h3>
                <span class="matrix-code" aria-hidden="true">${escapeHtml(q.code)}</span>
              </div>
              <p class="matrix-traits">${escapeHtml(q.traits)}</p>
              <div class="matrix-examples">${escapeHtml(q.examples)}</div>
            </article>`
            )
            .join('')}
        </div>
      `;

    case 'section-divider':
      return `
        <div class="divider-layout">
          <div><span class="lime-tag">BLOQUE 03 · NEUROCIENCIA SIN ETIQUETAS</span></div>
          <h2 class="divider-title">${escapeHtml(slide.title)}</h2>

          <div class="divider-vars-block">
            <span class="divider-vars-label">${escapeHtml(slide.leadLabel)}</span>
            <div class="vars-4">
              ${slide.tags
                .map(
                  (t) => `
                <div class="var-chip">
                  <span class="var-chip-num">${escapeHtml(t.num)}</span>
                  <span class="var-chip-name">${escapeHtml(t.label)}</span>
                </div>`
                )
                .join('')}
            </div>
          </div>
        </div>
      `;

    case 'myth-groove':
      return `
        <h2 class="slide-h2">${escapeHtml(slide.title)}</h2>

        <div class="myth-stack">
          <div class="groove-console" id="groove-console" role="region" aria-label="Demostración sonora de pulso y sub-bajo">
            <div class="groove-left">
              <button type="button" class="groove-play-btn" id="btn-groove-toggle">
                <span id="groove-play-icon">${getSvgIcon('play')}</span>
                <span id="groove-play-label">Iniciar pulso (${escapeHtml(slide.grooveBpm)})</span>
              </button>

              <div class="sub-toggle-group" role="group" aria-label="Interruptor de sub-bajo">
                <button type="button" class="sub-opt-btn" data-sub-mode="off" aria-pressed="true">
                  Sin sub-bajo
                </button>
                <button type="button" class="sub-opt-btn" data-sub-mode="on" aria-pressed="false">
                  Con sub-bajo (55–60 Hz)
                </button>
              </div>
            </div>

            <div class="sub-thump-indicator">
              <span class="thump-ring" aria-hidden="true"></span>
              <span id="groove-sub-status">Filtro agudo · sin golpe grave</span>
            </div>
          </div>

          ${renderMythVsReality(slide)}
        </div>
      `;

    case 'myth-fury':
      return `
        <h2 class="slide-h2">${escapeHtml(slide.title)}</h2>

        <div class="myth-stack">
          <div class="equation-row" aria-label="Alta energía más textura saturada igual a catarsis">
            ${slide.equation
              .map((item) =>
                item.op
                  ? `<span class="eq-op" aria-hidden="true">${escapeHtml(item.op)}</span>`
                  : `
                <div class="eq-card${item.accent ? ' is-accent' : ''}">
                  <div class="eq-title">${escapeHtml(item.label)}</div>
                  <div class="eq-sub">${escapeHtml(item.sub)}</div>
                </div>`
              )
              .join('')}
          </div>

          ${renderMythVsReality(slide)}
        </div>
      `;

    case 'myth-mozart':
      return `
        <h2 class="slide-h2">${escapeHtml(slide.title)}</h2>

        <div class="myth-stack">
          <div class="channels-2">
            ${slide.channels
              .map(
                (ch) => `
              <article class="channel-card ${ch.tone === 'charcoal' ? 'channel-charcoal' : 'channel-sand'}">
                <span class="channel-tag">${escapeHtml(ch.tag)}</span>
                <p class="channel-effect">${escapeHtml(ch.effect)}</p>
              </article>`
              )
              .join('')}
          </div>

          ${renderMythVsReality(slide)}
        </div>
      `;

    case 'closing':
      return `
        <div class="closing-split">
          <section class="sad-music-card" aria-label="Baladas y música triste">
            <span class="sad-kicker">${escapeHtml(slide.topBadge)}</span>
            <h2 class="sad-title">${escapeHtml(slide.topTitle)}</h2>
            <p class="sad-summary">${escapeHtml(slide.topSummary)}</p>
          </section>

          <section
            class="closing-question"
            data-step-item="${slide.id}"
            data-step-index="2"
            aria-label="Pregunta disparadora para el grupo"
          >
            <div><span class="lime-tag">${escapeHtml(slide.questionLabel)}</span></div>
            <p class="closing-question-text">${escapeHtml(slide.question)}</p>
          </section>
        </div>
      `;

    default:
      return '';
  }
}

/* ==========================================================================
   BUILD DECK & VISUAL SYNC
   ========================================================================== */
function buildDeck() {
  const frag = document.createDocumentFragment();

  SLIDES.forEach((slide, idx) => {
    state.stepsRevealed[slide.id] = 1;
    if (isMythSlide(slide)) {
      state.mythsOpen[slide.id] = false;
    }

    const section = document.createElement('section');
    section.className = `slide${slide.type === 'section-divider' ? ' slide--dark' : ''}`;
    section.id = slide.id;
    section.dataset.slideIndex = String(idx);
    section.setAttribute('aria-label', `Diapositiva ${slide.number} de ${SLIDES.length}`);
    if (idx !== 0) section.hidden = true;

    section.innerHTML = `
      ${renderHeader(slide)}
      <div class="slide-body">
        ${renderSlideBody(slide)}
      </div>
    `;

    frag.appendChild(section);
  });

  elContainer.innerHTML = '';
  elContainer.appendChild(frag);

  SLIDES.forEach((slide) => syncStepVisuals(slide));
  syncWundtVisuals(state.wundtValue);
  drawOscilloscopeFrame(0);
}

/* ==========================================================================
   SLIDE 02: REAL-TIME CANVAS OSCILLOSCOPE
   ========================================================================== */
function drawOscilloscopeFrame(phaseOffset = 0) {
  const canvas = document.getElementById('osc-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const mid = h / 2;

  ctx.clearRect(0, 0, w, h);

  // Sutil retícula de fondo
  ctx.strokeStyle = 'rgba(247, 245, 240, 0.1)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, mid);
  ctx.lineTo(w, mid);
  ctx.stroke();

  const mode = audio.activeIntervalMode || state.selectedWaveMode || 'octave';
  const { f1, f2 } = audio.getIntervalFrequencies(mode);
  const r1 = 1;
  const r2 = f2 / f1;

  // Para que el batimiento de 16:15 sea claramente visible en la ventana espacial,
  // mostramos suficientes ciclos cuando es disonante.
  const cycles = mode === 'dissonant' ? 13.5 : 4.0;

  // Onda 1 y Onda 2 individuales tenues
  const drawSingle = (ratio, alpha) => {
    ctx.strokeStyle = `rgba(247, 245, 240, ${alpha})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const t = (x / w) * Math.PI * 2 * cycles;
      const y = mid - Math.sin(t * ratio + phaseOffset * ratio) * (h * 0.19);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  drawSingle(r1, 0.2);
  drawSingle(r2, 0.2);

  // Onda resultante (suma física) en verde lima vibrante sobre fondo carbón
  ctx.strokeStyle = '#C6F600';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 2) {
    const t = (x / w) * Math.PI * 2 * cycles;
    const sum =
      Math.sin(t * r1 + phaseOffset * r1) +
      Math.sin(t * r2 + phaseOffset * r2);
    const y = mid - (sum * 0.5) * (h * 0.38);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function updateOscilloscopeLoop() {
  cancelAnimationFrame(oscRafId);
  oscRafId = null;

  const isPlaying = Boolean(audio.activeIntervalMode);
  const mode = audio.activeIntervalMode || state.selectedWaveMode || 'octave';
  const info = audio.getIntervalFrequencies(mode);

  const elBadge = document.getElementById('osc-ratio-badge');
  const elHz = document.getElementById('osc-hz-readout');
  if (elBadge) elBadge.textContent = `PROPORCIÓN ${info.ratioLabel}`;
  if (elHz) {
    elHz.textContent = isPlaying
      ? `${info.hzLabel} · SONANDO EN VIVO`
      : `${info.hzLabel} · En pausa`;
  }

  document.querySelectorAll('[data-interval]').forEach((btn) => {
    const active = audio.activeIntervalMode === btn.dataset.interval;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  if (isPlaying && !prefersReducedMotion()) {
    const tick = () => {
      if (!audio.activeIntervalMode) {
        drawOscilloscopeFrame(oscPhase);
        return;
      }
      oscPhase += 0.075;
      drawOscilloscopeFrame(oscPhase);
      oscRafId = requestAnimationFrame(tick);
    };
    oscRafId = requestAnimationFrame(tick);
  } else {
    drawOscilloscopeFrame(oscPhase);
  }
}

/* ==========================================================================
   SLIDE 03: WUNDT CURVE & SLIDER SYNC
   ========================================================================== */
function getWundtZone(val) {
  const slide = SLIDES.find((s) => s.type === 'wundt');
  const n = Number(val);
  if (n < 34) return slide.zones[0];
  if (n <= 67) return slide.zones[1];
  return slide.zones[2];
}

function syncWundtVisuals(val) {
  state.wundtValue = Number(val);
  const slider = document.getElementById('wundt-range');
  const zone = getWundtZone(val);

  if (slider) {
    slider.value = String(state.wundtValue);
    slider.style.setProperty('--slider-progress', `${state.wundtValue}%`);
    slider.setAttribute('aria-valuetext', `${zone.title} (${zone.tag})`);
  }

  const pt = getWundtPoint(state.wundtValue);
  const guide = document.getElementById('wundt-guide');
  const dotOuter = document.getElementById('wundt-dot-outer');
  const dotInner = document.getElementById('wundt-dot-inner');
  if (guide) {
    guide.setAttribute('x1', pt.x.toFixed(1));
    guide.setAttribute('x2', pt.x.toFixed(1));
    guide.setAttribute('y1', pt.y.toFixed(1));
  }
  if (dotOuter) {
    dotOuter.setAttribute('cx', pt.x.toFixed(1));
    dotOuter.setAttribute('cy', pt.y.toFixed(1));
  }
  if (dotInner) {
    dotInner.setAttribute('cx', pt.x.toFixed(1));
    dotInner.setAttribute('cy', pt.y.toFixed(1));
  }

  const box = document.getElementById('wundt-status-box');
  const titleEl = document.getElementById('wundt-zone-title');
  const tagEl = document.getElementById('wundt-zone-tag');
  const detailEl = document.getElementById('wundt-zone-detail');

  if (box) box.classList.toggle('is-sweet', zone.id === 'sweet');
  if (titleEl) titleEl.textContent = zone.title;
  if (tagEl) tagEl.textContent = zone.tag;
  if (detailEl) detailEl.textContent = zone.detail;

  document.querySelectorAll('[data-zone-id]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.zoneId === zone.id);
  });
}

/* ==========================================================================
   SLIDE 04: FRISSON POLL
   ========================================================================== */
function updatePollUI() {
  const total = state.poll.a + state.poll.b;
  const pctA = total === 0 ? 50 : Math.round((state.poll.a / total) * 100);
  const pctB = total === 0 ? 50 : 100 - pctA;

  const cA = document.getElementById('poll-count-a');
  const cB = document.getElementById('poll-count-b');
  const readout = document.getElementById('poll-readout');
  const fillA = document.getElementById('poll-fill-a');
  const fillB = document.getElementById('poll-fill-b');

  if (cA) cA.textContent = String(state.poll.a);
  if (cB) cB.textContent = String(state.poll.b);
  if (readout) {
    readout.textContent =
      total === 0
        ? 'Encuesta del grupo · sin votos'
        : `Sí me pasa ${pctA}% · Casi nunca ${pctB}% (${total})`;
  }
  if (fillA) {
    fillA.style.width = `${pctA}%`;
    fillA.classList.toggle('is-leading', total > 0 && state.poll.a >= state.poll.b);
  }
  if (fillB) {
    fillB.classList.toggle('is-leading', total > 0 && state.poll.b > state.poll.a);
  }
}

/* ==========================================================================
   SLIDE 09–11: MYTH VS. REALITY & GROOVE CONSOLE SYNC
   ========================================================================== */
function setMythOpen(slideId, open) {
  state.mythsOpen[slideId] = open;
  state.stepsRevealed[slideId] = open ? 2 : 1;

  const shell = document.querySelector(`[data-myth-shell="${slideId}"]`);
  const btn = document.querySelector(`[data-myth-toggle="${slideId}"]`);
  const label = document.querySelector(`[data-myth-label="${slideId}"]`);

  if (shell) shell.classList.toggle('is-open', open);
  if (btn) btn.setAttribute('aria-expanded', String(open));
  if (label) {
    label.textContent = open
      ? 'Ocultar realidad'
      : 'Revelar realidad neurocientífica';
  }

  const slide = SLIDES.find((s) => s.id === slideId);
  if (open && slide) {
    announce(`Realidad revelada: ${slide.realityBadge}. ${slide.reality}`);
  }
  syncChrome();
}

function syncAudioControlsUI(audioState) {
  // Mute global
  elBtnMute.setAttribute('aria-pressed', String(audioState.muted));
  elBtnMute.setAttribute(
    'aria-label',
    audioState.muted ? 'Activar audio global (Tecla M)' : 'Silenciar audio global (Tecla M)'
  );
  if (elMuteLabel) elMuteLabel.textContent = audioState.muted ? 'Silencio' : 'Audio';

  // Slide 02 Oscilloscope
  updateOscilloscopeLoop();

  // Slide 03 Wundt play button
  const wBtn = document.getElementById('btn-wundt-play');
  const wIcon = document.getElementById('wundt-play-icon');
  const wText = document.getElementById('wundt-play-text');
  if (wBtn && wIcon && wText) {
    wBtn.classList.toggle('is-playing', audioState.wundtPlaying);
    wIcon.innerHTML = getSvgIcon(audioState.wundtPlaying ? 'stop' : 'play');
    wText.textContent = audioState.wundtPlaying
      ? 'Detener secuencia'
      : 'Escuchar patrón en esta zona';
  }

  // Slide 09 Groove console
  const gConsole = document.getElementById('groove-console');
  const gIcon = document.getElementById('groove-play-icon');
  const gLabel = document.getElementById('groove-play-label');
  const gStatus = document.getElementById('groove-sub-status');

  if (gConsole) {
    gConsole.classList.toggle('is-sub-on', audioState.subBassEnabled);
  }
  if (gIcon && gLabel) {
    gIcon.innerHTML = getSvgIcon(audioState.groovePlaying ? 'stop' : 'play');
    gLabel.textContent = audioState.groovePlaying
      ? 'Detener pulso'
      : 'Iniciar pulso (108 BPM)';
  }
  if (gStatus) {
    gStatus.textContent = audioState.subBassEnabled
      ? 'Sub-bajo 55–60 Hz ACTIVO (pulso motor)'
      : 'Filtro agudo · sin golpe grave';
  }

  document.querySelectorAll('[data-sub-mode]').forEach((btn) => {
    const isOn = btn.dataset.subMode === 'on';
    btn.setAttribute('aria-pressed', String(isOn === audioState.subBassEnabled));
  });

  cancelAnimationFrame(groovePulseRafId);
  if (audioState.groovePlaying && audioState.subBassEnabled && !prefersReducedMotion()) {
    const pulseLoop = () => {
      if (!audio.groovePlaying || !audio.subBassEnabled) {
        gConsole?.classList.remove('is-pulsing');
        return;
      }
      const elapsed = performance.now() - audio.lastBeatPulse;
      gConsole?.classList.toggle('is-pulsing', elapsed >= 0 && elapsed < 120);
      groovePulseRafId = requestAnimationFrame(pulseLoop);
    };
    groovePulseRafId = requestAnimationFrame(pulseLoop);
  } else {
    gConsole?.classList.remove('is-pulsing');
  }
}

audio.onStateChange = syncAudioControlsUI;

/* ==========================================================================
   STEP REVEAL & SLIDE NAVIGATION
   ========================================================================== */
function syncStepVisuals(slide) {
  const current = state.stepsRevealed[slide.id] || 1;
  document.querySelectorAll(`[data-step-item="${slide.id}"]`).forEach((el) => {
    const idx = Number(el.dataset.stepIndex) || 1;
    el.classList.toggle('is-revealed', idx <= current);
  });
}

function revealNextStep() {
  const slide = SLIDES[state.index];
  if (!slide) return false;

  if (isMythSlide(slide)) {
    setMythOpen(slide.id, !state.mythsOpen[slide.id]);
    return true;
  }

  const max = getMaxSteps(slide);
  if (max <= 1) return false;

  const current = state.stepsRevealed[slide.id] || 1;
  if (current < max) {
    state.stepsRevealed[slide.id] = current + 1;
    syncStepVisuals(slide);
    syncChrome();
    announce(`Paso ${current + 1} de ${max} revelado.`);
    return true;
  }
  return false;
}

function syncChrome() {
  const slide = SLIDES[state.index];
  const total = SLIDES.length;
  const numStr = `${slide.number} / ${String(total).padStart(2, '0')}`;

  elCounter.textContent = numStr;
  elProgress.style.width = `${((state.index + 1) / total) * 100}%`;

  elBtnPrev.disabled = state.index === 0;
  elBtnNext.disabled = state.index === total - 1;

  const max = getMaxSteps(slide);
  const current = state.stepsRevealed[slide.id] || 1;

  if (isMythSlide(slide)) {
    elBtnStep.hidden = false;
    elStepLabel.textContent = state.mythsOpen[slide.id] ? 'Ocultar' : 'Realidad';
  } else if (max > 1 && current < max) {
    elBtnStep.hidden = false;
    elStepLabel.textContent = slide.stepPrompt || 'Revelar';
  } else {
    elBtnStep.hidden = true;
  }

  const heading =
    slide.title ||
    (slide.type === 'cover'
      ? DECK_META.coverTitle
      : slide.type === 'consonance'
      ? 'Consonancia vs. Disonancia'
      : 'Frisson');
  document.title = `${numStr} — ${heading}`;
}

function goToSlide(targetIndex) {
  if (state.isTransitioning) return;
  const clamped = Math.max(0, Math.min(SLIDES.length - 1, targetIndex));
  if (clamped === state.index) return;

  // Apagado automático suave de cualquier experimento sonoro al cambiar de diapositiva
  audio.stopAll();

  const direction = clamped > state.index ? 1 : -1;
  const prevEl = elContainer.querySelector(`[data-slide-index="${state.index}"]`);
  const nextEl = elContainer.querySelector(`[data-slide-index="${clamped}"]`);
  if (!prevEl || !nextEl) return;

  const commitSwitch = () => {
    prevEl.hidden = true;
    prevEl.classList.remove('is-exiting', 'is-entering');
    state.index = clamped;
    state.isTransitioning = false;

    nextEl.style.setProperty('--nav-dir', String(direction));
    nextEl.hidden = false;

    if (!prefersReducedMotion()) {
      nextEl.classList.remove('is-entering');
      void nextEl.offsetWidth;
      nextEl.classList.add('is-entering');
      setTimeout(() => nextEl.classList.remove('is-entering'), 280);
    }

    if (SLIDES[clamped].type === 'consonance') {
      drawOscilloscopeFrame(oscPhase);
    }

    syncChrome();
    announce(`Diapositiva ${clamped + 1} de ${SLIDES.length}`);
  };

  if (prefersReducedMotion()) {
    commitSwitch();
    return;
  }

  state.isTransitioning = true;
  prevEl.style.setProperty('--nav-dir', String(direction));
  prevEl.classList.add('is-exiting');
  setTimeout(commitSwitch, 148);
}

/* ==========================================================================
   FULLSCREEN
   ========================================================================== */
function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

document.addEventListener('fullscreenchange', () => {
  const isFs = Boolean(document.fullscreenElement);
  elBtnFs.setAttribute('aria-pressed', String(isFs));
});

/* ==========================================================================
   EVENTS
   ========================================================================== */
elBtnPrev.addEventListener('click', (e) => {
  if (e.detail > 0) elBtnPrev.blur();
  goToSlide(state.index - 1);
});

elBtnNext.addEventListener('click', (e) => {
  if (e.detail > 0) elBtnNext.blur();
  goToSlide(state.index + 1);
});

elBtnStep.addEventListener('click', (e) => {
  if (e.detail > 0) elBtnStep.blur();
  revealNextStep();
});

elBtnMute.addEventListener('click', (e) => {
  if (e.detail > 0) elBtnMute.blur();
  const muted = audio.toggleMute();
  announce(muted ? 'Audio silenciado.' : 'Audio activado.');
});

elBtnFs.addEventListener('click', (e) => {
  if (e.detail > 0) elBtnFs.blur();
  toggleFullscreen();
});

elContainer.addEventListener('input', (e) => {
  if (e.target.id === 'wundt-range') {
    syncWundtVisuals(e.target.value);
  }
});

elContainer.addEventListener('click', (e) => {
  // Slide 02: Interval buttons
  const intervalBtn = e.target.closest('[data-interval]');
  if (intervalBtn) {
    if (e.detail > 0) intervalBtn.blur();
    const mode = intervalBtn.dataset.interval;
    state.selectedWaveMode = mode;
    audio.playInterval(mode);
    drawOscilloscopeFrame(oscPhase);
    return;
  }

  // Slide 03: Wundt preset zone buttons
  const presetBtn = e.target.closest('[data-wundt-preset]');
  if (presetBtn) {
    if (e.detail > 0) presetBtn.blur();
    syncWundtVisuals(Number(presetBtn.dataset.wundtPreset));
    if (audio.wundtPlaying) {
      audio.stopWundtSequence();
      audio.playWundtSequence(state.wundtValue);
    }
    return;
  }

  // Slide 03: Play Wundt pattern
  const wundtPlayBtn = e.target.closest('#btn-wundt-play');
  if (wundtPlayBtn) {
    if (e.detail > 0) wundtPlayBtn.blur();
    audio.playWundtSequence(state.wundtValue);
    return;
  }

  // Slide 04: Frisson Poll
  const pollBtn = e.target.closest('[data-poll]');
  if (pollBtn) {
    if (e.detail > 0) pollBtn.blur();
    const side = pollBtn.dataset.poll;
    if (side === 'a' || side === 'b') {
      state.poll[side] += 1;
      updatePollUI();
    }
    return;
  }

  if (e.target.closest('#poll-reset')) {
    const resetEl = e.target.closest('#poll-reset');
    if (e.detail > 0) resetEl.blur();
    state.poll = { a: 0, b: 0 };
    updatePollUI();
    return;
  }

  // Slide 09: Groove play/stop & Sub-bass toggle
  if (e.target.closest('#btn-groove-toggle')) {
    const btn = e.target.closest('#btn-groove-toggle');
    if (e.detail > 0) btn.blur();
    audio.toggleGroove();
    return;
  }

  const subBtn = e.target.closest('[data-sub-mode]');
  if (subBtn) {
    if (e.detail > 0) subBtn.blur();
    audio.setSubBass(subBtn.dataset.subMode === 'on');
    return;
  }

  // Slides 09–11: Myth vs Reality toggle
  const mythBtn = e.target.closest('[data-myth-toggle]');
  if (mythBtn) {
    if (e.detail > 0) mythBtn.blur();
    const slideId = mythBtn.dataset.mythToggle;
    setMythOpen(slideId, !state.mythsOpen[slideId]);
    return;
  }

  // Progressive step click
  const stepItem = e.target.closest('[data-step-item]');
  if (stepItem) {
    const slideId = stepItem.dataset.stepItem;
    const idx = Number(stepItem.dataset.stepIndex) || 1;
    const slide = SLIDES.find((s) => s.id === slideId);
    if (slide) {
      state.stepsRevealed[slideId] = Math.max(state.stepsRevealed[slideId] || 1, idx);
      syncStepVisuals(slide);
      syncChrome();
    }
  }
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) {
    // Allow M and F even if range slider has focus, while preserving Left/Right for range slider
    if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      audio.toggleMute();
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      toggleFullscreen();
    }
    return;
  }

  if (e.key === 'ArrowRight') {
    e.preventDefault();
    goToSlide(state.index + 1);
    return;
  }

  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    goToSlide(state.index - 1);
    return;
  }

  if (e.key === 'm' || e.key === 'M') {
    e.preventDefault();
    const muted = audio.toggleMute();
    announce(muted ? 'Audio silenciado.' : 'Audio activado.');
    return;
  }

  if (e.key === 'f' || e.key === 'F') {
    e.preventDefault();
    toggleFullscreen();
    return;
  }

  if (e.key === ' ') {
    if (e.target.closest('button, a, summary')) return;
    e.preventDefault();
    revealNextStep();
    return;
  }

  // Slide 02 shortcuts 1, 2, 3 for intervals
  if (SLIDES[state.index]?.type === 'consonance') {
    if (e.key === '1') { state.selectedWaveMode = 'octave'; audio.playInterval('octave'); }
    if (e.key === '2') { state.selectedWaveMode = 'fifth'; audio.playInterval('fifth'); }
    if (e.key === '3') { state.selectedWaveMode = 'dissonant'; audio.playInterval('dissonant'); }
  }
});

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
buildDeck();
syncChrome();
elStage.focus({ preventScroll: true });
