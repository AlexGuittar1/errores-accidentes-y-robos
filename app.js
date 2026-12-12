import { DECK_META, SLIDES } from './slides-data.js';

/* ==========================================================================
   STATE & DOM REFERENCES
   ========================================================================== */
const state = {
  index: 0,
  isTransitioning: false,
  votes: {}, // { [slideId]: { plagio: number, coincidencia: number } }
  verdictsOpen: {}, // { [slideId]: boolean }
  stepsRevealed: {}, // { [slideId]: number }
};

const elContainer = document.getElementById('slides-container');
const elStage = document.getElementById('deck-stage');
const elCounter = document.getElementById('slide-counter');
const elProgress = document.getElementById('progress-fill');
const elBtnPrev = document.getElementById('btn-prev');
const elBtnNext = document.getElementById('btn-next');
const elBtnStep = document.getElementById('btn-step');
const elStepLabel = document.getElementById('step-pill-label');
const elBtnFs = document.getElementById('btn-fullscreen');
const elAnnouncer = document.getElementById('live-announcer');

const isFileProtocol = window.location.protocol === 'file:';

/* ==========================================================================
   HELPERS
   ========================================================================== */
function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function announce(message) {
  if (!elAnnouncer) return;
  elAnnouncer.textContent = '';
  requestAnimationFrame(() => {
    elAnnouncer.textContent = message;
  });
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getMaxSteps(slide) {
  switch (slide.type) {
    case 'premise':
      return slide.nodes.length; // 1 initially revealed -> 2 -> 3
    case 'timeline-audio':
      return slide.milestones.length; // 1 -> 2
    case 'contrast-pad':
      return slide.blocks.length; // 1 -> 2
    case 'stats-compare':
      return 2; // 1 (secret veiled) -> 2 ($0 revealed)
    case 'steps-audio':
      return slide.steps.length; // 1 -> 2 -> 3
    case 'section-divider':
      return slide.rules.length; // 1 -> 2 -> 3
    case 'trial':
    case 'trial-triple':
      return 2; // 1 (verdict hidden) -> 2 (verdict revealed)
    case 'closing':
      return 2; // 1 (question dimmed) -> 2 (question illuminated)
    default:
      return 1;
  }
}

/* ==========================================================================
   SVG ICONS & MINIMAL EDITORIAL DIAGRAMS (Zero Emojis)
   ========================================================================== */
function getSvgIcon(name) {
  const icons = {
    play: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor"/></svg>`,
    stop: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>`,
    external: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    glitch: `<svg class="flow-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 16h5l3-9 4 18 3-11 3 5 3-3h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><line x1="6" y1="6" x2="26" y2="26" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 3"/></svg>`,
    overdrive: `<svg class="flow-icon" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="17" r="10" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16 17l7-7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6 17a10 10 0 0 1 20 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 3"/></svg>`,
    genre: `<svg class="flow-icon" viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="13" width="3.5" height="6" rx="1.5" fill="currentColor"/><rect x="10.5" y="8" width="3.5" height="16" rx="1.5" fill="currentColor"/><rect x="17" y="4" width="3.5" height="24" rx="1.5" fill="currentColor"/><rect x="23.5" y="10" width="3.5" height="12" rx="1.5" fill="currentColor"/></svg>`,
    seismic: `<svg class="flow-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M2 16h4l2-5 3 12 3-18 3 22 3-14 2 6 2-3h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    pitch: `<svg class="flow-icon" viewBox="0 0 32 32" aria-hidden="true"><line x1="4" y1="16" x2="28" y2="16" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M4 20c4-8 8-8 12 0s8 8 12 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    autotune: `<svg class="flow-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 22h6v-8h6v-6h6v10h6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>`,
  };
  return icons[name] || '';
}

function getCoverVinylSvg() {
  return `
    <svg class="cover-svg" viewBox="0 0 320 320" role="img" aria-label="Diagrama minimalista de un disco de vinilo con un surco fracturado en verde lima">
      <circle cx="160" cy="160" r="146" fill="#18181B"/>
      <circle cx="160" cy="160" r="126" fill="none" stroke="#F7F5F0" stroke-opacity="0.16" stroke-width="1.2"/>
      <circle cx="160" cy="160" r="106" fill="none" stroke="#F7F5F0" stroke-opacity="0.16" stroke-width="1.2"/>
      <circle cx="160" cy="160" r="86" fill="none" stroke="#F7F5F0" stroke-opacity="0.22" stroke-width="1.2"/>
      <circle cx="160" cy="160" r="66" fill="none" stroke="#F7F5F0" stroke-opacity="0.26" stroke-width="1.2"/>
      <!-- Deliberate scratch / glitch vector representing creative accidents -->
      <path d="M214 48 L178 142 L202 152 L148 272" fill="none" stroke="#C6F600" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="160" cy="160" r="42" fill="#C6F600"/>
      <circle cx="160" cy="160" r="8" fill="#18181B"/>
      <text x="160" y="187" text-anchor="middle" fill="#18181B" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" letter-spacing="1.5">33 RPM</text>
    </svg>
  `;
}

function getWaveSvg(isClipped) {
  if (!isClipped) {
    return `
      <svg class="milestone-wave" viewBox="0 0 120 28" aria-hidden="true">
        <path d="M2 14 Q14 2 26 14 T50 14 T74 14 T98 14 T118 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `;
  }
  return `
    <svg class="milestone-wave" viewBox="0 0 120 28" aria-hidden="true">
      <path d="M2 14 L8 4 L24 4 L30 24 L46 24 L52 4 L68 4 L74 24 L90 24 L96 4 L112 4 L118 14" fill="none" stroke="#C6F600" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter"/>
    </svg>
  `;
}

/* ==========================================================================
   WEB AUDIO API — SYNTHESIZED ROLAND TR-808 ENGINE (Kick, Snare, Cowbell)
   ========================================================================== */
class TR808Synth {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.compressor = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.ratio.value = 4;
      this.compressor.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  createNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.4);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  playKick() {
    this.ensureContext();
    const t = this.ctx.currentTime;

    // Sub-bass sine body with classic 808 pitch drop
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.055);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.58);

    gain.gain.setValueAtTime(1.0, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.62);

    // Subtle analog punch transient
    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(220, t);
    clickOsc.frequency.exponentialRampToValueAtTime(60, t + 0.018);
    clickGain.gain.setValueAtTime(0.45, t);
    clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.02);

    osc.connect(gain);
    gain.connect(this.compressor);
    clickOsc.connect(clickGain);
    clickGain.connect(this.compressor);

    osc.start(t);
    osc.stop(t + 0.65);
    clickOsc.start(t);
    clickOsc.stop(t + 0.03);
  }

  playSnare() {
    this.ensureContext();
    const t = this.ctx.currentTime;

    // Dual-oscillator tonal body (classic 808 snare)
    [185, 330].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.09);

      gain.gain.setValueAtTime(idx === 0 ? 0.55 : 0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

      osc.connect(gain);
      gain.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.12);
    });

    // Crisp high-passed white noise snappy tail
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1700, t);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.75, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.compressor);
    noise.start(t);
    noise.stop(t + 0.21);
  }

  playCowbell() {
    this.ensureContext();
    const t = this.ctx.currentTime;

    // Exact Roland TR-808 cowbell frequencies: 540 Hz & 800 Hz square oscillators
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'square';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(540, t);
    osc2.frequency.setValueAtTime(800, t);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, t);
    bp.Q.setValueAtTime(2.6, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.8, t);
    gain.gain.exponentialRampToValueAtTime(0.18, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);

    osc1.connect(bp);
    osc2.connect(bp);
    bp.connect(gain);
    gain.connect(this.compressor);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.36);
    osc2.stop(t + 0.36);
  }

  trigger(padId) {
    if (padId === 'kick') this.playKick();
    else if (padId === 'snare') this.playSnare();
    else if (padId === 'cowbell') this.playCowbell();
  }
}

const synth808 = new TR808Synth();

/* ==========================================================================
   TEMPLATE BUILDERS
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

function renderYouTubeCard(track, slideId, idx) {
  const backupUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(track.videoId)}&t=${track.start}s`;
  const timeRange = `${formatTime(track.start)} – ${formatTime(track.end)}`;
  const cardId = `${slideId}-track-${idx}`;

  return `
    <article
      class="yt-card${track.isViralRef ? ' is-viral-ref' : ''}"
      data-yt-card="${cardId}"
      data-video-id="${escapeHtml(track.videoId)}"
      data-start="${track.start}"
      data-end="${track.end}"
      data-title="${escapeHtml(track.title)} — ${escapeHtml(track.artist)}"
    >
      <div class="yt-card-top">
        <div class="yt-meta">
          <div class="yt-slot-row">
            <span class="yt-slot">${escapeHtml(track.slot)}</span>
            <span class="yt-time">${timeRange}</span>
          </div>
          <h3 class="yt-title">${escapeHtml(track.title)}</h3>
          <p class="yt-artist">${escapeHtml(track.artist)}${track.note ? ` · ${escapeHtml(track.note)}` : ''}</p>
        </div>
      </div>

      <div class="yt-actions">
        <button
          type="button"
          class="yt-play-btn"
          data-yt-toggle="${cardId}"
          aria-expanded="false"
          aria-label="Reproducir clip ${escapeHtml(track.title)} de ${escapeHtml(track.artist)} (${timeRange})"
        >
          <span class="yt-btn-icon">${getSvgIcon('play')}</span>
          <span class="yt-btn-text">Escuchar clip</span>
        </button>

        <a
          class="yt-backup-link"
          href="${backupUrl}"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Abrir ${escapeHtml(track.title)} en YouTube en una pestaña nueva"
        >
          <span>Abrir en YouTube</span>
          ${getSvgIcon('external')}
        </a>
      </div>

      <div class="yt-embed-shell" aria-hidden="true">
        <div class="yt-embed-inner">
          <div class="yt-frame-wrap" data-yt-mount="${cardId}"></div>
          ${
            isFileProtocol
              ? `<p class="yt-file-note">Abierto desde archivo local: si YouTube bloquea el embed, usa “Abrir en YouTube” o sirve la carpeta con un servidor local.</p>`
              : ''
          }
        </div>
      </div>
    </article>
  `;
}

function renderVoteModule(slide) {
  return `
    <div class="vote-module" data-vote-module="${slide.id}" role="region" aria-label="Votación en vivo para ${escapeHtml(slide.partyA)} contra ${escapeHtml(slide.partyB)}">
      <div class="vote-controls">
        <div class="vote-btn-group">
          <button type="button" class="vote-btn vote-btn--plagio" data-vote="${slide.id}:plagio">
            <span>+ Plagio</span>
            <span class="vote-count" data-count="${slide.id}:plagio">0</span>
          </button>
          <button type="button" class="vote-btn vote-btn--coincidencia" data-vote="${slide.id}:coincidencia">
            <span>+ Coincidencia</span>
            <span class="vote-count" data-count="${slide.id}:coincidencia">0</span>
          </button>
        </div>

        <div class="vote-summary-meta">
          <span data-vote-readout="${slide.id}">Sin votos aún</span>
          <button type="button" class="vote-reset-btn" data-vote-reset="${slide.id}" aria-label="Reiniciar votos de este caso">
            Reiniciar
          </button>
        </div>
      </div>

      <div class="vote-bar-track" aria-hidden="true">
        <div class="vote-bar-plagio" data-bar-plagio="${slide.id}"></div>
        <div class="vote-bar-coincidencia" data-bar-coincidencia="${slide.id}"></div>
      </div>
    </div>
  `;
}

function renderVerdictPanel(slide) {
  const panelId = `verdict-panel-${slide.id}`;
  return `
    <div class="verdict-shell" data-verdict-shell="${slide.id}">
      <button
        type="button"
        class="verdict-trigger"
        data-verdict-toggle="${slide.id}"
        aria-expanded="false"
        aria-controls="${panelId}"
      >
        <span class="verdict-trigger-left">
          <span class="verdict-dot" aria-hidden="true"></span>
          <span data-verdict-label="${slide.id}">Revelar veredicto</span>
        </span>
        <span class="verdict-hint">Espacio</span>
      </button>

      <div class="verdict-panel-grid" id="${panelId}">
        <div class="verdict-panel-inner">
          <div class="verdict-content">
            <span class="verdict-stamp">${escapeHtml(slide.verdict.badge)}</span>
            <p class="verdict-text">${escapeHtml(slide.verdict.summary)}</p>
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
          <div class="cover-copy">
            <h1 class="cover-title">
              <span>${escapeHtml(slide.titleLines[0])}</span><br>
              <span>${escapeHtml(slide.titleLines[1])}</span><br>
              <span class="cover-title-accent">${escapeHtml(slide.titleLines[2])}</span>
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
          <div class="cover-artwork">
            ${getCoverVinylSvg()}
          </div>
        </div>
      `;

    case 'premise':
      return `
        <h2 class="premise-headline">
          ${escapeHtml(slide.headlineBefore)}<span class="premise-accent">${escapeHtml(slide.headlineAccent)}</span>${escapeHtml(slide.headlineAfter)}
        </h2>
        <div class="flow-3" role="list" aria-label="Evolución de un accidente musical">
          ${slide.nodes
            .map(
              (node, i) => `
            <button
              type="button"
              class="flow-node${node.accent ? ' is-accent' : ''}"
              data-step-item="${slide.id}"
              data-step-index="${i + 1}"
            >
              <div class="flow-node-top">
                <span class="flow-num">${escapeHtml(node.num)}</span>
                ${getSvgIcon(node.icon)}
              </div>
              <div>
                <div class="flow-title">${escapeHtml(node.title)}</div>
                <p class="flow-caption">${escapeHtml(node.caption)}</p>
              </div>
            </button>
            ${
              i < slide.nodes.length - 1
                ? `<div class="flow-arrow" data-step-item="${slide.id}" data-step-index="${i + 2}" aria-hidden="true">${getSvgIcon('arrowRight')}</div>`
                : ''
            }
          `
            )
            .join('')}
        </div>
      `;

    case 'timeline-audio':
      return `
        <div class="slide-title-row">
          <h2 class="slide-h2">${escapeHtml(slide.title)}</h2>
          <span class="big-year">${escapeHtml(slide.bigYear)}</span>
        </div>

        <div class="distortion-stage">
          ${slide.milestones
            .map(
              (m, i) => `
            <article
              class="milestone-card${m.highlight ? ' is-highlight' : ''}"
              data-step-item="${slide.id}"
              data-step-index="${i + 1}"
            >
              <div class="milestone-year-row">
                <span class="milestone-year">${escapeHtml(m.year)}</span>
                ${getWaveSvg(Boolean(m.highlight))}
              </div>
              <div>
                <h3 class="milestone-name">${escapeHtml(m.name)}</h3>
                <p class="milestone-detail">${escapeHtml(m.detail)}</p>
              </div>
            </article>
          `
            )
            .join('')}
        </div>

        <div class="audio-grid audio-grid--1">
          ${slide.tracks.map((t, i) => renderYouTubeCard(t, slide.id, i)).join('')}
        </div>
      `;

    case 'contrast-pad':
      return `
        <div class="slide-title-row">
          <h2 class="slide-h2">${escapeHtml(slide.title)}</h2>
          <span class="big-year">${escapeHtml(slide.bigYear)}</span>
        </div>

        <div class="contrast-2">
          ${slide.blocks
            .map(
              (b, i) => `
            <article
              class="contrast-block ${b.tone === 'charcoal' ? 'block-charcoal' : 'block-sand'}"
              data-step-item="${slide.id}"
              data-step-index="${i + 1}"
            >
              <span class="contrast-tag">${escapeHtml(b.tag)}</span>
              <h3 class="contrast-headline">${escapeHtml(b.headline)}</h3>
              <p class="contrast-sub">${escapeHtml(b.sub)}</p>
            </article>
          `
            )
            .join('')}
        </div>

        <div class="tr808-deck">
          ${renderYouTubeCard(slide.track, slide.id, 0)}

          <section class="pad-rack" id="tr808-rack" aria-label="Mini pad interactivo Roland TR-808">
            <div class="pad-rack-header">
              <span class="pad-rack-title">TR-808 LIVE PAD · WEB AUDIO</span>
              <div class="pad-meter" aria-hidden="true">
                <span></span><span></span><span></span><span></span>
              </div>
            </div>
            <div class="pad-grid">
              ${slide.pads
                .map(
                  (p) => `
                <button
                  type="button"
                  class="pad-btn"
                  data-pad="${p.id}"
                  aria-label="Tocar ${escapeHtml(p.label)} (tecla ${p.key})"
                >
                  <div class="pad-top">
                    <span class="pad-led" aria-hidden="true"></span>
                    <span class="pad-key">[${p.key}]</span>
                  </div>
                  <div>
                    <div class="pad-name">${escapeHtml(p.label)}</div>
                    <div class="pad-sub">${escapeHtml(p.sub)}</div>
                  </div>
                </button>
              `
                )
                .join('')}
            </div>
          </section>
        </div>
      `;

    case 'stats-compare':
      return `
        <div class="slide-title-row">
          <h2 class="slide-h2">${escapeHtml(slide.title)}</h2>
          <span class="big-year">${escapeHtml(slide.bigYear)}</span>
        </div>

        <div class="stats-3">
          ${slide.stats
            .map((s) =>
              s.secret
                ? `
              <button
                type="button"
                class="stat-card stat-card--secret"
                data-step-item="${slide.id}"
                data-step-index="2"
                data-reveal-click="${slide.id}"
                aria-label="Revelar cifra de regalías para Gregory Coleman"
              >
                <span class="stat-secret-cover">${escapeHtml(s.secretPrompt)} · Espacio</span>
                <div class="stat-value">${escapeHtml(s.value)}</div>
                <div>
                  <div class="stat-label">${escapeHtml(s.label)}</div>
                  <div class="stat-sub">${escapeHtml(s.sub)}</div>
                </div>
              </button>
            `
                : `
              <article class="stat-card">
                <div class="stat-value">${escapeHtml(s.value)}</div>
                <div>
                  <div class="stat-label">${escapeHtml(s.label)}</div>
                  <div class="stat-sub">${escapeHtml(s.sub)}</div>
                </div>
              </article>
            `
            )
            .join('')}
        </div>

        <div class="audio-grid audio-grid--2">
          ${slide.tracks.map((t, i) => renderYouTubeCard(t, slide.id, i)).join('')}
        </div>
      `;

    case 'steps-audio':
      return `
        <div class="slide-title-row">
          <h2 class="slide-h2">${escapeHtml(slide.title)}</h2>
          <span class="big-year">${escapeHtml(slide.bigYear)}</span>
        </div>

        <div class="flow-3">
          ${slide.steps
            .map(
              (st, i) => `
            <button
              type="button"
              class="flow-node${st.accent ? ' is-accent' : ''}"
              data-step-item="${slide.id}"
              data-step-index="${i + 1}"
            >
              <div class="flow-node-top">
                <span class="flow-num">${escapeHtml(st.num)}</span>
                ${getSvgIcon(st.icon)}
              </div>
              <div>
                <div class="flow-title">${escapeHtml(st.title)}</div>
                <p class="flow-caption">${escapeHtml(st.sub)}</p>
              </div>
            </button>
            ${
              i < slide.steps.length - 1
                ? `<div class="flow-arrow" data-step-item="${slide.id}" data-step-index="${i + 2}" aria-hidden="true">${getSvgIcon('arrowRight')}</div>`
                : ''
            }
          `
            )
            .join('')}
        </div>

        <div class="audio-grid audio-grid--1">
          ${slide.tracks.map((t, i) => renderYouTubeCard(t, slide.id, i)).join('')}
        </div>
      `;

    case 'section-divider':
      return `
        <div class="divider-layout">
          <div class="divider-hero">
            <span class="lime-tag">DINÁMICA DEL BLOQUE 02</span>
            <h2 class="divider-title">${escapeHtml(slide.title)}</h2>
          </div>

          <ol class="rules-row" aria-label="Reglas del juicio en vivo">
            ${slide.rules
              .map(
                (r, i) => `
              <li
                class="rule-item"
                data-step-item="${slide.id}"
                data-step-index="${i + 1}"
              >
                <span class="rule-num">${escapeHtml(r.num)}.</span>
                <span class="rule-text">${escapeHtml(r.text)}</span>
              </li>
            `
              )
              .join('')}
          </ol>
        </div>
      `;

    case 'trial':
    case 'trial-triple':
      return `
        <h2 class="trial-versus">
          <span>${escapeHtml(slide.partyA)}</span>
          <span class="trial-vs-chip">vs.</span>
          <span>${escapeHtml(slide.partyB)}</span>
        </h2>

        <div class="trial-stack">
          <div class="audio-grid ${slide.type === 'trial-triple' ? 'audio-grid--3' : 'audio-grid--2'}">
            ${slide.tracks.map((t, i) => renderYouTubeCard(t, slide.id, i)).join('')}
          </div>
          ${renderVoteModule(slide)}
          ${renderVerdictPanel(slide)}
        </div>
      `;

    case 'closing':
      return `
        <div class="closing-layout">
          <h2 class="closing-headline">
            <span class="closing-headline-lead">${escapeHtml(slide.headlineLead)}</span>
            <span>${escapeHtml(slide.headlineMain)}</span>
          </h2>

          <div
            class="closing-question"
            data-step-item="${slide.id}"
            data-step-index="2"
            data-reveal-click="${slide.id}"
          >
            <div><span class="lime-tag">${escapeHtml(slide.questionLabel)}</span></div>
            <p class="closing-question-text">${escapeHtml(slide.question)}</p>
          </div>
        </div>
      `;

    default:
      return '';
  }
}

function buildDeck() {
  const frag = document.createDocumentFragment();

  SLIDES.forEach((slide, idx) => {
    state.stepsRevealed[slide.id] = 1;
    if (slide.type === 'trial' || slide.type === 'trial-triple') {
      state.votes[slide.id] = { plagio: 0, coincidencia: 0 };
      state.verdictsOpen[slide.id] = false;
    }

    const section = document.createElement('section');
    section.className = `slide${slide.type === 'section-divider' ? ' slide--dark' : ''}`;
    section.id = slide.id;
    section.dataset.slideIndex = String(idx);
    section.setAttribute('aria-label', `Diapositiva ${slide.number} de ${SLIDES.length}`);
    if (idx !== 0) {
      section.hidden = true;
    }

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

  // Apply initial step state across all slides
  SLIDES.forEach((slide) => syncStepVisuals(slide));
}

/* ==========================================================================
   YOUTUBE PLAYER MANAGEMENT (Lazy on-click, auto-stop on slide change)
   ========================================================================== */
function stopAllPlayersInSlide(slideEl) {
  if (!slideEl) return;
  slideEl.querySelectorAll('.yt-card.is-playing').forEach((card) => {
    closeYouTubeCard(card);
  });
}

function closeYouTubeCard(card) {
  const cardId = card.dataset.ytCard;
  const mount = card.querySelector(`[data-yt-mount="${cardId}"]`);
  const btn = card.querySelector(`[data-yt-toggle="${cardId}"]`);
  const shell = card.querySelector('.yt-embed-shell');

  card.classList.remove('is-playing');
  if (mount) mount.innerHTML = '';
  if (shell) shell.setAttribute('aria-hidden', 'true');
  if (btn) {
    btn.setAttribute('aria-expanded', 'false');
    btn.querySelector('.yt-btn-icon').innerHTML = getSvgIcon('play');
    btn.querySelector('.yt-btn-text').textContent = 'Escuchar clip';
  }
}

function openYouTubeCard(card) {
  const slideEl = card.closest('.slide');
  // Stop other tracks on the same slide so A and B don't clash
  slideEl.querySelectorAll('.yt-card.is-playing').forEach((other) => {
    if (other !== card) closeYouTubeCard(other);
  });

  const cardId = card.dataset.ytCard;
  const videoId = card.dataset.videoId;
  const start = Number(card.dataset.start) || 0;
  const end = Number(card.dataset.end) || start + 15;
  const title = card.dataset.title || 'Reproductor de YouTube';
  const mount = card.querySelector(`[data-yt-mount="${cardId}"]`);
  const btn = card.querySelector(`[data-yt-toggle="${cardId}"]`);
  const shell = card.querySelector('.yt-embed-shell');

  const params = new URLSearchParams({
    start: String(start),
    end: String(end),
    autoplay: '1',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
  });

  const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;

  mount.innerHTML = `
    <div class="yt-status" role="status">
      <span class="yt-spinner" aria-hidden="true"></span>
      <span>Cargando clip (${formatTime(start)}–${formatTime(end)})…</span>
    </div>
  `;

  const iframe = document.createElement('iframe');
  iframe.src = embedUrl;
  iframe.title = `YouTube: ${title}`;
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';

  const statusEl = mount.querySelector('.yt-status');
  const timeoutId = setTimeout(() => {
    if (!statusEl.classList.contains('is-loaded')) {
      statusEl.classList.add('is-error');
      statusEl.innerHTML = `<span>El reproductor tardó en responder. Usa “Abrir en YouTube”.</span>`;
    }
  }, 8000);

  iframe.addEventListener('load', () => {
    clearTimeout(timeoutId);
    statusEl.classList.add('is-loaded');
  });

  iframe.addEventListener('error', () => {
    clearTimeout(timeoutId);
    statusEl.classList.add('is-error');
    statusEl.innerHTML = `<span>No se pudo cargar el video embebido. Usa “Abrir en YouTube”.</span>`;
  });

  mount.appendChild(iframe);
  card.classList.add('is-playing');
  if (shell) shell.setAttribute('aria-hidden', 'false');
  if (btn) {
    btn.setAttribute('aria-expanded', 'true');
    btn.querySelector('.yt-btn-icon').innerHTML = getSvgIcon('stop');
    btn.querySelector('.yt-btn-text').textContent = 'Cerrar clip';
  }
}

/* ==========================================================================
   VOTING & VERDICT INTERACTION
   ========================================================================== */
function updateVoteUI(slideId) {
  const counts = state.votes[slideId];
  if (!counts) return;

  const total = counts.plagio + counts.coincidencia;
  const pctPlagio = total === 0 ? 50 : Math.round((counts.plagio / total) * 100);
  const pctCoinc = total === 0 ? 50 : 100 - pctPlagio;

  const elP = document.querySelector(`[data-count="${slideId}:plagio"]`);
  const elC = document.querySelector(`[data-count="${slideId}:coincidencia"]`);
  const elReadout = document.querySelector(`[data-vote-readout="${slideId}"]`);
  const elBarP = document.querySelector(`[data-bar-plagio="${slideId}"]`);
  const elBarC = document.querySelector(`[data-bar-coincidencia="${slideId}"]`);

  if (elP) elP.textContent = String(counts.plagio);
  if (elC) elC.textContent = String(counts.coincidencia);

  if (elReadout) {
    elReadout.textContent =
      total === 0
        ? 'Sin votos aún'
        : `Plagio ${pctPlagio}% · Coincidencia ${pctCoinc}% (${total})`;
  }

  if (elBarP) {
    elBarP.style.width = `${pctPlagio}%`;
    elBarP.classList.toggle('is-leading', total > 0 && counts.plagio >= counts.coincidencia);
  }
  if (elBarC) {
    elBarC.classList.toggle('is-leading', total > 0 && counts.coincidencia > counts.plagio);
  }
}

function setVerdictOpen(slideId, open) {
  state.verdictsOpen[slideId] = open;
  state.stepsRevealed[slideId] = open ? 2 : 1;

  const shell = document.querySelector(`[data-verdict-shell="${slideId}"]`);
  const btn = document.querySelector(`[data-verdict-toggle="${slideId}"]`);
  const label = document.querySelector(`[data-verdict-label="${slideId}"]`);

  if (shell) shell.classList.toggle('is-open', open);
  if (btn) btn.setAttribute('aria-expanded', String(open));
  if (label) label.textContent = open ? 'Ocultar veredicto' : 'Revelar veredicto';

  const slide = SLIDES.find((s) => s.id === slideId);
  if (open && slide?.verdict) {
    announce(`Veredicto revelado: ${slide.verdict.badge}. ${slide.verdict.summary}`);
  }
  syncChrome();
}

/* ==========================================================================
   PROGRESSIVE STEP REVEAL (Spacebar & Click)
   ========================================================================== */
function syncStepVisuals(slide) {
  const current = state.stepsRevealed[slide.id] || 1;
  const items = document.querySelectorAll(`[data-step-item="${slide.id}"]`);
  items.forEach((el) => {
    const idx = Number(el.dataset.stepIndex) || 1;
    el.classList.toggle('is-revealed', idx <= current);
  });
}

function revealNextStep() {
  const slide = SLIDES[state.index];
  if (!slide) return false;

  if (slide.type === 'trial' || slide.type === 'trial-triple') {
    const nextOpen = !state.verdictsOpen[slide.id];
    setVerdictOpen(slide.id, nextOpen);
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

/* ==========================================================================
   SLIDE NAVIGATION (Sequenced Non-Overlapping Exit → Enter)
   ========================================================================== */
function syncChrome() {
  const slide = SLIDES[state.index];
  const total = SLIDES.length;
  const numStr = `${slide.number} / ${String(total).padStart(2, '0')}`;

  elCounter.textContent = numStr;
  elProgress.style.width = `${((state.index + 1) / total) * 100}%`;

  elBtnPrev.disabled = state.index === 0;
  elBtnNext.disabled = state.index === total - 1;

  // Step / verdict pill visibility
  const max = getMaxSteps(slide);
  const current = state.stepsRevealed[slide.id] || 1;
  const isTrial = slide.type === 'trial' || slide.type === 'trial-triple';

  if (isTrial) {
    elBtnStep.hidden = false;
    elStepLabel.textContent = state.verdictsOpen[slide.id]
      ? 'Ocultar'
      : 'Veredicto';
  } else if (max > 1 && current < max) {
    elBtnStep.hidden = false;
    elStepLabel.textContent = slide.stepPrompt || 'Revelar';
  } else {
    elBtnStep.hidden = true;
  }

  const titleLabel =
    slide.title ||
    (slide.partyA ? `${slide.partyA} vs. ${slide.partyB}` : DECK_META.title);
  document.title = `${numStr} — ${titleLabel}`;
}

function goToSlide(targetIndex) {
  if (state.isTransitioning) return;
  const clamped = Math.max(0, Math.min(SLIDES.length - 1, targetIndex));
  if (clamped === state.index) return;

  const direction = clamped > state.index ? 1 : -1;
  const prevEl = elContainer.querySelector(`[data-slide-index="${state.index}"]`);
  const nextEl = elContainer.querySelector(`[data-slide-index="${clamped}"]`);
  if (!prevEl || !nextEl) return;

  stopAllPlayersInSlide(prevEl);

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
      setTimeout(() => {
        nextEl.classList.remove('is-entering');
      }, 290);
    }

    syncChrome();
    const slide = SLIDES[clamped];
    const label =
      slide.title ||
      (slide.partyA ? `${slide.partyA} contra ${slide.partyB}` : DECK_META.title);
    announce(`Diapositiva ${clamped + 1} de ${SLIDES.length}: ${label}`);
  };

  if (prefersReducedMotion()) {
    commitSwitch();
    return;
  }

  // Separate exit and entry so texts NEVER overlap during transitions
  state.isTransitioning = true;
  prevEl.style.setProperty('--nav-dir', String(direction));
  prevEl.classList.add('is-exiting');
  setTimeout(commitSwitch, 155);
}

/* ==========================================================================
   FULLSCREEN & TR-808 PAD TRIGGER FEEDBACK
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
  elBtnFs.setAttribute(
    'aria-label',
    isFs ? 'Salir de pantalla completa (Tecla F)' : 'Entrar a pantalla completa (Tecla F)'
  );
});

let meterTimer = null;
function triggerPad(padId) {
  synth808.trigger(padId);
  const btn = document.querySelector(`[data-pad="${padId}"]`);
  const rack = document.getElementById('tr808-rack');
  if (btn) {
    btn.classList.remove('is-hit');
    void btn.offsetWidth;
    btn.classList.add('is-hit');
    setTimeout(() => btn.classList.remove('is-hit'), 140);
  }
  if (rack) {
    rack.classList.add('is-triggered');
    clearTimeout(meterTimer);
    meterTimer = setTimeout(() => rack.classList.remove('is-triggered'), 160);
  }
}

/* ==========================================================================
   EVENT LISTENERS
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
elBtnFs.addEventListener('click', (e) => {
  if (e.detail > 0) elBtnFs.blur();
  toggleFullscreen();
});

// Delegated interactions inside slides
elContainer.addEventListener('click', (e) => {
  const ytBtn = e.target.closest('[data-yt-toggle]');
  if (ytBtn) {
    if (e.detail > 0) ytBtn.blur();
    const card = ytBtn.closest('.yt-card');
    if (card.classList.contains('is-playing')) {
      closeYouTubeCard(card);
    } else {
      openYouTubeCard(card);
    }
    return;
  }

  const padBtn = e.target.closest('[data-pad]');
  if (padBtn) {
    if (e.detail > 0) padBtn.blur();
    triggerPad(padBtn.dataset.pad);
    return;
  }

  const voteBtn = e.target.closest('[data-vote]');
  if (voteBtn) {
    if (e.detail > 0) voteBtn.blur();
    const [slideId, side] = voteBtn.dataset.vote.split(':');
    if (state.votes[slideId] && (side === 'plagio' || side === 'coincidencia')) {
      state.votes[slideId][side] += 1;
      updateVoteUI(slideId);
      const counts = state.votes[slideId];
      announce(
        `Voto registrado para ${side}. Plagio: ${counts.plagio}, Coincidencia: ${counts.coincidencia}.`
      );
    }
    return;
  }

  const resetBtn = e.target.closest('[data-vote-reset]');
  if (resetBtn) {
    if (e.detail > 0) resetBtn.blur();
    const slideId = resetBtn.dataset.voteReset;
    if (state.votes[slideId]) {
      state.votes[slideId] = { plagio: 0, coincidencia: 0 };
      updateVoteUI(slideId);
      announce('Votos reiniciados.');
    }
    return;
  }

  const verdictBtn = e.target.closest('[data-verdict-toggle]');
  if (verdictBtn) {
    if (e.detail > 0) verdictBtn.blur();
    const slideId = verdictBtn.dataset.verdictToggle;
    setVerdictOpen(slideId, !state.verdictsOpen[slideId]);
    return;
  }

  const stepNode = e.target.closest('[data-step-item]');
  if (stepNode) {
    const slideId = stepNode.dataset.stepItem;
    const stepIdx = Number(stepNode.dataset.stepIndex) || 1;
    const slide = SLIDES.find((s) => s.id === slideId);
    if (slide) {
      state.stepsRevealed[slideId] = Math.max(state.stepsRevealed[slideId] || 1, stepIdx);
      syncStepVisuals(slide);
      syncChrome();
    }
  }
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;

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

  if (e.key === 'f' || e.key === 'F') {
    e.preventDefault();
    toggleFullscreen();
    return;
  }

  if (e.key === ' ') {
    // Allow native activation when focus is directly on a button or link
    if (e.target.closest('button, a, summary')) return;
    e.preventDefault();
    revealNextStep();
    return;
  }

  // Slide 04 TR-808 live keyboard pads (1, 2, 3)
  if (SLIDES[state.index]?.id === 'slide-04') {
    if (e.key === '1') triggerPad('kick');
    if (e.key === '2') triggerPad('snare');
    if (e.key === '3') triggerPad('cowbell');
  }
});

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
buildDeck();
syncChrome();
elStage.focus({ preventScroll: true });
