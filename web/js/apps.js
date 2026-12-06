/* ClickUp 3.x — iconos de apps y glifos de UI.
   Los iconos de apps no viajan en el APK base (solo hay atlas monocromos),
   así que se reconstruyen como SVG con la paleta y formas de la captura. */

let __appIconSeq = 0;
const uid = () => `ag${++__appIconSeq}`;

const APP_SVGS = {
  docs: () => `
    <rect x="2" y="2" width="44" height="44" rx="12" fill="#2F6BFF"/>
    <path d="M15 12h12l7 7v17a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2V14a2 2 0 0 1 2-2Z" fill="#fff"/>
    <path d="M27 12v7h7" fill="#BFD4FF"/>
    <rect x="17" y="25" width="13" height="2.6" rx="1.3" fill="#2F6BFF"/>
    <rect x="17" y="30" width="9" height="2.6" rx="1.3" fill="#2F6BFF"/>`,

  clips: () => `
    <rect x="2" y="2" width="44" height="44" rx="12" fill="#E5484D"/>
    <rect x="11" y="14" width="26" height="21" rx="5" fill="#fff"/>
    <path d="M21 19.4v10.2l8.4-5.1-8.4-5.1Z" fill="#E5484D"/>
    <rect x="15" y="9.5" width="5" height="4.2" rx="1.6" fill="#fff"/>
    <rect x="24" y="9.5" width="5" height="4.2" rx="1.6" fill="#fff"/>`,

  dashboards: () => `
    <rect x="2" y="2" width="44" height="44" rx="12" fill="#7B68EE"/>
    <rect x="12" y="26" width="5.4" height="10" rx="2.2" fill="#fff"/>
    <rect x="21.3" y="18" width="5.4" height="18" rx="2.2" fill="#fff"/>
    <rect x="30.6" y="12" width="5.4" height="24" rx="2.2" fill="#fff"/>`,

  kanban: () => `
    <rect x="2" y="2" width="44" height="44" rx="12" fill="#FF8A00"/>
    <rect x="11" y="12" width="7" height="24" rx="2" fill="#fff"/>
    <rect x="20.5" y="12" width="7" height="15" rx="2" fill="#fff" opacity=".75"/>
    <rect x="30" y="12" width="7" height="19" rx="2" fill="#fff" opacity=".5"/>`,

  forms: () => `
    <rect x="2" y="2" width="44" height="44" rx="12" fill="#6647F0"/>
    <rect x="13" y="11" width="22" height="27" rx="3.2" fill="#fff"/>
    <rect x="18" y="8" width="12" height="6" rx="2" fill="#C9BFFF"/>
    <path d="M18.2 22.2l3 3 6-6" stroke="#6647F0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <rect x="18" y="30" width="12" height="2.4" rx="1.2" fill="#6647F0"/>`,

  spaces: () => {
    const id = uid();
    return `
    <defs><radialGradient id="${id}" cx=".35" cy=".3" r=".85">
      <stop offset="0" stop-color="#C4B5FD"/><stop offset=".5" stop-color="#8B5CF6"/><stop offset="1" stop-color="#5B21B6"/>
    </radialGradient></defs>
    <circle cx="24" cy="25" r="13" fill="url(#${id})"/>
    <ellipse cx="24" cy="26" rx="19" ry="6.4" fill="none" stroke="#DDD6FE" stroke-width="2.4" transform="rotate(-18 24 26)"/>
    <path d="M36 11l1.2 3.2 3.2 1.3-3.2 1.3L36 20l-1.2-3.2-3.2-1.3 3.2-1.3L36 11Z" fill="#fff"/>
    <circle cx="13.5" cy="12" r="1.5" fill="#fff" opacity=".9"/>`;
  },

  notebook: () => `
    <rect x="2" y="2" width="44" height="44" rx="12" fill="#FFC800"/>
    <rect x="12" y="10" width="24" height="28" rx="4" fill="#fff"/>
    <rect x="12" y="10" width="24" height="7" rx="4" fill="#FFE08A"/>
    <path d="M17.5 11v26M30.5 11v26" stroke="#E6B800" stroke-width="1.4" opacity=".45"/>
    <rect x="18" y="21" width="12" height="2.2" rx="1.1" fill="#E6B800"/>
    <rect x="18" y="26" width="12" height="2.2" rx="1.1" fill="#E6B800"/>
    <rect x="18" y="31" width="8" height="2.2" rx="1.1" fill="#E6B800"/>`,

  planner: () => `
    <rect x="2" y="2" width="44" height="44" rx="12" fill="#F06292"/>
    <rect x="11" y="12" width="26" height="26" rx="5" fill="#fff"/>
    <rect x="11" y="12" width="26" height="7" rx="5" fill="#F8BBD0"/>
    <path d="M17.5 9.5v5.5M30.5 9.5v5.5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <text x="24" y="33.5" text-anchor="middle" font-family="InterVariable, Inter, sans-serif" font-size="15" font-weight="800" fill="#F06292">5</text>`,

  chats: () => `
    <path d="M6 8a4 4 0 0 1 4-4h28a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H22l-9 7v-7h-3a4 4 0 0 1-4-4V8Z" fill="#00D084"/>
    <path d="M14 14h20M14 21h20M14 28h13" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`,

  whiteboards: () => `
    <rect x="2" y="2" width="44" height="44" rx="12" fill="#FFC800"/>
    <path d="M11 30c4.5-11 8.5 6 12.5-4.5s7 2.5 13-6.5" stroke="#fff" stroke-width="3.2" stroke-linecap="round" fill="none"/>
    <circle cx="13.5" cy="17.5" r="2.1" fill="#fff"/>
    <circle cx="34.5" cy="27" r="2.1" fill="#fff"/>`,
};

function appIcon(id) {
  const fn = APP_SVGS[id];
  return fn ? `<svg viewBox="0 0 48 48" aria-hidden="true">${fn()}</svg>` : '';
}

/* ---------- glifos de navegación (currentColor) ---------- */

function homeGlyph() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
    <path d="M9 22v-8h6v8"/>
  </svg>`;
}

function hammerGlyph() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="m15 12-8.37 8.37a1 1 0 1 1-3-3L12 9"/>
    <path d="m18 15 4-4"/>
    <path d="m21.5 11.5-1.91-1.91A2 2 0 0 1 19 8.17V7l-2.26-2.26a6 6 0 0 0-4.2-1.76L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.17a2 2 0 0 1 1.42.59L18.5 14.5"/>
  </svg>`;
}

function contactGlyph() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>`;
}

function dockGridGlyph() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="7" height="7" rx="1.5"/>
    <rect x="14" y="3" width="7" height="7" rx="1.5"/>
    <rect x="14" y="14" width="7" height="7" rx="1.5"/>
    <rect x="3" y="14" width="7" height="7" rx="1.5"/>
  </svg>`;
}

function gridGlyph() {
  return `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="3.4" y="3.4" width="7.6" height="7.6" rx="2.1"/>
    <rect x="13" y="3.4" width="7.6" height="7.6" rx="2.1"/>
    <rect x="3.4" y="13" width="7.6" height="7.6" rx="2.1"/>
    <rect x="13" y="13" width="7.6" height="7.6" rx="2.1"/>
  </svg>`;
}

function filterGlyph() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
    <path d="M4 6.5h5.2M13.2 6.5H20M4 12h8.6M16.6 12H20M4 17.5h3.2M11.2 17.5H20"/>
    <circle cx="11.2" cy="6.5" r="2.2" fill="currentColor" stroke="var(--search)"/>
    <circle cx="14.6" cy="12" r="2.2" fill="currentColor" stroke="var(--search)"/>
    <circle cx="9.2" cy="17.5" r="2.2" fill="currentColor" stroke="var(--search)"/>
  </svg>`;
}
