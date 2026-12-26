/* Qbo Modular CRM — Ficha Técnica Interactiva, Cotizador en caliente y Catálogo de Materiales.
   Módulo autocontenido cargado antes de app.js. */

const FICHA_TARIFF = {
  tierFactor: { estandar: 1.0, especial: 1.15, premium: 1.32 },
  cubiertaMlByTier: { estandar: 95000, especial: 235000, premium: 340000 },
  cocina: {
    baseMl15: 240000,
    baseMl18: 275000,
    nonWhiteStructMult: 1.10,
    aereoMl: 185000,
    aereoTechoBonusMl: 55000,
    cubiertaRegruesoMl: { ninguno: 0, '4cm': 38000, '6cm': 58000 },
    cubiertaSalpicaderoMl: { ninguno: 0, sanitario: 28000, completo: 115000 },
    torreBase: { '60': 290000, '70': 330000 },
    torreCajonesExtra: 65000,
    islaMl: 310000,
    islaBarraExtra: 85000,
    islaCascadaExtra: 195000,
    apertura: { tirador: 0, unero: 22000, gola: 42000, push: 32000 },
    herrajes: { estandar: 0, cierre_suave: 35000, tandembox: 85000 },
    zocalo: { melamina: 0, pvc: 12000, aluminio: 24000 },
    accesorios: {
      lavaplatos: 135000,
      griferia: 95000,
      encimera: 185000,
      especiero: 78000,
      basurero: 89000,
      esquinero: 185000,
      cubiertero: 38000,
      despensero: 245000,
    },
    ledAereoMl: 24000,
    ledTorre: 45000,
    instalacionApartePct: 0.10,
    instalacionAparteMin: 140000,
    desarme: 120000,
  },
  closet: {
    m2Base15: 145000,
    m2Base18: 165000,
    nonWhiteStructMult: 1.08,
    correderaExtra: 135000,
    walkinFactor: 0.88,
    techoExtra: 65000,
    cajon: 34000,
    zapatero: 58000,
    barra: 18000,
    pantalonero: 52000,
    maletero: 75000,
    espejoPuerta: 95000,
    apertura: { tirador: 0, unero: 18000, gola: 30000, push: 25000 },
    herrajes: { estandar: 0, cierre_suave: 32000, tandembox: 72000 },
    zocalo: { melamina: 0, pvc: 10000, aluminio: 20000 },
    ledInterior: 68000,
    instalacionAparte: 130000,
    desarme: 90000,
  },
  vanitorio: {
    mlBase: 340000,
    suspendidoExtra: 40000,
    nonWhiteStructMult: 1.08,
    dobleExtra: 95000,
    cubiertaRegruesoMl: { ninguno: 0, '4cm': 32000, '6cm': 48000 },
    cubiertaSalpicaderoMl: { ninguno: 0, sanitario: 25000, completo: 90000 },
    lavamanosUnidad: 110000,
    griferiaUnidad: 85000,
    espejo: { ninguno: 0, simple: 65000, led: 135000, botiquin: 175000 },
    apertura: { tirador: 0, unero: 18000, gola: 32000, push: 24000 },
    herrajes: { estandar: 0, cierre_suave: 28000, tandembox: 65000 },
    ledInferior: 38000,
    instalacionAparte: 95000,
    desarme: 55000,
  },
};

const DEFAULT_FICHA_TARIFF = JSON.parse(JSON.stringify(FICHA_TARIFF));

function fwDeepMergeNum(target, src) {
  if (!src || typeof src !== 'object') return;
  for (const k of Object.keys(src)) {
    if (!(k in target)) continue;
    if (src[k] && typeof src[k] === 'object' && target[k] && typeof target[k] === 'object') {
      fwDeepMergeNum(target[k], src[k]);
    } else {
      const n = Number(src[k]);
      if (Number.isFinite(n) && n >= 0) target[k] = n;
    }
  }
}
function applyTariffOverrides(ov) {
  const base = JSON.parse(JSON.stringify(DEFAULT_FICHA_TARIFF));
  if (ov && typeof ov === 'object') fwDeepMergeNum(base, ov);
  Object.keys(FICHA_TARIFF).forEach((k) => { FICHA_TARIFF[k] = base[k]; });
}

const FW_TIPO_LABEL = { cocina: 'Cocina', closet: 'Clóset', vanitorio: 'Vanitorio' };
const FW_TIER_LABEL = { estandar: 'Estándar', especial: 'Especial', premium: 'Premium' };
const FW_LAYOUT_LABEL = { linea: 'En línea', L: 'En L', U: 'En U', paralela: 'Paralela' };
const FW_APERTURA_LABEL = { tirador: 'Tirador', unero: 'Uñero', gola: 'Perfil Gola', push: 'Push-open' };
const FW_HERRAJES_LABEL = { estandar: 'Estándar', cierre_suave: 'Cierre suave', tandembox: 'Tandembox / Cajones' };
const FW_ZOCALO_LABEL = { melamina: 'Melamina', pvc: 'PVC', aluminio: 'Aluminio' };
const FW_ACC_DEFS = [
  { key: 'lavaplatos', label: 'Lavaplatos', sub: 'Bajo cubierta / sobreponer' },
  { key: 'griferia', label: 'Grifería', sub: 'Monomando extraíble' },
  { key: 'encimera', label: 'Encimera cocina', sub: 'Vitrocerámica / inducción' },
  { key: 'especiero', label: 'Especiero extraíble', sub: 'Módulo 15–20 cm' },
  { key: 'basurero', label: 'Basurero extraíble', sub: 'Doble compartimento' },
  { key: 'esquinero', label: 'Esquinero mágico', sub: 'Herraje rincón' },
  { key: 'cubiertero', label: 'Cubiertero', sub: 'Organizador cajón' },
  { key: 'despensero', label: 'Despensero extraíble', sub: 'Columna despensa' },
];

function fwMaterialById(catKey, matId) {
  const list = (MATERIALS_CATALOG && Array.isArray(MATERIALS_CATALOG[catKey])) ? MATERIALS_CATALOG[catKey] : [];
  const found = list.find((m) => m.id === matId);
  if (found) return found;
  if (catKey === 'melaminas') return list[0] || { id: 'mel_blanco', name: 'Blanco Liso', tier: 'estandar', color: '#F5F5F3', url: null };
  return list[0] || { id: 'cub_cuarzo_blanco', name: 'Cuarzo Blanco Puro', tier: 'especial', color: '#F4F4F2', url: null };
}
function fwIsWhiteMat(matId) {
  if (!matId) return true;
  if (matId === 'mel_blanco') return true;
  const m = fwMaterialById('melaminas', matId);
  return /^blanco\b/i.test(m?.name || '');
}
function fwMatThumbHTML(mat, cls = '') {
  if (!mat) return `<span class="fw-mat-sw ${cls}" style="background:#EAEAE6"></span>`;
  if (mat.url) return `<span class="fw-mat-sw has-img ${cls}"><img src="${esc(mat.url)}" alt="${esc(mat.name)}"></span>`;
  return `<span class="fw-mat-sw ${cls}" style="background:${esc(mat.color || '#EAEAE6')}"></span>`;
}
function fwNum(v, min = 0, max = 999, fallback = 0) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}
function fwRound1(n) { return Math.round((Number(n) || 0) * 10) / 10; }
function fwRound2(n) { return Math.round((Number(n) || 0) * 100) / 100; }

function createDefaultFicha(tipo = 'cocina', proj = null) {
  const validTipo = (tipo === 'closet' || tipo === 'vanitorio') ? tipo : 'cocina';
  const defNames = { cocina: 'Cocina principal', closet: 'Clóset principal', vanitorio: 'Vanitorio baño' };
  const baseCount = (FICHAS_BY_PROJECT[proj?.id] || []).filter((x) => x.tipo === validTipo).length;
  const nombre = baseCount === 0 ? defNames[validTipo] : `${FW_TIPO_LABEL[validTipo]} ${baseCount + 1}`;
  const common = {
    id: newId(),
    tipo: validTipo,
    nombre,
    priceOverrides: {},
    discountPct: 0,
    linkedQuoteId: null,
    notes: '',
    updatedAt: new Date().toISOString(),
  };
  if (validTipo === 'closet') {
    return {
      ...common,
      closetTipo: 'abatible',
      ancho: 2.2,
      alto: 2.4,
      fondo: 60,
      grosor: 15,
      alTecho: true,
      estructuraMat: 'mel_blanco',
      puertasMat: 'mel_roble_natural',
      interior: { cajones: 4, zapatero: 1, barras: 2, pantalonero: 0, maletero: true, espejo: false },
      apertura: 'tirador',
      herrajes: 'cierre_suave',
      zocalo: 'melamina',
      ledInterior: false,
      servicios: { instalacion: 'incluida', desarme: false },
    };
  }
  if (validTipo === 'vanitorio') {
    return {
      ...common,
      montaje: 'suspendido',
      ancho: 1.0,
      grosor: 15,
      config: '2_cajones',
      estructuraMat: 'mel_blanco',
      puertasMat: 'mel_roble_natural',
      cubierta: { enabled: true, matId: 'cub_cuarzo_blanco', regrueso: 'ninguno', salpicadero: 'sanitario' },
      lavamanos: { tipo: 'sobreponer', incluirLavamanos: false, incluirGriferia: false },
      espejo: 'ninguno',
      apertura: 'unero',
      herrajes: 'cierre_suave',
      ledInferior: false,
      servicios: { instalacion: 'incluida', desarme: false },
    };
  }
  return {
    ...common,
    layout: 'linea',
    roomLayout: {
      walls: [],
      fridge: null,
      gaps: [],
      points: [],
      doors: [],
      island: null,
      ceilingCm: 240,
    },
    base: { ml: 0, grosor: 15, estructuraMat: 'mel_blanco', puertasMat: 'mel_roble_natural', alturaCm: 90, fondoCm: 60 },
    aereos: { enabled: true, ml: 0, estructuraMat: 'mel_blanco', puertasMat: 'mel_roble_natural', alTecho: false, alturaPisoCm: 150 },
    cubierta: { enabled: true, matId: 'cub_cuarzo_blanco', ml: 0, regrueso: 'ninguno', salpicadero: 'sanitario' },
    torre: { enabled: false, ancho: '60', cajones: true },
    isla: { enabled: false, ml: 1.8, cubierta: true, estilo: 'normal' },
    apertura: 'gola',
    herrajes: 'cierre_suave',
    zocalo: 'pvc',
    accesorios: { lavaplatos: 0, griferia: 0, encimera: 0, especiero: 0, basurero: 0, esquinero: 0, cubiertero: 0, despensero: 0 },
    led: { aereos: true, torre: false },
    servicios: { instalacion: 'incluida', desarme: false },
  };
}

function cloneFicha(f) {
  return JSON.parse(JSON.stringify(f));
}

function fwGetByPath(obj, path) {
  const parts = String(path || '').split('.');
  let cur = obj;
  for (const k of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[k];
  }
  return cur;
}
function fwSetByPath(obj, path, val) {
  const parts = String(path || '').split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {};
    cur = cur[k];
  }
  cur[parts[parts.length - 1]] = val;
}

const FW_CLOSET_ACC_MAP = {
  cajon_closet: { path: 'interior.cajones', tariffKey: 'cajon', imgKey: 'closet', shortLabel: 'Cajones', fullLabel: 'Cajones interiores' },
  zapatero: { path: 'interior.zapatero', tariffKey: 'zapatero', imgKey: 'especiero', shortLabel: 'Zapatero', fullLabel: 'Zapateros extraíbles' },
  barra_closet: { path: 'interior.barras', tariffKey: 'barra', imgKey: 'griferia', shortLabel: 'Barras', fullLabel: 'Barras colgador' },
  pantalonero: { path: 'interior.pantalonero', tariffKey: 'pantalonero', imgKey: 'esquinero', shortLabel: 'Pantalonero', fullLabel: 'Pantaloneros extraíbles' },
};
const FW_CLOSET_IDS = new Set(Object.keys(FW_CLOSET_ACC_MAP));
const FW_BUILTIN_COCINA_ACC_IDS = new Set(FW_ACC_DEFS.map((d) => d.key));

function fwAccCatalogFor(tipo) {
  const raw = (MATERIALS_CATALOG && Array.isArray(MATERIALS_CATALOG.accesorios) && MATERIALS_CATALOG.accesorios.length)
    ? MATERIALS_CATALOG.accesorios
    : (typeof DEFAULT_MATERIALS !== 'undefined' && Array.isArray(DEFAULT_MATERIALS.accesorios) ? DEFAULT_MATERIALS.accesorios : []);
  const target = tipo === 'closet' ? 'closet' : 'cocina';
  return raw
    .filter((m) => {
      if (!m || !m.id) return false;
      const sc = m.scope || (FW_CLOSET_IDS.has(m.id) ? 'closet' : 'cocina');
      return sc === target || sc === 'ambos';
    })
    .map((m) => {
      const closetMeta = FW_CLOSET_ACC_MAP[m.id];
      const isBuiltinCocina = FW_BUILTIN_COCINA_ACC_IDS.has(m.id);
      const path = (target === 'closet' && closetMeta) ? closetMeta.path : `accesorios.${m.id}`;
      const tariffFallback = closetMeta
        ? (FICHA_TARIFF.closet[closetMeta.tariffKey] || 0)
        : (isBuiltinCocina ? (FICHA_TARIFF.cocina.accesorios[m.id] || 0) : 0);
      const unitPrice = (Number(m.price) || 0) > 0 ? Math.round(Number(m.price)) : tariffFallback;
      const imgKey = closetMeta ? closetMeta.imgKey : m.id;
      const shortLabel = closetMeta
        ? (m.name && !/^(Cajón interior clóset|Zapatero extraíble|Barra colgador|Pantalonero extraíble)$/i.test(m.name) ? m.name : closetMeta.shortLabel)
        : String(m.name || m.id).replace(' extraíble', '').replace(' mágico', '');
      const fullLabel = closetMeta
        ? (m.name || closetMeta.fullLabel)
        : String(m.name || m.id);
      return {
        id: m.id,
        path,
        label: fullLabel,
        shortLabel,
        unitPrice,
        imgKey,
        thumbUrl: m.url || null,
        thumbColor: m.color || null,
        isCustom: !closetMeta && !isBuiltinCocina,
      };
    });
}

function fwReflowRowToTarget(arr, targetCm, defType = 'base') {
  const goal = Math.max(0, Math.round((Number(targetCm) || 0) / 5) * 5);
  if (goal <= 0) return [];
  if (!Array.isArray(arr) || !arr.length) {
    return fwSplitRunCm(goal, defType === 'aereo' ? 75 : 65, defType === 'aereo' ? 40 : 45)
      .map((w) => ({ id: fwModUid(), type: defType, w }));
  }
  const curSum = arr.reduce((s, m) => s + (Number(m.w) || 0), 0);
  if (Math.abs(curSum - goal) <= 1) return arr;
  if (curSum <= 0) {
    return fwSplitRunCm(goal, 65, 45).map((w) => ({ id: fwModUid(), type: defType, w }));
  }
  // Si creció mucho o se redujo drásticamente, añadir/quitar manteniendo los tipos
  const ratio = goal / curSum;
  let total = 0;
  arr.forEach((m) => {
    const meta = FW_MOD_TYPES[m.type] || FW_MOD_TYPES[defType];
    const minW = meta.min || 30;
    const maxW = meta.max || 180;
    const nextW = Math.max(minW, Math.min(maxW, Math.round(((Number(m.w) || 60) * ratio) / 5) * 5));
    m.w = nextW;
    total += nextW;
  });
  let diff = goal - total;
  if (diff > 0) {
    // Primero absorber hasta el max en el último módulo
    for (let i = arr.length - 1; i >= 0 && diff > 0; i--) {
      const m = arr[i];
      const maxW = (FW_MOD_TYPES[m.type] || FW_MOD_TYPES[defType]).max || 180;
      const room = Math.max(0, maxW - m.w);
      const add = Math.min(room, diff);
      if (add > 0) { m.w += add; diff -= add; }
    }
    while (diff >= 30) {
      const w = diff > 90 ? 60 : Math.round(diff / 5) * 5;
      arr.push({ id: fwModUid(), type: defType, w });
      diff -= w;
    }
    if (diff > 0 && arr.length) arr[arr.length - 1].w += diff;
  } else if (diff < 0) {
    for (let i = arr.length - 1; i >= 0 && diff < 0; i--) {
      const m = arr[i];
      const minW = (FW_MOD_TYPES[m.type] || FW_MOD_TYPES[defType]).min || 30;
      const canCut = Math.max(0, m.w - minW);
      const cut = Math.min(canCut, -diff);
      if (cut > 0) { m.w -= cut; diff += cut; }
    }
    while (diff < -10 && arr.length > 1) {
      const removed = arr.pop();
      diff += (Number(removed.w) || 0);
      if (removed.top) {
        for (let j = arr.length - 1; j >= 0; j--) {
          if (!arr[j].top && arr[j].type !== 'hueco_base') {
            arr[j].top = removed.top;
            break;
          }
        }
      }
    }
    if (diff !== 0 && arr.length) {
      arr[arr.length - 1].w = Math.max(30, arr[arr.length - 1].w + diff);
    }
  }
  return arr;
}

function fwAfterSetValue(path, prevVal, nextVal) {
  const f = state.fwDraft;
  if (!f) return;
  if (path === 'base.ml' && f.tipo === 'cocina' && f.cubierta) {
    const curCub = Number(f.cubierta.ml) || 0;
    const prevBase = Number(prevVal) || 0;
    if (Math.abs(curCub - prevBase) < 0.05) {
      f.cubierta.ml = nextVal;
    }
  }
  if (f.tipo !== 'cocina' || !f.modulos?.walls) return;

  if (path === 'layout' || path === 'isla.enabled') {
    fwEnsureModulos(f, true);
    state.fwModSel = null;
    state.fwModWall = null;
    state.fwModAddRow = null;
    return;
  }
  if (path === 'base.ml') {
    const active = fwCocinaActiveWalls(f);
    active.forEach((aw) => {
      if (aw.key === 'isla') return;
      const wd = f.modulos.walls[aw.key];
      if (!wd) return;
      wd.base = fwReflowRowToTarget(wd.base, aw.targetBaseCm, 'base');
      if (aw.hasUpper) wd.upper = fwReflowRowToTarget(wd.upper, aw.targetUpperCm, 'aereo');
    });
    return;
  }
  if (path === 'aereos.ml' || path === 'aereos.enabled') {
    const active = fwCocinaActiveWalls(f);
    active.forEach((aw) => {
      const wd = f.modulos.walls[aw.key];
      if (!wd) return;
      wd.upper = aw.hasUpper ? fwReflowRowToTarget(wd.upper, aw.targetUpperCm, 'aereo') : [];
    });
    return;
  }
  if (path === 'isla.ml' && f.modulos.walls.isla) {
    const islaCm = Math.round(fwNum(nextVal, 1.0, 6.0, 1.8) * 100);
    f.modulos.walls.isla.base = fwReflowRowToTarget(f.modulos.walls.isla.base, islaCm, 'base');
    return;
  }
  if (path === 'torre.enabled') {
    const active = fwCocinaActiveWalls(f);
    if (nextVal && fwAllModTowers(f).length === 0) {
      const fondo = f.modulos.walls.fondo || (f.modulos.walls.fondo = { leftTowers: [], rightTowers: [], upper: [], base: [] });
      fondo.leftTowers.push({ id: fwModUid(), type: 'torre_hornos', w: f.torre?.ancho === '70' ? 70 : 60, cajones: f.torre?.cajones !== false });
    } else if (!nextVal) {
      active.forEach((aw) => {
        const wd = f.modulos.walls[aw.key];
        if (wd) { wd.leftTowers = []; wd.rightTowers = []; }
      });
    }
    return;
  }
  if (path === 'accesorios.lavaplatos' || path === 'accesorios.encimera') {
    const type = path.endsWith('lavaplatos') ? 'lavaplatos' : 'encimera';
    const want = Math.max(0, Math.round(Number(nextVal) || 0));
    const active = fwCocinaActiveWalls(f);
    const allBase = [];
    active.forEach((aw) => (f.modulos.walls[aw.key]?.base || []).forEach((m) => allBase.push(m)));
    const matching = allBase.filter((m) => m.top === type || m.type === type);
    if (want === 0) {
      matching.forEach((m) => {
        if (m.top === type) delete m.top;
        if (m.type === type) m.type = 'base';
      });
    } else if (matching.length === 0) {
      const fondoBase = f.modulos.walls.fondo?.base || [];
      const cand = fondoBase.find((m) => !m.top && m.type !== 'hueco_base')
        || allBase.find((m) => !m.top && m.type !== 'hueco_base');
      if (cand) cand.top = type;
    }
  }
}

/* ---------- Compositor Modular de Píldoras (Cocina) ---------- */
const FW_MOD_TYPES = {
  base: { label: 'Base puertas', short: 'Base', imgKey: 'base', min: 30, max: 160, def: 60 },
  cajonero: { label: 'Cajonero', short: 'Caj.', imgKey: 'cajonero', min: 40, max: 120, def: 60 },
  lavaplatos: { label: 'Lavaplatos', short: 'Lav.', imgKey: 'lavaplatos', min: 60, max: 120, def: 80 },
  encimera: { label: 'Encimera', short: 'Enc.', imgKey: 'encimera', min: 60, max: 100, def: 80 },
  hueco_base: { label: 'Espacio libre', short: 'Libre', imgKey: 'hueco', min: 45, max: 120, def: 60, isGap: true },
  aereo: { label: 'Aéreo', short: 'Aéreo', imgKey: 'aereos', min: 30, max: 160, def: 80 },
  hueco: { label: 'Espacio libre', short: 'Libre', imgKey: 'hueco', min: 25, max: 180, def: 60, isGap: true },
  torre_hornos: { label: 'Torre hornos', short: 'Hornos', imgKey: 'torre', min: 55, max: 80, def: 60, isTower: true },
  torre_despensero: { label: 'Torre despensa', short: 'Desp.', imgKey: 'despensero', min: 40, max: 90, def: 60, isTower: true },
};

let _fwModSeq = 1;
function fwModUid() {
  return `m${Date.now().toString(36)}_${(_fwModSeq++).toString(36)}`;
}
function fwSnap5(cm) {
  return Math.max(25, Math.round((Number(cm) || 0) / 5) * 5);
}
function fwSplitRunCm(totalCm, preferred = 60, minW = 40) {
  const tot = Math.max(0, Math.round(totalCm / 5) * 5);
  if (tot <= 0) return [];
  if (tot <= 100) return [tot];
  const n = Math.max(1, Math.round(tot / preferred));
  const out = [];
  let rem = tot;
  for (let i = 0; i < n; i++) {
    const left = n - i;
    const w = i === n - 1 ? rem : Math.max(minW, Math.round((rem / left) / 5) * 5);
    out.push(w);
    rem -= w;
  }
  return out.filter((x) => x > 0);
}

/* ---------- Cuaderno de Layout Ortogonal (Paredes, Muebles, Refri, Agua/Luz) ---------- */
let _fwLayoutSeq = 1;
function fwLayoutUid(prefix = 'w') {
  return `${prefix}${Date.now().toString(36)}_${(_fwLayoutSeq++).toString(36)}`;
}
function fwWallLenCm(w) {
  if (!w) return 0;
  return Math.max(20, Math.round(Math.hypot((Number(w.x2) || 0) - (Number(w.x1) || 0), (Number(w.y2) || 0) - (Number(w.y1) || 0))));
}
function fwWallDir(w) {
  const dx = (Number(w.x2) || 0) - (Number(w.x1) || 0);
  const dy = (Number(w.y2) || 0) - (Number(w.y1) || 0);
  const L = Math.hypot(dx, dy) || 1;
  return { tx: dx / L, ty: dy / L, len: L };
}
function fwWallNormal(w) {
  const { tx, ty } = fwWallDir(w);
  const s = (w.side === -1) ? -1 : 1;
  return { nx: -ty * s, ny: tx * s };
}
function fwInferWallSide(walls, newW) {
  const { tx, ty } = fwWallDir(newW);
  const mx = (newW.x1 + newW.x2) / 2;
  const my = (newW.y1 + newW.y2) / 2;
  const others = (walls || []).filter((w) => w.id !== newW.id);
  if (others.length) {
    let cx = 0; let cy = 0;
    others.forEach((w) => { cx += (w.x1 + w.x2) / 2; cy += (w.y1 + w.y2) / 2; });
    cx /= others.length;
    cy /= others.length;
    const dot = (-ty) * (cx - mx) + tx * (cy - my);
    if (Math.abs(dot) > 1) return dot >= 0 ? 1 : -1;
  }
  // Por defecto: horizontal mira hacia abajo (+Y), vertical mira hacia derecha (+X)
  if (Math.abs(tx) >= Math.abs(ty)) return tx >= 0 ? 1 : -1;
  return ty >= 0 ? -1 : 1;
}
function fwEnsureRoomLayout(f) {
  if (!f || f.tipo !== 'cocina') return null;
  if (!f.roomLayout || !Array.isArray(f.roomLayout.walls)) {
    const baseCm = Math.round(fwNum(f.base?.ml, 1.0, 12.0, 3.0) * 100);
    const lay = f.layout || 'linea';
    const walls = [];
    if (lay === 'L') {
      const wing = baseCm >= 225 ? 120 : Math.max(80, Math.round((baseCm * 0.45) / 10) * 10);
      const back = Math.max(120, baseCm - wing);
      walls.push({ id: 'w1', label: 'Pared 1', x1: 0, y1: 0, x2: back, y2: 0, hasFurniture: true, side: 1 });
      walls.push({ id: 'w2', label: 'Pared 2', x1: 0, y1: 0, x2: 0, y2: wing + 60, hasFurniture: true, side: -1 });
    } else if (lay === 'U') {
      const wing = Math.min(180, Math.max(120, Math.round((baseCm * 0.28) / 10) * 10));
      const back = Math.max(180, baseCm - (wing - 60) * 2);
      walls.push({ id: 'w1', label: 'Pared 1', x1: 0, y1: 0, x2: back, y2: 0, hasFurniture: true, side: 1 });
      walls.push({ id: 'w2', label: 'Pared 2', x1: 0, y1: 0, x2: 0, y2: wing, hasFurniture: true, side: -1 });
      walls.push({ id: 'w3', label: 'Pared 3', x1: back, y1: 0, x2: back, y2: wing, hasFurniture: true, side: 1 });
    } else if (lay === 'paralela') {
      const back = Math.max(120, Math.round((baseCm * 0.55) / 10) * 10);
      const front = Math.max(100, baseCm - back);
      walls.push({ id: 'w1', label: 'Pared 1', x1: 0, y1: 0, x2: back, y2: 0, hasFurniture: true, side: 1 });
      walls.push({ id: 'w2', label: 'Pared 2', x1: back - front, y1: 220, x2: back, y2: 220, hasFurniture: true, side: -1 });
    } else {
      walls.push({ id: 'w1', label: 'Pared 1', x1: 0, y1: 0, x2: Math.max(120, baseCm), y2: 0, hasFurniture: true, side: 1 });
    }
    f.roomLayout = { walls, fridge: null, gaps: [], points: [], windows: [], towers: [], groups: [], island: null };
  }
  if (!Array.isArray(f.roomLayout.walls)) f.roomLayout.walls = [];
  if (!Array.isArray(f.roomLayout.points)) f.roomLayout.points = [];
  if (!Array.isArray(f.roomLayout.gaps)) f.roomLayout.gaps = [];
  if (!Array.isArray(f.roomLayout.windows)) f.roomLayout.windows = [];
  if (!Array.isArray(f.roomLayout.doors)) f.roomLayout.doors = [];
  if (!Array.isArray(f.roomLayout.towers)) f.roomLayout.towers = [];
  if (!Array.isArray(f.roomLayout.groups)) f.roomLayout.groups = [];
  if (f.roomLayout.fridge === undefined) f.roomLayout.fridge = null;
  if (f.roomLayout.island === undefined) f.roomLayout.island = null;
  return f.roomLayout;
}
function fwLayPushUndo(f) {
  if (!f?.roomLayout) return;
  if (!Array.isArray(state.fwLayUndo)) state.fwLayUndo = [];
  const snap = JSON.stringify(f.roomLayout);
  if (state.fwLayUndo.length && state.fwLayUndo[state.fwLayUndo.length - 1] === snap) return;
  state.fwLayUndo.push(snap);
  if (state.fwLayUndo.length > 30) state.fwLayUndo.shift();
}
function fwLayPopUndo(f) {
  if (!f || !Array.isArray(state.fwLayUndo) || !state.fwLayUndo.length) return false;
  try {
    f.roomLayout = JSON.parse(state.fwLayUndo.pop());
    fwEnsureRoomLayout(f);
    fwSyncFromRoomLayout(f);
    return true;
  } catch (_) {
    return false;
  }
}
function fwLayDefaultCam() {
  return { x: -60, y: -180, w: 460, h: 560 };
}
function fwLayItemKey(it) {
  if (!it) return '';
  return it.id ? `${it.kind}:${it.id}` : it.kind;
}
function fwLayFindGroupFor(rl, sel) {
  if (!rl?.groups?.length || !sel) return null;
  const k = fwLayItemKey(sel);
  return rl.groups.find((g) => Array.isArray(g.items) && g.items.some((it) => fwLayItemKey(it) === k)) || null;
}
function fwNextFurnOrder(walls, field = 'furnOrder') {
  let max = 0;
  (walls || []).forEach((w) => {
    const o = Number(w[field]) || 0;
    if (o > max) max = o;
  });
  return max + 1;
}

function fwLayoutCornersMap(walls, opts = {}) {
  const isUpper = !!opts.upper;
  const orderField = isUpper ? 'upperOrder' : 'furnOrder';
  const trimCm = isUpper ? 35 : 60;
  const hasFlag = (w) => isUpper
    ? (w.hasUpper !== undefined ? !!w.hasUpper : !!w.hasFurniture)
    : !!w.hasFurniture;
  const map = {};
  const furn = (walls || [])
    .map((w, idx) => ({ w, idx }))
    .filter((x) => hasFlag(x.w))
    .sort((x, y) => {
      const ox = Number(x.w[orderField]) || 0;
      const oy = Number(y.w[orderField]) || 0;
      if (ox && oy && ox !== oy) return ox - oy;
      if (ox && !oy) return -1;
      if (!ox && oy) return 1;
      return x.idx - y.idx;
    })
    .map((x) => x.w);
  furn.forEach((w) => { map[w.id] = { start: 0, end: 0 }; });
  const near = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by) < 12;
  for (let i = 0; i < furn.length; i++) {
    for (let j = i + 1; j < furn.length; j++) {
      const a = furn[i];
      const b = furn[j];
      const da = fwWallDir(a);
      const db = fwWallDir(b);
      if (Math.abs(da.tx * db.tx + da.ty * db.ty) > 0.2) continue; // no perpendiculares
      const na = fwWallNormal(a);
      const nb = fwWallNormal(b);
      // Verificar si se tocan en algún extremo
      let shared = null;
      if (near(a.x1, a.y1, b.x1, b.y1)) shared = { bEnd: 'start', vx: b.x1, vy: b.y1 };
      else if (near(a.x1, a.y1, b.x2, b.y2)) shared = { bEnd: 'end', vx: b.x2, vy: b.y2 };
      else if (near(a.x2, a.y2, b.x1, b.y1)) shared = { bEnd: 'start', vx: b.x1, vy: b.y1 };
      else if (near(a.x2, a.y2, b.x2, b.y2)) shared = { bEnd: 'end', vx: b.x2, vy: b.y2 };
      if (!shared) continue;
      // Comprobar que es esquina interior (los muebles de a miran hacia b y viceversa)
      const amx = (a.x1 + a.x2) / 2 - shared.vx;
      const amy = (a.y1 + a.y2) / 2 - shared.vy;
      const bmx = (b.x1 + b.x2) / 2 - shared.vx;
      const bmy = (b.y1 + b.y2) / 2 - shared.vy;
      const aIntoB = na.nx * bmx + na.ny * bmy > 0;
      const bIntoA = nb.nx * amx + nb.ny * amy > 0;
      if (aIntoB && bIntoA) {
        map[b.id][shared.bEnd] = trimCm;
      }
    }
  }
  return map;
}
function fwLayoutUpperCornersMap(walls) {
  return fwLayoutCornersMap(walls, { upper: true });
}
function fwLayoutWallUsableCm(rl, w, cornersMap) {
  if (!w || !w.hasFurniture) return 0;
  const len = fwWallLenCm(w);
  const c = (cornersMap && cornersMap[w.id]) || { start: 0, end: 0 };
  const fridgeW = (rl?.fridge && rl.fridge.wallId === w.id) ? (Number(rl.fridge.widthCm) || 80) : 0;
  const gapsW = (rl?.gaps || []).filter((g) => g.wallId === w.id).reduce((s, g) => s + (Number(g.widthCm) || 60), 0);
  const towersW = (rl?.towers || []).filter((t) => t.wallId === w.id).reduce((s, t) => s + (Number(t.widthCm) || 60), 0);
  return Math.max(0, len - c.start - c.end - fridgeW - gapsW - towersW);
}
function fwSyncFromRoomLayout(f) {
  if (!f || f.tipo !== 'cocina' || !f.roomLayout?.walls) return;
  const rl = f.roomLayout;
  const walls = rl.walls;
  const corners = fwLayoutCornersMap(walls);
  const totalUsableCm = walls.reduce((s, w) => s + fwLayoutWallUsableCm(rl, w, corners), 0);
  const prevBase = Number(f.base?.ml) || 0;
  const nextBase = totalUsableCm > 0 ? Math.max(0.5, fwRound1(totalUsableCm / 100)) : 0;
  if (!f.base) f.base = { ml: nextBase, grosor: 15, estructuraMat: 'mel_blanco', puertasMat: 'mel_roble_natural' };
  f.base.ml = nextBase;
  if (f.cubierta) {
    f.cubierta.ml = f.base.ml;
  }
  if (f.aereos?.enabled && Number(f.aereos.ml) > f.base.ml + 0.05) {
    f.aereos.ml = f.base.ml;
  }
  if (rl.island) {
    if (!f.isla) f.isla = { enabled: true, ml: 1.8, cubierta: true, estilo: 'normal' };
    f.isla.enabled = true;
    f.isla.ml = Math.max(0.8, fwRound1((Number(rl.island.lengthCm) || 180) / 100));
    f.isla.fromLayout = true;
  } else if (f.isla?.fromLayout) {
    f.isla.enabled = false;
    f.isla.fromLayout = false;
  }
  // Sincronizar módulos de Composición con las paredes activas del cuaderno
  if (f.modulos?.walls) {
    const active = fwCocinaActiveWalls(f);
    active.forEach((aw) => {
      if (aw.key === 'isla') return;
      const wd = f.modulos.walls[aw.key];
      if (!wd) {
        const bWidths = fwSplitRunCm(aw.targetBaseCm, 65, 45);
        const uWidths = aw.hasUpper && aw.targetUpperCm > 0 ? fwSplitRunCm(aw.targetUpperCm, 75, 40) : [];
        f.modulos.walls[aw.key] = {
          leftTowers: [],
          rightTowers: [],
          upper: uWidths.map((w) => ({ id: fwModUid(), type: 'aereo', w })),
          base: bWidths.map((w, i) => ({ id: fwModUid(), type: i === 0 && bWidths.length >= 2 ? 'cajonero' : 'base', w })),
        };
      } else {
        wd.base = fwReflowRowToTarget(wd.base, aw.targetBaseCm, 'base');
        if (aw.hasUpper) wd.upper = fwReflowRowToTarget(wd.upper, aw.targetUpperCm, 'aereo');
      }
    });
  }
  if (prevBase !== f.base.ml) {
    // mantener consistencia de accesorios/torres si existen módulos
    if (f.modulos?.walls) fwSyncFromModulos(f);
  }
}
function fwResizeLayoutWall(f, wallId, nextLenCm) {
  const rl = f?.roomLayout;
  if (!rl?.walls) return;
  const w = rl.walls.find((x) => x.id === wallId);
  if (!w) return;
  const len = Math.max(40, Math.min(1200, Math.round(Number(nextLenCm) || 100)));
  const { tx, ty } = fwWallDir(w);
  const oldX2 = w.x2;
  const oldY2 = w.y2;
  const newX2 = Math.round(w.x1 + tx * len);
  const newY2 = Math.round(w.y1 + ty * len);
  const dx = newX2 - oldX2;
  const dy = newY2 - oldY2;
  w.x2 = newX2;
  w.y2 = newY2;
  // Desplazar paredes conectadas al vértice (oldX2, oldY2) si no forman ciclo hacia (x1, y1)
  if (dx !== 0 || dy !== 0) {
    const near = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by) < 8;
    const moved = new Set([w.id]);
    const queue = [{ x: oldX2, y: oldY2 }];
    while (queue.length) {
      const pt = queue.shift();
      rl.walls.forEach((o) => {
        if (moved.has(o.id)) return;
        const m1 = near(o.x1, o.y1, pt.x, pt.y);
        const m2 = near(o.x2, o.y2, pt.x, pt.y);
        if (!m1 && !m2) return;
        // Evitar arrastrar si el otro extremo está anclado a w.x1, w.y1
        if (m1 && near(o.x2, o.y2, w.x1, w.y1)) return;
        if (m2 && near(o.x1, o.y1, w.x1, w.y1)) return;
        moved.add(o.id);
        const otherOld = m1 ? { x: o.x2, y: o.y2 } : { x: o.x1, y: o.y1 };
        o.x1 += dx; o.y1 += dy; o.x2 += dx; o.y2 += dy;
        queue.push(otherOld);
      });
    }
  }
  // Acotar refri y puntos dentro del nuevo largo
  if (rl.fridge && rl.fridge.wallId === w.id) {
    const maxOff = Math.max(0, len - (Number(rl.fridge.widthCm) || 80));
    rl.fridge.offsetCm = Math.max(0, Math.min(maxOff, Number(rl.fridge.offsetCm) || 0));
  }
  (rl.points || []).forEach((pt) => {
    if (pt.wallId === w.id) {
      pt.distCm = Math.max(10, Math.min(len - 10, Number(pt.distCm) || 60));
    }
  });
  fwSyncFromRoomLayout(f);
}

function fwCocinaActiveWalls(f) {
  const aereoOn = !!f?.aereos?.enabled;
  const aereoCm = aereoOn ? Math.round(fwNum(f?.aereos?.ml, 0.5, 30, 2.5) * 100) : 0;
  if (f?.roomLayout?.walls && f.roomLayout.walls.length) {
    const rl = f.roomLayout;
    const corners = fwLayoutCornersMap(rl.walls);
    const furnWalls = rl.walls.filter((w) => w.hasFurniture && fwLayoutWallUsableCm(rl, w, corners) >= 40);
    const totalBaseCm = furnWalls.reduce((s, w) => s + fwLayoutWallUsableCm(rl, w, corners), 0) || 1;
    let remUpper = aereoCm;
    const walls = furnWalls.map((w, idx) => {
      const usable = fwLayoutWallUsableCm(rl, w, corners);
      let upTarget = 0;
      if (aereoOn && remUpper > 0) {
        if (idx === furnWalls.length - 1) upTarget = Math.min(usable, remUpper);
        else upTarget = Math.min(usable, fwSnap5(aereoCm * (usable / totalBaseCm)));
        remUpper = Math.max(0, remUpper - upTarget);
      }
      return {
        key: w.id,
        label: w.label || `Pared ${idx + 1}`,
        hasUpper: aereoOn,
        targetBaseCm: usable,
        targetUpperCm: upTarget,
        allowTowers: true,
      };
    });
    if (f?.isla?.enabled) {
      const islaCm = Math.round(fwNum(f?.isla?.ml, 1.0, 6.0, 1.8) * 100);
      walls.push({ key: 'isla', label: 'Isla', hasUpper: false, targetBaseCm: islaCm, targetUpperCm: 0, allowTowers: false });
    }
    return walls;
  }

  const layout = f?.layout || 'L';
  const baseCm = Math.round(fwNum(f?.base?.ml, 0.5, 30, 3.0) * 100);
  const walls = [];
  if (layout === 'L') {
    const rightCm = baseCm >= 225 ? 120 : fwSnap5(Math.max(60, baseCm * 0.45));
    const backCm = Math.max(95, baseCm - rightCm);
    const rightSpan = 60 + rightCm;
    const upRight = aereoOn ? Math.min(rightSpan, aereoCm) : 0;
    const upBack = aereoOn ? Math.max(0, aereoCm - upRight) : 0;
    walls.push({ key: 'fondo', label: 'Muro fondo', hasUpper: aereoOn, targetBaseCm: backCm, targetUpperCm: upBack, allowTowers: true });
    walls.push({ key: 'derecha', label: 'Ala lateral', hasUpper: aereoOn, targetBaseCm: rightCm, targetUpperCm: upRight, allowTowers: true });
  } else if (layout === 'U') {
    const wing = fwSnap5(Math.min(135, Math.max(75, baseCm * 0.24)));
    const backCm = Math.max(160, baseCm - wing * 2);
    const rightSpan = 60 + wing;
    const upRight = aereoOn ? Math.min(rightSpan, aereoCm) : 0;
    const upBack = aereoOn ? Math.max(0, aereoCm - upRight) : 0;
    walls.push({ key: 'fondo', label: 'Muro fondo', hasUpper: aereoOn, targetBaseCm: backCm, targetUpperCm: upBack, allowTowers: true });
    walls.push({ key: 'derecha', label: 'Ala derecha', hasUpper: aereoOn, targetBaseCm: wing, targetUpperCm: upRight, allowTowers: true });
    walls.push({ key: 'izquierda', label: 'Ala izquierda', hasUpper: false, targetBaseCm: wing, targetUpperCm: 0, allowTowers: false });
  } else if (layout === 'paralela') {
    const backCm = fwSnap5(Math.max(80, baseCm * 0.55));
    const frontCm = Math.max(75, baseCm - backCm);
    walls.push({ key: 'fondo', label: 'Muro fondo', hasUpper: aereoOn, targetBaseCm: backCm, targetUpperCm: aereoCm, allowTowers: true });
    walls.push({ key: 'frente', label: 'Frente', hasUpper: false, targetBaseCm: frontCm, targetUpperCm: 0, allowTowers: false });
  } else {
    walls.push({ key: 'fondo', label: 'Muro fondo', hasUpper: aereoOn, targetBaseCm: baseCm, targetUpperCm: aereoCm, allowTowers: true });
  }
  if (f?.isla?.enabled && layout !== 'paralela') {
    const islaCm = Math.round(fwNum(f?.isla?.ml, 1.0, 6.0, 1.8) * 100);
    walls.push({ key: 'isla', label: 'Isla', hasUpper: false, targetBaseCm: islaCm, targetUpperCm: 0, allowTowers: false });
  }
  return walls;
}

function fwNormalizeModulos(f) {
  if (!f?.modulos?.walls) return;
  Object.values(f.modulos.walls).forEach((wd) => {
    if (!wd || !Array.isArray(wd.base)) return;
    wd.base.forEach((m) => {
      if (m.type === 'lavaplatos') {
        m.type = 'base';
        m.top = 'lavaplatos';
      } else if (m.type === 'encimera') {
        m.type = 'base';
        m.top = 'encimera';
      }
    });
  });
}

function fwEnsureModulos(f, forceReset = false) {
  if (!f || f.tipo !== 'cocina') return null;
  const active = fwCocinaActiveWalls(f);
  if (!f.modulos || !f.modulos.walls || forceReset) {
    const walls = {};
    const wantSink = (Number(f.accesorios?.lavaplatos) || 0) > 0;
    const wantCook = (Number(f.accesorios?.encimera) || 0) > 0;
    let placedSink = false;
    let placedCook = false;

    active.forEach((aw, awIdx) => {
      const bWidths = fwSplitRunCm(aw.targetBaseCm, 65, 45);
      const baseMods = bWidths.map((w, i) => {
        const type = i === 0 && bWidths.length >= 2 ? 'cajonero' : 'base';
        return { id: fwModUid(), type, w };
      });
      if ((aw.key === 'fondo' || awIdx === 0) && baseMods.length) {
        if (wantSink && !placedSink) {
          const midIdx = Math.floor(baseMods.length / 2);
          const sinkTarget = (baseMods[midIdx] && baseMods[midIdx].type === 'base' ? baseMods[midIdx] : null)
            || baseMods.find((m) => m.type === 'base')
            || baseMods[0];
          if (sinkTarget) { sinkTarget.top = 'lavaplatos'; placedSink = true; }
        }
        if (wantCook && !placedCook) {
          let cookTarget = null;
          for (let j = baseMods.length - 1; j >= 0; j--) {
            if (!baseMods[j].top) { cookTarget = baseMods[j]; break; }
          }
          if (!cookTarget) cookTarget = baseMods[0];
          if (cookTarget) { cookTarget.top = 'encimera'; placedCook = true; }
        }
      }
      const uWidths = aw.hasUpper && aw.targetUpperCm > 0 ? fwSplitRunCm(aw.targetUpperCm, 75, 40) : [];
      const upperMods = uWidths.map((w) => ({ id: fwModUid(), type: 'aereo', w }));
      const leftTowers = [];
      if ((aw.key === 'fondo' || awIdx === 0) && f.torre?.enabled) {
        leftTowers.push({
          id: fwModUid(),
          type: 'torre_hornos',
          w: f.torre.ancho === '70' ? 70 : 60,
          cajones: f.torre.cajones !== false,
        });
      }
      walls[aw.key] = { leftTowers, rightTowers: [], upper: upperMods, base: baseMods };
    });
    f.modulos = { walls };
  } else {
    fwNormalizeModulos(f);
    active.forEach((aw) => {
      if (!f.modulos.walls[aw.key]) {
        const bWidths = fwSplitRunCm(aw.targetBaseCm, 65, 45);
        const uWidths = aw.hasUpper && aw.targetUpperCm > 0 ? fwSplitRunCm(aw.targetUpperCm, 75, 40) : [];
        f.modulos.walls[aw.key] = {
          leftTowers: [],
          rightTowers: [],
          upper: uWidths.map((w) => ({ id: fwModUid(), type: 'aereo', w })),
          base: bWidths.map((w) => ({ id: fwModUid(), type: 'base', w })),
        };
      }
    });
  }
  return f.modulos;
}

function fwAllModTowers(f) {
  if (!f?.modulos?.walls) return [];
  const active = fwCocinaActiveWalls(f);
  const out = [];
  active.forEach((aw) => {
    const w = f.modulos.walls[aw.key];
    if (!w) return;
    (w.leftTowers || []).forEach((t) => out.push({ ...t, wallKey: aw.key, wallLabel: aw.label, side: 'left' }));
    (w.rightTowers || []).forEach((t) => out.push({ ...t, wallKey: aw.key, wallLabel: aw.label, side: 'right' }));
  });
  return out;
}

function fwSyncFromModulos(f) {
  if (!f || f.tipo !== 'cocina' || !f.modulos?.walls) return;
  const active = fwCocinaActiveWalls(f);
  let sinks = 0;
  let cooks = 0;
  let towers = 0;
  let firstTower = null;
  active.forEach((aw) => {
    const w = f.modulos.walls[aw.key];
    if (!w) return;
    (w.base || []).forEach((m) => {
      if (m.top === 'lavaplatos' || m.type === 'lavaplatos') sinks++;
      if (m.top === 'encimera' || m.type === 'encimera') cooks++;
    });
    const ts = [...(w.leftTowers || []), ...(w.rightTowers || [])];
    towers += ts.length;
    if (!firstTower && ts.length) firstTower = ts[0];
  });
  if (!f.accesorios) f.accesorios = {};
  f.accesorios.lavaplatos = sinks;
  f.accesorios.encimera = cooks;
  if (!f.torre) f.torre = { enabled: false, ancho: '60', cajones: true };
  f.torre.enabled = towers > 0;
  if (firstTower) {
    f.torre.ancho = firstTower.w >= 68 ? '70' : '60';
    f.torre.cajones = firstTower.cajones !== false;
  }
}

function fwModOverflowIds(list, targetCm) {
  const over = new Set();
  if (!Array.isArray(list) || !list.length) return over;
  const limit = Math.max(0, Number(targetCm) || 0);
  let acc = 0;
  for (const m of list) {
    acc += Number(m.w) || 0;
    if (acc > limit + 1) over.add(m.id);
  }
  return over;
}

/* ---------- Motor de cálculo en vivo (CLP Neto + IVA 19%) ---------- */
function computeFichaEstimate(ficha) {
  if (!ficha) return { items: [], subtotalNeto: 0, discountPct: 0, discountAmount: 0, neto: 0, iva: 0, total: 0 };
  const rawItems = [];
  const pushItem = (key, stepIdx, title, detail, autoNeto, meta = {}) => {
    const auto = Math.max(0, Math.round(Number(autoNeto) || 0));
    const ov = ficha.priceOverrides && Object.prototype.hasOwnProperty.call(ficha.priceOverrides, key)
      ? ficha.priceOverrides[key]
      : undefined;
    const isOverridden = ov !== undefined && ov !== null && ov !== '' && Number.isFinite(Number(ov));
    const neto = isOverridden ? Math.max(0, Math.round(Number(ov))) : auto;
    rawItems.push({
      key, stepIdx, title, detail,
      autoNeto: auto,
      overrideNeto: isOverridden ? neto : null,
      neto,
      isOverridden,
      thumbKey: meta.thumbKey || key,
      thumbUrl: meta.thumbUrl || null,
      thumbColor: meta.thumbColor || null,
      editSpec: meta.editSpec || null,
    });
  };

  if (ficha.tipo === 'cocina') {
    const T = FICHA_TARIFF.cocina;
    const b = ficha.base || {};
    const bMl = fwNum(b.ml, 0, 30, 0);
    const bDoors = fwMaterialById('melaminas', b.puertasMat);
    const bStructMult = fwIsWhiteMat(b.estructuraMat) ? 1 : T.nonWhiteStructMult;
    const bUnit = (b.grosor === 15 ? T.baseMl15 : T.baseMl18) * (FICHA_TARIFF.tierFactor[bDoors.tier] || 1) * bStructMult;
    const a = ficha.aereos || {};
    const tor = ficha.torre || {};
    const isl = ficha.isla || {};
    const totalMl = bMl + (a.enabled ? fwNum(a.ml, 0, 30, 0) : 0) + (isl.enabled ? fwNum(isl.ml, 0, 12, 0) : 0);
    const zocMl = bMl + (isl.enabled ? fwNum(isl.ml, 0, 12, 0) : 0);
    const hAuto =
      totalMl * ((T.apertura[ficha.apertura] || 0) + (T.herrajes[ficha.herrajes] || 0)) +
      zocMl * (T.zocalo[ficha.zocalo] || 0);
    pushItem(
      'base', 1, 'Módulos base',
      `${fwRound1(bMl)} ml · ${b.grosor || 15} mm · ${FW_APERTURA_LABEL[ficha.apertura] || 'Tirador'} · ${FW_HERRAJES_LABEL[ficha.herrajes] || 'Estándar'} · Zócalo ${FW_ZOCALO_LABEL[ficha.zocalo] || 'PVC'}`,
      bMl * bUnit + hAuto
    );

    if (a.enabled) {
      const aMl = fwNum(a.ml, 0, 30, 0);
      const aDoors = fwMaterialById('melaminas', a.puertasMat);
      const aStructMult = fwIsWhiteMat(a.estructuraMat) ? 1 : T.nonWhiteStructMult;
      const aRate = (T.aereoMl * (FICHA_TARIFF.tierFactor[aDoors.tier] || 1) * aStructMult) + (a.alTecho ? T.aereoTechoBonusMl : 0);
      pushItem(
        'aereos', 2, 'Muebles aéreos',
        `${fwRound1(aMl)} ml · Ptas. ${aDoors.name}${a.alTecho ? ' · Hasta el techo' : ''}`,
        aMl * aRate
      );
    }

    const c = ficha.cubierta || {};
    if (c.enabled) {
      const cMl = fwNum(c.ml, 0, 30, 0);
      const cMat = fwMaterialById('cubiertas', c.matId);
      const baseCub = FICHA_TARIFF.cubiertaMlByTier[cMat.tier] || FICHA_TARIFF.cubiertaMlByTier.especial;
      const regMl = T.cubiertaRegruesoMl[c.regrueso] || 0;
      const salpMl = T.cubiertaSalpicaderoMl[c.salpicadero] || 0;
      const salpLbl = c.salpicadero === 'completo' ? ' · Respaldo completo' : (c.salpicadero === 'sanitario' ? ' · Zócalo sanitario' : '');
      const regLbl = c.regrueso && c.regrueso !== 'ninguno' ? ` · Regrueso ${c.regrueso}` : '';
      pushItem(
        'cubierta', 3, 'Cubierta',
        `${cMat.name} · ${fwRound1(cMl)} ml${regLbl}${salpLbl}`,
        cMl * (baseCub + regMl + salpMl)
      );
    }

    const modTowers = fwAllModTowers(ficha);
    if (modTowers.length > 0) {
      modTowers.forEach((t, idx) => {
        const isDesp = t.type === 'torre_despensero';
        const twKey = (Number(t.w) || 60) >= 68 ? '70' : '60';
        const baseT = T.torreBase[twKey] || T.torreBase['60'];
        const torAuto = isDesp ? Math.round(baseT * 0.92) : (baseT + (t.cajones !== false ? T.torreCajonesExtra : 0));
        const label = isDesp ? 'Torre despensa' : 'Torre de hornos';
        const sideLbl = t.side === 'right' ? 'derecha' : 'izquierda';
        pushItem(
          modTowers.length === 1 && idx === 0 ? 'torre' : `torre:${idx}`,
          6,
          modTowers.length > 1 ? `${label} #${idx + 1}` : label,
          `${t.w || 60} cm · ${t.wallLabel} (${sideLbl})${!isDesp && t.cajones !== false ? ' · Con cajones' : ''}`,
          torAuto,
          { thumbKey: isDesp ? 'despensero' : 'torre' }
        );
      });
    } else if (tor.enabled) {
      const tw = tor.ancho === '70' ? '70' : '60';
      const torAuto = (T.torreBase[tw] || T.torreBase['60']) + (tor.cajones ? T.torreCajonesExtra : 0);
      pushItem('torre', 4, 'Torre de hornos', `${tw} cm${tor.cajones ? ' · Con cajones' : ' · Con puertas'}`, torAuto);
    }

    if (isl.enabled) {
      const iMl = fwNum(isl.ml, 0, 12, 0);
      let islAuto = iMl * T.islaMl;
      if (isl.estilo === 'barra') islAuto += T.islaBarraExtra;
      if (isl.estilo === 'cascada') islAuto += T.islaCascadaExtra;
      if (isl.cubierta && c.matId) {
        const cMat = fwMaterialById('cubiertas', c.matId);
        const baseCub = FICHA_TARIFF.cubiertaMlByTier[cMat.tier] || FICHA_TARIFF.cubiertaMlByTier.especial;
        islAuto += iMl * (baseCub + (T.cubiertaRegruesoMl[c.regrueso] || 0));
      }
      const styleLbl = isl.estilo === 'cascada' ? ' · Cascada' : (isl.estilo === 'barra' ? ' · Barra desayunador' : '');
      pushItem('isla', 4, 'Isla / Península', `${fwRound1(iMl)} ml${isl.cubierta ? ' · Con cubierta' : ''}${styleLbl}`, islAuto);
    }

    // Accesorios separados como ítems individuales (catálogo vivo + claves antiguas)
    const acc = ficha.accesorios || {};
    const catalogCoc = fwAccCatalogFor('cocina');
    const seenIds = new Set();
    for (const item of catalogCoc) {
      seenIds.add(item.id);
      const q = Math.max(0, Math.round(Number(fwGetByPath(ficha, item.path)) || 0));
      if (q > 0) {
        const unitLbl = item.unitPrice ? ` · ${fmtCLP(item.unitPrice)} c/u` : '';
        pushItem(
          `acc:${item.id}`, 5, item.label,
          `${q} ${q === 1 ? 'unidad' : 'unidades'}${unitLbl}`,
          q * item.unitPrice,
          {
            thumbKey: item.imgKey,
            thumbUrl: item.thumbUrl,
            thumbColor: item.thumbColor,
            editSpec: { kind: 'qty', path: item.path, label: item.label, unitPrice: item.unitPrice, imgKey: item.imgKey, thumbUrl: item.thumbUrl, thumbColor: item.thumbColor },
          }
        );
      }
    }
    for (const [k, rawQ] of Object.entries(acc)) {
      if (seenIds.has(k)) continue;
      const q = Math.max(0, Math.round(Number(rawQ) || 0));
      if (q > 0) {
        const def = FW_ACC_DEFS.find((d) => d.key === k);
        const label = def ? def.label : k;
        const unitPrice = T.accesorios[k] || 0;
        const unitLbl = unitPrice ? ` · ${fmtCLP(unitPrice)} c/u` : '';
        pushItem(
          `acc:${k}`, 5, label,
          `${q} ${q === 1 ? 'unidad' : 'unidades'}${unitLbl}`,
          q * unitPrice,
          { thumbKey: k, editSpec: { kind: 'qty', path: `accesorios.${k}`, label, unitPrice, imgKey: k } }
        );
      }
    }

    const led = ficha.led || {};
    if (led.aereos && a.enabled) {
      const aMl = fwNum(a.ml, 0, 30, 0);
      pushItem('led_aereos', 5, 'LED bajo aéreos', `${fwRound1(aMl)} ml · Perfil aluminio luz cálida`, aMl * T.ledAereoMl, {
        thumbKey: 'led',
        editSpec: { kind: 'toggle', path: 'led.aereos', label: 'LED bajo aéreos', sub: 'Perfil aluminio luz cálida' },
      });
    }
    if (led.torre && (tor.enabled || modTowers.length > 0)) {
      pushItem('led_torre', 5, 'LED en torre', 'Acento vertical o nicho', T.ledTorre, {
        thumbKey: 'led',
        editSpec: { kind: 'toggle', path: 'led.torre', label: 'LED en torre', sub: 'Acento vertical o nicho' },
      });
    }

    const baseSub = rawItems.reduce((s, it) => s + it.neto, 0);
    const srv = ficha.servicios || {};
    const instCost = srv.instalacion === 'aparte' ? Math.max(T.instalacionAparteMin, Math.round(baseSub * T.instalacionApartePct)) : 0;
    const desCost = srv.desarme ? T.desarme : 0;
    if (instCost > 0 || desCost > 0 || (ficha.priceOverrides && ficha.priceOverrides.servicios !== undefined)) {
      const parts = [];
      parts.push(srv.instalacion === 'aparte' ? 'Instalación y despacho' : 'Instalación incluida');
      if (srv.desarme) parts.push('Desarme/retiro muebles');
      pushItem('servicios', 5, 'Servicios en obra', parts.join(' · '), instCost + desCost);
    }
  } else if (ficha.tipo === 'closet') {
    const T = FICHA_TARIFF.closet;
    const ancho = fwNum(ficha.ancho, 0.4, 20, 2.2);
    const alto = fwNum(ficha.alto, 1.0, 4.0, 2.4);
    const area = fwRound2(ancho * alto);
    const doors = fwMaterialById('melaminas', ficha.puertasMat);
    const structMult = fwIsWhiteMat(ficha.estructuraMat) ? 1 : T.nonWhiteStructMult;
    const m2Rate = (ficha.grosor === 15 ? T.m2Base15 : T.m2Base18) * (FICHA_TARIFF.tierFactor[doors.tier] || 1) * structMult;
    const typeFactor = ficha.closetTipo === 'walkin' ? T.walkinFactor : 1;
    const baseAuto = area * m2Rate * typeFactor + (ficha.closetTipo === 'corredera' ? T.correderaExtra : 0) + (ficha.alTecho ? T.techoExtra : 0);
    const cTypeLbl = ficha.closetTipo === 'corredera' ? 'Corredera' : (ficha.closetTipo === 'walkin' ? 'Walk-in' : 'Abatible');
    const hAuto = ancho * ((T.apertura[ficha.apertura] || 0) + (T.herrajes[ficha.herrajes] || 0) + (T.zocalo[ficha.zocalo] || 0));
    pushItem(
      'estructura', 0, `Clóset ${cTypeLbl}`,
      `${fwRound1(ancho)}×${fwRound1(alto)} m (${area} m²) · ${ficha.grosor || 15} mm · ${FW_APERTURA_LABEL[ficha.apertura] || 'Tirador'} · ${FW_HERRAJES_LABEL[ficha.herrajes] || 'Estándar'} · Zócalo ${FW_ZOCALO_LABEL[ficha.zocalo] || 'Melamina'}`,
      baseAuto + hAuto
    );

    // Accesorios de clóset separados como ítems individuales
    const inn = ficha.interior || {};
    const catalogCl = fwAccCatalogFor('closet');
    for (const item of catalogCl) {
      const q = Math.max(0, Math.round(Number(fwGetByPath(ficha, item.path)) || 0));
      if (q > 0) {
        const unitLbl = item.unitPrice ? ` · ${fmtCLP(item.unitPrice)} c/u` : '';
        pushItem(
          `acc:${item.id}`, 2, item.label,
          `${q} ${q === 1 ? 'unidad' : 'unidades'}${unitLbl}`,
          q * item.unitPrice,
          {
            thumbKey: item.imgKey,
            thumbUrl: item.thumbUrl,
            thumbColor: item.thumbColor,
            editSpec: { kind: 'qty', path: item.path, label: item.label, unitPrice: item.unitPrice, imgKey: item.imgKey, thumbUrl: item.thumbUrl, thumbColor: item.thumbColor },
          }
        );
      }
    }
    if (inn.maletero) {
      pushItem('cacc_maletero', 2, 'Maletero superior', 'Repisas altas', T.maletero, {
        thumbKey: 'interior',
        editSpec: { kind: 'toggle', path: 'interior.maletero', label: 'Maletero superior', sub: 'Repisas altas' },
      });
    }
    if (inn.espejo) {
      pushItem('cacc_espejo', 2, 'Espejo en puerta', 'Cuerpo entero', T.espejoPuerta, {
        thumbKey: 'espejo',
        editSpec: { kind: 'toggle', path: 'interior.espejo', label: 'Espejo en puerta', sub: 'Cuerpo entero' },
      });
    }
    if (ficha.ledInterior) {
      pushItem('cacc_led', 2, 'LED interior', 'Tira cálida con sensor', T.ledInterior, {
        thumbKey: 'led',
        editSpec: { kind: 'toggle', path: 'ledInterior', label: 'LED interior', sub: 'Tira cálida con sensor' },
      });
    }

    const srv = ficha.servicios || {};
    const instCost = srv.instalacion === 'aparte' ? T.instalacionAparte : 0;
    const desCost = srv.desarme ? T.desarme : 0;
    if (instCost || desCost || (ficha.priceOverrides && ficha.priceOverrides.servicios !== undefined)) {
      const parts = [];
      parts.push(srv.instalacion === 'aparte' ? 'Instalación aparte' : 'Instalación incluida');
      if (srv.desarme) parts.push('Desarme/retiro');
      pushItem('servicios', 3, 'Servicios en obra', parts.join(' · '), instCost + desCost);
    }
  } else {
    const T = FICHA_TARIFF.vanitorio;
    const ancho = fwNum(ficha.ancho, 0.4, 5.0, 1.0);
    const doors = fwMaterialById('melaminas', ficha.puertasMat);
    const structMult = fwIsWhiteMat(ficha.estructuraMat) ? 1 : T.nonWhiteStructMult;
    const baseAuto =
      ancho * T.mlBase * (FICHA_TARIFF.tierFactor[doors.tier] || 1) * structMult +
      (ficha.montaje === 'suspendido' ? T.suspendidoExtra : 0) +
      (ficha.config === 'doble' ? T.dobleExtra : 0);
    const hAuto = ancho * ((T.apertura[ficha.apertura] || 0) + (T.herrajes[ficha.herrajes] || 0));
    const cfgLbl = ficha.config === 'doble' ? 'Doble' : (ficha.config === 'puertas_cajon' ? 'Puertas + cajón' : '2 cajones');
    pushItem(
      'mueble', 0, `Vanitorio ${ficha.montaje === 'suspendido' ? 'suspendido' : 'a piso'}`,
      `${fwRound1(ancho)} m · ${ficha.grosor || 15} mm · ${cfgLbl} · ${FW_APERTURA_LABEL[ficha.apertura] || 'Uñero'} · ${FW_HERRAJES_LABEL[ficha.herrajes] || 'Estándar'}`,
      baseAuto + hAuto
    );

    const c = ficha.cubierta || {};
    if (c.enabled) {
      const cMat = fwMaterialById('cubiertas', c.matId);
      const baseCub = FICHA_TARIFF.cubiertaMlByTier[cMat.tier] || FICHA_TARIFF.cubiertaMlByTier.especial;
      const cubAuto = ancho * (baseCub + (T.cubiertaRegruesoMl[c.regrueso] || 0) + (T.cubiertaSalpicaderoMl[c.salpicadero] || 0));
      const cubParts = [cMat.name, `${fwRound1(ancho)} m`];
      if (c.regrueso && c.regrueso !== 'ninguno') cubParts.push(`Regrueso ${c.regrueso}`);
      pushItem('cubierta', 2, 'Cubierta', cubParts.join(' · '), cubAuto);
    }

    const lav = ficha.lavamanos || {};
    const lavQty = ficha.config === 'doble' ? 2 : 1;
    if (lav.incluirLavamanos) {
      pushItem('van_lavamanos', 2, 'Lavamanos', `${lavQty} ${lavQty === 1 ? 'unidad' : 'unidades'} · ${lav.tipo || 'sobreponer'}`, lavQty * T.lavamanosUnidad, {
        thumbKey: 'lavaplatos',
        editSpec: { kind: 'toggle', path: 'lavamanos.incluirLavamanos', label: 'Incluir lavamanos', sub: `${lavQty} ${lavQty === 1 ? 'unidad' : 'unidades'} (${lav.tipo || 'sobreponer'})` },
      });
    }
    if (lav.incluirGriferia) {
      pushItem('van_griferia', 2, 'Grifería', `${lavQty} ${lavQty === 1 ? 'monomando' : 'monomandos'}`, lavQty * T.griferiaUnidad, {
        thumbKey: 'griferia',
        editSpec: { kind: 'toggle', path: 'lavamanos.incluirGriferia', label: 'Incluir grifería', sub: `${lavQty} ${lavQty === 1 ? 'monomando' : 'monomandos'}` },
      });
    }

    if (ficha.ledInferior) {
      pushItem('van_led', 3, 'Luz LED inferior', 'Bajo el mueble', T.ledInferior, {
        thumbKey: 'led',
        editSpec: { kind: 'toggle', path: 'ledInferior', label: 'Luz LED inferior', sub: 'Bajo el mueble' },
      });
    }

    const srv = ficha.servicios || {};
    const instCost = srv.instalacion === 'aparte' ? T.instalacionAparte : 0;
    const desCost = srv.desarme ? T.desarme : 0;
    if (instCost || desCost || (ficha.priceOverrides && ficha.priceOverrides.servicios !== undefined)) {
      const parts = [];
      parts.push(srv.instalacion === 'aparte' ? 'Instalación aparte' : 'Instalación incluida');
      if (srv.desarme) parts.push('Desarme/retiro');
      pushItem('servicios', 3, 'Servicios en obra', parts.join(' · '), instCost + desCost);
    }
  }

  const subtotalNeto = rawItems.reduce((sum, it) => sum + it.neto, 0);
  const discountPct = Math.max(0, Math.min(50, Number(ficha.discountPct) || 0));
  const discountAmount = Math.round(subtotalNeto * (discountPct / 100));
  const neto = Math.max(0, subtotalNeto - discountAmount);
  const iva = calcIVA(neto);
  const total = neto + iva;
  return { items: rawItems, subtotalNeto, discountPct, discountAmount, neto, iva, total };
}

const FW_PILL_IMG = {
  cocina: 'assets/ficha/cocina.jpg',
  closet: 'assets/ficha/closet.jpg',
  vanitorio: 'assets/ficha/vanitorio.jpg',
  linea: 'assets/ficha/cocina.jpg',
  L: 'assets/ficha/layout_l.jpg',
  paralela: 'assets/ficha/layout_paralela.jpg',
  lavaplatos: 'assets/ficha/lavaplatos.jpg',
  griferia: 'assets/ficha/griferia.jpg',
  especiero: 'assets/ficha/especiero.jpg',
  basurero: 'assets/ficha/basurero.jpg',
  esquinero: 'assets/ficha/esquinero.jpg',
  cubiertero: 'assets/ficha/cubiertero.jpg',
  despensero: 'assets/ficha/despensero.jpg',
  base: 'assets/ficha/mod_base.jpg',
  aereos: 'assets/ficha/mod_aereo.jpg',
  accesorios: 'assets/ficha/especiero.jpg',
  estructura: 'assets/ficha/closet.jpg',
  interior: 'assets/ficha/despensero.jpg',
  mueble: 'assets/ficha/vanitorio.jpg',
};
const FW_PILL_SVG = {
  U: '<svg viewBox="0 0 36 36" fill="none"><path d="M5 12h26v14H24V18H12v8H5V12z" fill="#C9A882" stroke="#8C6D4B" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.5 13.5h23v3h-23z" fill="#F2F1EC"/></svg>',
  cubierta: '<svg viewBox="0 0 36 36" fill="none"><path d="M4 18l14-7 14 7-14 7-14-7z" fill="#ECEBE6" stroke="#B6B3AA" stroke-width="1.1"/><path d="M4 18v4l14 7v-4L4 18z" fill="#D8D6CF"/><path d="M32 18v4l-14 7v-4l14-7z" fill="#C7C4BC"/></svg>',
  torre: '<svg viewBox="0 0 36 36" fill="none"><rect x="11" y="5" width="14" height="26" rx="1.5" fill="#C9A882" stroke="#8C6D4B" stroke-width="1.1"/><rect x="13" y="9" width="10" height="7" rx="1" fill="#2A2A2D"/><rect x="13" y="18" width="10" height="5" rx="1" fill="#3A3A3F"/><path d="M12.5 26h11" stroke="#8C6D4B" stroke-width="1"/></svg>',
  isla: '<svg viewBox="0 0 36 36" fill="none"><path d="M5 17l13-6 13 6-13 6-13-6z" fill="#F3F2EE" stroke="#B6B3AA" stroke-width="1.1"/><path d="M5 17v9l13 5v-8L5 17z" fill="#C9A882"/><path d="M31 17v9l-13 5v-8l13-6z" fill="#B28F68"/></svg>',
  herrajes: '<svg viewBox="0 0 36 36" fill="none"><rect x="8" y="10" width="20" height="5" rx="1.5" fill="#3B3B40"/><rect x="8" y="21" width="20" height="5" rx="1.5" fill="#8C8C94"/><circle cx="13" cy="12.5" r="1.4" fill="#D4D4D8"/><circle cx="23" cy="23.5" r="1.4" fill="#27272A"/></svg>',
  espejo: '<svg viewBox="0 0 36 36" fill="none"><rect x="9" y="6" width="18" height="24" rx="2.5" fill="#E6EEF2" stroke="#A6B4BC" stroke-width="1.2"/><path d="M13 24l10-12" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity=".8"/></svg>',
  abatible: '<svg viewBox="0 0 36 36" fill="none"><rect x="8" y="6" width="20" height="24" rx="1.5" fill="#C9A882" stroke="#8C6D4B" stroke-width="1.1"/><path d="M18 6v24" stroke="#7A5E40" stroke-width="1.1"/><circle cx="15.5" cy="18" r="1" fill="#2A2A2D"/><circle cx="20.5" cy="18" r="1" fill="#2A2A2D"/></svg>',
  corredera: '<svg viewBox="0 0 36 36" fill="none"><rect x="7" y="7" width="14" height="22" rx="1" fill="#D7BA97" stroke="#8C6D4B" stroke-width="1"/><rect x="15" y="7" width="14" height="22" rx="1" fill="#BE9B73" stroke="#8C6D4B" stroke-width="1"/></svg>',
  walkin: '<svg viewBox="0 0 36 36" fill="none"><path d="M6 28V9h24v19" stroke="#8C6D4B" stroke-width="1.3" fill="#F4F1EB"/><path d="M10 14h16M10 20h16M14 9v19M22 9v19" stroke="#B6946D" stroke-width="1.1"/></svg>',
  suspendido: '<svg viewBox="0 0 36 36" fill="none"><rect x="6" y="12" width="24" height="12" rx="1.5" fill="#C9A882" stroke="#8C6D4B" stroke-width="1.1"/><path d="M5 12h26" stroke="#ECEBE6" stroke-width="2.6" stroke-linecap="round"/><path d="M6 18h24" stroke="#8C6D4B" stroke-width=".9"/></svg>',
  piso: '<svg viewBox="0 0 36 36" fill="none"><rect x="6" y="10" width="24" height="19" rx="1.5" fill="#C9A882" stroke="#8C6D4B" stroke-width="1.1"/><path d="M5 10h26" stroke="#ECEBE6" stroke-width="2.6" stroke-linecap="round"/><path d="M6 26h24" stroke="#7A5E40" stroke-width="2"/></svg>',
  encimera: '<svg viewBox="0 0 36 36" fill="none"><rect x="5" y="9" width="26" height="18" rx="2" fill="#1C1D20" stroke="#3F4247" stroke-width="1.1"/><circle cx="12.5" cy="14.5" r="3.2" stroke="#A1A1AA" stroke-width="1.1"/><circle cx="23.5" cy="14.5" r="2.6" stroke="#A1A1AA" stroke-width="1.1"/><circle cx="12.5" cy="22" r="2.4" stroke="#A1A1AA" stroke-width="1.1"/><circle cx="23.5" cy="22" r="3.4" stroke="#D4D4D8" stroke-width="1.1"/><path d="M15.5 25.2h5" stroke="#71717A" stroke-width="1" stroke-linecap="round"/></svg>',
  led: '<svg viewBox="0 0 36 36" fill="none"><rect x="5" y="13" width="26" height="5" rx="2" fill="#2A2B2F"/><rect x="7" y="16.5" width="22" height="2.4" rx="1" fill="#FDE68A"/><path d="M10 22l-1.5 5M18 22v6M26 22l1.5 5" stroke="#F59E0B" stroke-width="1.8" stroke-linecap="round" opacity=".85"/></svg>',
  cajonero: '<svg viewBox="0 0 36 36" fill="none"><rect x="7" y="6" width="22" height="24" rx="2" fill="#C9A882" stroke="#8C6D4B" stroke-width="1.1"/><path d="M7 13.5h22M7 20.5h22" stroke="#7A5E40" stroke-width="1.1"/><path d="M15 10h6M15 17h6M15 24.5h6" stroke="#2A2A2D" stroke-width="1.4" stroke-linecap="round"/></svg>',
  hueco: '<svg viewBox="0 0 36 36" fill="none"><rect x="7" y="9" width="22" height="18" rx="2" stroke="#9A9AA2" stroke-width="1.2" stroke-dasharray="3 2.5"/><path d="M12 18h12M15 15l-3 3 3 3M21 15l3 3-3 3" stroke="#71717A" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  horno: '<svg viewBox="0 0 36 36" fill="none"><rect x="7" y="7" width="22" height="22" rx="2" fill="#27272A" stroke="#18181B" stroke-width="1.1"/><line x1="7" y1="12.5" x2="29" y2="12.5" stroke="#52525B" stroke-width="1"/><rect x="10.5" y="15.5" width="15" height="10" rx="1.2" fill="#09090B" stroke="#71717A" stroke-width=".9"/><line x1="12" y1="14.2" x2="24" y2="14.2" stroke="#D4D4D8" stroke-width="1.4" stroke-linecap="round"/></svg>',
  campana: '<svg viewBox="0 0 36 36" fill="none"><rect x="14" y="6" width="8" height="12" fill="#D4D4D8" stroke="#71717A" stroke-width="1"/><path d="M14 18h8l7 9H7l7-9z" fill="#E4E4E7" stroke="#71717A" stroke-width="1.1" stroke-linejoin="round"/><rect x="7" y="26.5" width="22" height="2.5" rx="1" fill="#52525B"/></svg>',
  microondas: '<svg viewBox="0 0 36 36" fill="none"><rect x="6" y="10" width="24" height="16" rx="2" fill="#27272A" stroke="#18181B" stroke-width="1.1"/><rect x="9" y="13" width="14" height="10" rx="1" fill="#09090B" stroke="#52525B" stroke-width=".9"/><circle cx="26.2" cy="15.5" r="1.1" fill="#A1A1AA"/><circle cx="26.2" cy="19.5" r="1.1" fill="#A1A1AA"/></svg>',
  vitrina: '<svg viewBox="0 0 36 36" fill="none"><rect x="7" y="7" width="22" height="22" rx="2" fill="#C9A882" stroke="#8C6D4B" stroke-width="1.1"/><rect x="10" y="10" width="16" height="16" rx="1" fill="#E0F2FE" stroke="#7A5E40" stroke-width=".9"/><path d="M13 23l9-10M18 23l5-5.5" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".85"/></svg>',
};

function fwPillThumbHTML(key, alt = '', customUrl = null, customColor = null) {
  const src = customUrl || FW_PILL_IMG[key];
  if (src) return `<span class="fw-pill-img"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy"></span>`;
  if (FW_PILL_SVG[key]) return `<span class="fw-pill-img is-svg">${FW_PILL_SVG[key]}</span>`;
  if (customColor) return `<span class="fw-pill-img is-swatch" style="background:${esc(customColor)}"></span>`;
  return `<span class="fw-pill-img is-svg">${FW_PILL_SVG.herrajes}</span>`;
}

function fichaWizardSteps(ficha) {
  const t = ficha?.tipo || 'cocina';
  if (t === 'closet') {
    return [
      { key: 'closet-base', label: 'Tipo', title: 'Tipo y medidas' },
      { key: 'closet-mats', label: 'Materiales', title: 'Materiales' },
      { key: 'closet-interior', label: 'Accesorios', title: 'Accesorios' },
      { key: 'closet-hw', label: 'Herrajes', title: 'Herrajes' },
    ];
  }
  if (t === 'vanitorio') {
    return [
      { key: 'van-base', label: 'Tipo', title: 'Tipo y medida' },
      { key: 'van-mats', label: 'Materiales', title: 'Materiales' },
      { key: 'van-cub', label: 'Cubierta', title: 'Cubierta y lavamanos' },
      { key: 'van-esp', label: 'Herrajes', title: 'Luz y herrajes' },
    ];
  }
  return [
    { key: 'tipo', label: 'Layout', title: 'Ambiente y layout' },
    { key: 'modulos', label: 'Modulación', title: 'Modulación' },
    { key: 'base', label: 'Base', title: 'Módulos base' },
    { key: 'aereos', label: 'Aéreos', title: 'Muebles aéreos' },
    { key: 'cubierta', label: 'Cubierta', title: 'Cubierta' },
  ];
}

function fwFichaSpecSummary(f) {
  if (!f) return '';
  if (f.tipo === 'cocina') {
    const layTxt = f.roomLayout?.walls?.length
      ? `${f.roomLayout.walls.length} ${f.roomLayout.walls.length === 1 ? 'pared' : 'paredes'}`
      : (FW_LAYOUT_LABEL[f.layout] || 'Cocina');
    const parts = [layTxt, `${fwRound1(f.base?.ml || 0)} ml base`];
    if (f.aereos?.enabled) parts.push(`${fwRound1(f.aereos?.ml || 0)} ml aéreos`);
    if (f.roomLayout?.fridge) parts.push('Refri');
    if (f.isla?.enabled) parts.push('Isla');
    const tCnt = fwAllModTowers(f).length;
    if (tCnt > 1) parts.push(`${tCnt} torres`);
    else if (tCnt === 1 || f.torre?.enabled) parts.push('Torre');
    return parts.join(' · ');
  }
  if (f.tipo === 'closet') {
    return `${f.closetTipo === 'corredera' ? 'Corredera' : (f.closetTipo === 'walkin' ? 'Walk-in' : 'Abatible')} · ${fwRound1(f.ancho || 0)}×${fwRound1(f.alto || 0)} m`;
  }
  return `${f.montaje === 'suspendido' ? 'Suspendido' : 'A piso'} · ${fwRound1(f.ancho || 0)} m`;
}

function fwCanEditFicha() {
  return !!(can('projects.edit') || can('team.admin'));
}

/* ---------- Helper UI reutilizables del wizard ---------- */
function fwPhotoPillGrid(opts, current, path, extraCls = '') {
  return `<div class="fw-pill-row${extraCls ? ' ' + extraCls : ''}">
    ${opts.map((o) => `<button type="button" class="fw-photo-pill${String(o.value) === String(current) ? ' active' : ''}" data-act="fwSet" data-path="${esc(path)}" data-val="${esc(o.value)}">
      ${fwPillThumbHTML(o.imgKey || o.value, o.label)}
      <span class="fw-pp-label">${esc(o.label)}</span>
    </button>`).join('')}
  </div>`;
}
function fwSegControl(opts, current, path) {
  return `<div class="fw-seg" role="group">
    ${opts.map((o) => `<button type="button" class="fw-seg-btn${String(o.value) === String(current) ? ' active' : ''}" data-act="fwSet" data-path="${esc(path)}" data-val="${esc(o.value)}">${esc(o.label)}</button>`).join('')}
  </div>`;
}
function fwChoiceGrid(opts, current, path, cols = 2) {
  return fwSegControl(opts, current, path);
}
function fwFormatMeter(num, step) {
  const n = Number(num) || 0;
  if (Number.isInteger(step)) return String(Math.round(n));
  return fwRound1(n).toFixed(1);
}
function fwRuler(label, path, value, step = 0.5, min = 0.5, max = 20, unit = 'ml') {
  const raw = fwNum(value, min, max, min);
  const stepsCount = Math.round((max - min) / step);
  const curIdx = Math.max(0, Math.min(stepsCount, Math.round((raw - min) / step)));
  const curVal = fwRound1(min + curIdx * step);
  const pxPerTick = step >= 0.5 ? 18 : (step >= 0.2 ? 15 : 13);
  const disp = fwFormatMeter(curVal, step);
  let ticksHTML = '';
  for (let i = 0; i <= stepsCount; i++) {
    const tv = fwRound1(min + i * step);
    const isInt = Math.abs(tv - Math.round(tv)) < 0.001;
    const isHalf = !isInt && Math.abs((tv * 2) - Math.round(tv * 2)) < 0.001;
    const cls = isInt ? 'is-major' : (isHalf ? 'is-mid' : 'is-minor');
    const showNum = isInt;
    ticksHTML += `<span class="fw-rt ${cls}" style="width:${pxPerTick}px">${showNum ? `<span class="fw-rt-num">${Math.round(tv)}</span>` : ''}</span>`;
  }
  const offsetPx = curIdx * pxPerTick;
  return `<div class="fw-block fw-ruler-block">
    <div class="fw-ruler-head">
      <span class="fw-ruler-lbl">${esc(label)}</span>
      <div class="fw-ruler-readout">
        <button type="button" class="fw-nudge-btn" data-act="fwStepVal" data-path="${esc(path)}" data-delta="-${step}" data-min="${min}" data-max="${max}" aria-label="Disminuir ${esc(label)}">−</button>
        <span class="fw-ruler-val" data-ruler-readout="${esc(path)}"><strong>${esc(disp)}</strong><span>${esc(unit)}</span></span>
        <button type="button" class="fw-nudge-btn" data-act="fwStepVal" data-path="${esc(path)}" data-delta="${step}" data-min="${min}" data-max="${max}" aria-label="Aumentar ${esc(label)}">+</button>
      </div>
    </div>
    <div class="fw-ruler" data-path="${esc(path)}" data-min="${min}" data-max="${max}" data-step="${step}" data-unit="${esc(unit)}" data-val="${curVal}" data-px="${pxPerTick}" role="slider" aria-label="${esc(label)}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${curVal}" tabindex="0">
      <div class="fw-ruler-needle" aria-hidden="true"></div>
      <div class="fw-ruler-scale" style="transform:translate3d(${-offsetPx}px,0,0)">${ticksHTML}</div>
    </div>
  </div>`;
}
function fwToggleRow(label, sub, path, checked) {
  return `<button type="button" class="fw-toggle-row${checked ? ' on' : ''}" data-act="fwToggle" data-path="${esc(path)}" aria-pressed="${!!checked}">
    <span class="fw-tr-meta">
      <span class="fw-tr-title">${esc(label)}</span>
      ${sub ? `<span class="fw-tr-sub">${esc(sub)}</span>` : ''}
    </span>
    <span class="switch ${checked ? 'on' : ''}"></span>
  </button>`;
}
function fwMatField(label, catKey, path, matId) {
  const mat = fwMaterialById(catKey, matId);
  const bgStyle = mat?.url
    ? `background-image:url('${esc(mat.url)}')`
    : `background-color:${esc(mat?.color || '#EAEAE6')}`;
  return `<button type="button" class="fw-mat-split" data-act="fwOpenMat" data-cat="${esc(catKey)}" data-path="${esc(path)}">
    <span class="fw-ms-swatch${mat?.url ? ' has-img' : ''}" style="${bgStyle}" aria-hidden="true"></span>
    <span class="fw-ms-info">
      <span class="fw-ms-lbl">${esc(label)}</span>
      <span class="fw-ms-name">${esc(mat?.name || 'Seleccionar')}</span>
    </span>
    <span class="fw-ms-chev">${icon('chevronRight', 'xs')}</span>
  </button>`;
}
function fwAccPillRow(key, label, path, qty, priceNeto, customUrl = null, customColor = null) {
  const n = Math.max(0, Math.round(Number(qty) || 0));
  const showPrice = can('commercial.view');
  return `<div class="fw-acc-pill${n > 0 ? ' active' : ''}">
    <button type="button" class="fw-ap-main" data-act="fwStepVal" data-path="${esc(path)}" data-delta="1" data-min="0" data-max="20">
      ${fwPillThumbHTML(key, label, customUrl, customColor)}
      <span class="fw-ap-meta">
        <span class="fw-ap-title">${esc(label)}</span>
        ${showPrice && priceNeto ? `<span class="fw-ap-price">${fmtCLP(priceNeto)}</span>` : ''}
      </span>
    </button>
    <div class="fw-ap-ctrl">
      ${n > 0 ? `<button type="button" class="fw-ap-btn" data-act="fwStepVal" data-path="${esc(path)}" data-delta="-1" data-min="0" data-max="20" aria-label="Quitar ${esc(label)}">−</button>
      <span class="fw-ap-num">${n}</span>` : ''}
      <button type="button" class="fw-ap-btn is-plus" data-act="fwStepVal" data-path="${esc(path)}" data-delta="1" data-min="0" data-max="20" aria-label="Agregar ${esc(label)}">+</button>
    </div>
  </div>`;
}
function fwCounterRow(label, sub, path, qty, priceNeto) {
  const n = Math.max(0, Math.round(Number(qty) || 0));
  const showPrice = can('commercial.view');
  return `<div class="fw-counter-row${n > 0 ? ' active' : ''}">
    <div class="fw-cr-meta">
      <div class="fw-cr-title">${esc(label)}</div>
      <div class="fw-cr-sub">${esc(sub || '')}${showPrice && priceNeto ? ` · ${fmtCLP(priceNeto)}` : ''}</div>
    </div>
    <div class="fw-cr-ctrl">
      <button type="button" class="fw-cr-btn" data-act="fwStepVal" data-path="${esc(path)}" data-delta="-1" data-min="0" data-max="20" aria-label="Quitar ${esc(label)}">−</button>
      <span class="fw-cr-num">${n}</span>
      <button type="button" class="fw-cr-btn is-plus" data-act="fwStepVal" data-path="${esc(path)}" data-delta="1" data-min="0" data-max="20" aria-label="Agregar ${esc(label)}">+</button>
    </div>
  </div>`;
}

/* ---------- Pantalla: Lista de fichas (múltiples ambientes por proyecto) ---------- */
function screenFichaList(r) {
  const proj = findProject(r.kid, r.id);
  if (!proj) return `<div class="screen anim-in" data-screen="ficha">${dockHTML('projects')}</div>`;
  const pid = proj.id;
  const list = FICHAS_BY_PROJECT[pid] || [];
  const canEdit = fwCanEditFicha();
  const showPrices = can('commercial.view');
  const hasLegacy = !!((proj.surface && proj.surface !== '—') || (proj.melaminas && proj.melaminas.length) || proj.materialCubierta);
  return `<div class="screen anim-in" data-screen="ficha">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="grow ellipsis">
        <div class="title-md ellipsis">Fichas técnicas</div>
        <div class="tiny muted ellipsis">${esc(proj.name)}</div>
      </div>
      ${canEdit ? `<button class="icon-btn" data-act="fwNewStart" data-kid="${pid}" aria-label="Nueva ficha">${icon('plus')}</button>` : ''}
    </div>
    <div class="scroll" style="padding:10px 16px 124px">
      ${list.length >= 2 && showPrices ? `<div class="fw-list-total">
        <span>Total ambientes (${list.length}) · IVA incl.</span>
        <strong>${fmtCLP(list.reduce((s, fx) => s + computeFichaEstimate(fx).total, 0))}</strong>
      </div>` : ''}
      ${list.length ? `<div class="ficha-cards-list">
        ${list.map((f) => {
          const est = computeFichaEstimate(f);
          const qLinked = f.linkedQuoteId ? (QUOTES_BY_PROJECT[pid] || []).find((q) => q.id === f.linkedQuoteId) : null;
          return `<article class="ficha-list-card">
            <div class="flc-top" data-act="fwOpenDoc" data-kid="${pid}" data-id="${esc(f.id)}">
              <div class="flc-meta">
                <div class="flc-badges">
                  <span class="ficha-type-badge is-${esc(f.tipo)}">${esc(FW_TIPO_LABEL[f.tipo] || f.tipo)}</span>
                  ${qLinked ? `<span class="flc-quote-pill">${esc(qLinked.numero || 'Cotización')}</span>` : ''}
                </div>
                <div class="flc-name">${esc(f.nombre || 'Ambiente')}</div>
                <div class="flc-sub">${esc(fwFichaSpecSummary(f))}</div>
              </div>
              ${showPrices ? `<div class="flc-price">
                <span class="flc-price-lbl">IVA incl.</span>
                <strong>${fmtCLP(est.total)}</strong>
              </div>` : icon('chevronRight', 'sm')}
            </div>
            <div class="flc-acts">
              <button class="flc-btn" data-act="fwOpenDoc" data-kid="${pid}" data-id="${esc(f.id)}">${iconTint('doc', 'currentColor', 14)}PDF</button>
              ${canEdit ? `<button class="flc-btn is-edit" data-act="fwOpenEdit" data-kid="${pid}" data-id="${esc(f.id)}">${iconTint('edit', 'currentColor', 14)}Editar</button>` : ''}
              ${canEdit && can('commercial.edit') ? `<button class="flc-btn" data-act="fwCreateQuote" data-kid="${pid}" data-id="${esc(f.id)}">${iconTint('checklist', 'currentColor', 14)}${qLinked ? 'Act. cot.' : 'Cotizar'}</button>` : ''}
              ${canEdit ? `<button class="flc-btn is-dup" data-act="fwDuplicateFicha" data-kid="${pid}" data-id="${esc(f.id)}" aria-label="Duplicar ${esc(f.nombre)}">${iconTint('copy', 'currentColor', 14)}</button>` : ''}
              ${canEdit ? `<button class="flc-del" data-act="fwDeleteAsk" data-kid="${pid}" data-id="${esc(f.id)}" aria-label="Eliminar ${esc(f.nombre)}">${iconTint('trash', 'currentColor', 14)}</button>` : ''}
            </div>
          </article>`;
        }).join('')}
      </div>` : `<div class="glass-panel" style="padding:18px 16px">
        <div class="gp-empty" style="padding:12px 0">Sin fichas de ambientes<span>Crea la primera ficha interactiva para cotizar en terreno con el cliente</span></div>
      </div>`}

      ${canEdit ? `<button class="btn-primary" style="margin-top:14px" data-act="fwNewStart" data-kid="${pid}">+ Nueva ficha técnica</button>` : ''}

      ${hasLegacy ? `<div class="ficha-legacy-box">
        <div class="flc-legacy-head">
          <strong>Datos generales del proyecto</strong>
          ${canEdit ? `<button class="flc-legacy-edit" data-act="editFicha" data-kid="${pid}">Editar</button>` : ''}
        </div>
        <div class="flc-legacy-sub">${esc([proj.tipo, proj.surface, proj.materials !== '—' ? proj.materials : ''].filter(Boolean).join(' · ') || 'Sin datos adicionales')}</div>
      </div>` : ''}
    </div>
    ${dockHTML('projects')}
  </div>`;
}

/* ---------- Cuaderno interactivo de Layout (SVG ortogonal) ---------- */
function fwRenderLayoutNotebook(f, isFullscreen = false) {
  const rl = fwEnsureRoomLayout(f);
  const walls = rl.walls || [];
  const fridge = rl.fridge || null;
  const gaps = rl.gaps || [];
  const windows = rl.windows || [];
  const towers = rl.towers || [];
  const points = rl.points || [];
  const island = rl.island || null;
  const tool = state.fwLayTool || 'select';
  const sel = state.fwLaySel || (walls.length ? { kind: 'wall', id: walls[0].id } : (island ? { kind: 'island' } : null));
  const multiMode = !!state.fwLayMultiMode;
  const multiList = Array.isArray(state.fwLayMulti) ? state.fwLayMulti : [];
  const multiKeys = new Set(multiList.map(fwLayItemKey));
  const activeGrp = !multiMode && sel ? fwLayFindGroupFor(rl, sel) : null;
  const grpKeys = new Set(activeGrp ? (activeGrp.items || []).map(fwLayItemKey) : []);
  const isItemSelected = (kind, id) => {
    const k = id ? `${kind}:${id}` : kind;
    if (multiMode) return multiKeys.has(k);
    if (grpKeys.has(k)) return true;
    if (!sel) return false;
    return sel.kind === kind && (!id || sel.id === id);
  };
  const corners = fwLayoutCornersMap(walls);

  // Cámara: en pantalla completa usa state.fwLayCam (pan y zoom libre). En miniatura, encuadra automático.
  let minX = -60, maxX = 400, minY = -180, maxY = 380;
  let vbW = maxX - minX;
  let vbH = maxY - minY;
  if (isFullscreen) {
    if (!state.fwLayCam) state.fwLayCam = fwLayDefaultCam();
    minX = state.fwLayCam.x;
    minY = state.fwLayCam.y;
    vbW = state.fwLayCam.w;
    vbH = state.fwLayCam.h;
    maxX = minX + vbW;
    maxY = minY + vbH;
  } else if (walls.length || island) {
    let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
    walls.forEach((w) => {
      bx0 = Math.min(bx0, w.x1, w.x2);
      bx1 = Math.max(bx1, w.x1, w.x2);
      by0 = Math.min(by0, w.y1, w.y2);
      by1 = Math.max(by1, w.y1, w.y2);
    });
    if (island) {
      const iw = island.rot ? (Number(island.depthCm) || 80) : (Number(island.lengthCm) || 180);
      const ih = island.rot ? (Number(island.lengthCm) || 180) : (Number(island.depthCm) || 80);
      bx0 = Math.min(bx0, island.x - iw / 2);
      bx1 = Math.max(bx1, island.x + iw / 2);
      by0 = Math.min(by0, island.y - ih / 2);
      by1 = Math.max(by1, island.y + ih / 2);
    }
    const padX = 110;
    const padY = 100;
    minX = Math.floor((bx0 - padX) / 20) * 20;
    maxX = Math.ceil((bx1 + padX) / 20) * 20;
    minY = Math.floor((by0 - padY) / 20) * 20;
    maxY = Math.ceil((by1 + padY) / 20) * 20;
    if (maxX - minX < 460) {
      const cx = (minX + maxX) / 2;
      minX = Math.floor((cx - 230) / 20) * 20;
      maxX = minX + 460;
    }
    if (maxY - minY < 320) {
      const cy = (minY + maxY) / 2;
      minY = Math.floor((cy - 160) / 20) * 20;
      maxY = minY + 320;
    }
    vbW = maxX - minX;
    vbH = maxY - minY;
  }

  const toolsEnv = [
    { key: 'wall', label: 'Pared', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.6 2.2l2.2 2.2L4.9 11.3l-2.8.6.6-2.8L9.6 2.2z"/><path d="M8.4 3.4l2.2 2.2"/></svg>' },
    { key: 'luz', label: 'Luz', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M7.8 1.5L3.3 7.7h3.5L6.2 12.5l4.5-6.2H7.2l.6-4.8z"/></svg>' },
    { key: 'agua', label: 'Agua', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M7 1.8S3.2 6.2 3.2 8.6a3.8 3.8 0 0 0 7.6 0C10.8 6.2 7 1.8 7 1.8z"/></svg>' },
    { key: 'gas', label: 'Gas', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M7.3 1.7c.2 1.8 2.6 2.8 2.6 5.7A3.2 3.2 0 0 1 6.7 11a2.9 2.9 0 0 1-2.8-3c0-1.3.7-2.4 1.6-3.2.1 1 .7 1.4 1.2 1.5-.3-1.6.1-3.3.6-4.6z"/></svg>' },
    { key: 'desague', label: 'Desagüe', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="7" cy="7" r="4.5"/><path d="M7 4.4v5.2M4.4 7h5.2"/></svg>' },
    { key: 'window', label: 'Ventana', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="3" width="10" height="8" rx="1"/><path d="M7 3v8M2 7h10"/></svg>' },
    { key: 'door', label: 'Puerta', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5h8M4.5 11.5V2.8L9.5 4v7.5"/><circle cx="8" cy="7.5" r=".6" fill="currentColor"/></svg>' },
  ];
  const toolsFurn = [
    { key: 'furn', label: 'Base', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="6.2" width="10" height="5.6" rx="1"/><path d="M7 6.2v5.6"/></svg>' },
    { key: 'upper', label: 'Aéreos', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="2.2" width="10" height="4.8" rx="1"/><path d="M7 2.2V7"/></svg>' },
    { key: 'island', label: 'Isla', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="4.2" width="10" height="5.6" rx="1.4"/><path d="M4.5 7h5"/></svg>' },
    { key: 'tower', label: 'Torre', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3.5" y="1.6" width="7" height="10.8" rx="1"/><rect x="4.8" y="4.6" width="4.4" height="3.2" rx=".5"/></svg>' },
    { key: 'fridge', label: 'Refri', ico: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3.5" y="1.8" width="7" height="10.4" rx="1.4"/><path d="M3.5 6h7M5.3 4v.8M5.3 7.5v1.6"/></svg>' },
  ];

  const ptMeta = {
    agua: { letter: 'A', label: 'Agua', defH: 60, svg: '<path d="M7 1.8S3.2 6.2 3.2 8.6a3.8 3.8 0 0 0 7.6 0C10.8 6.2 7 1.8 7 1.8z"/>' },
    luz: { letter: 'L', label: 'Luz', defH: 115, svg: '<path d="M7.8 1.5L3.3 7.7h3.5L6.2 12.5l4.5-6.2H7.2l.6-4.8z"/>' },
    gas: { letter: 'G', label: 'Gas', defH: 60, svg: '<path d="M7.3 1.7c.2 1.8 2.6 2.8 2.6 5.7A3.2 3.2 0 0 1 6.7 11a2.9 2.9 0 0 1-2.8-3c0-1.3.7-2.4 1.6-3.2.1 1 .7 1.4 1.2 1.5-.3-1.6.1-3.3.6-4.6z"/>' },
    desague: { letter: 'D', label: 'Desagüe', defH: 50, svg: '<circle cx="7" cy="7" r="4.5"/><path d="M7 4.4v5.2M4.4 7h5.2"/>' },
  };

  // Capas SVG
  const furnBands = [];
  const upperBands = [];
  const wallLines = [];
  const wallLabels = [];
  const winSvg = [];
  const fridgeSvg = [];
  const towerSvg = [];
  const gapSvg = [];
  const ptsSvg = [];
  const cornerBeacons = [];

  const split2dSegs = (s0, s1, obs, minW = 16) => {
    let segs = [{ s0, s1 }];
    obs.forEach((o) => {
      const next = [];
      segs.forEach((sg) => {
        if (o.s1 <= sg.s0 || o.s0 >= sg.s1) { next.push(sg); return; }
        if (o.s0 > sg.s0) next.push({ s0: sg.s0, s1: o.s0 });
        if (o.s1 < sg.s1) next.push({ s0: o.s1, s1: sg.s1 });
      });
      segs = next;
    });
    return segs.filter((sg) => sg.s1 - sg.s0 >= minW);
  };

  walls.forEach((w) => {
    const len = fwWallLenCm(w);
    const { tx, ty } = fwWallDir(w);
    const { nx, ny } = fwWallNormal(w);
    const isSel = isItemSelected('wall', w.id);
    const hasUpper = w.hasUpper !== undefined ? !!w.hasUpper : !!w.hasFurniture;

    // Obstáculos de altura completa sobre esta pared (refri, torres y espacios libres)
    const wallObs = [];
    if (fridge && fridge.wallId === w.id) {
      const fw = Math.max(55, Math.min(len, Number(fridge.widthCm) || 80));
      const fOff = Math.max(0, Math.min(len - fw, Number(fridge.offsetCm) || 0));
      wallObs.push({ s0: fOff, s1: fOff + fw });
    }
    towers.filter((tw) => tw.wallId === w.id).forEach((tw) => {
      const tW = Math.max(45, Math.min(len, Number(tw.widthCm) || 60));
      const tOff = Math.max(0, Math.min(len - tW, Number(tw.offsetCm) || 0));
      wallObs.push({ s0: tOff, s1: tOff + tW });
    });
    gaps.filter((g) => g.wallId === w.id).forEach((g) => {
      const gw = Math.max(20, Math.min(len, Number(g.widthCm) || 60));
      const gOff = Math.max(0, Math.min(len - gw, Number(g.offsetCm) || 0));
      wallObs.push({ s0: gOff, s1: gOff + gw });
    });

    if (w.hasFurniture) {
      const c = corners[w.id] || { start: 0, end: 0 };
      const depth = Math.max(35, Math.min(90, Number(f.base?.fondoCm) || 60));
      const segs = split2dSegs(c.start, len - c.end, wallObs, 16);
      segs.forEach((sg) => {
        const sx = w.x1 + tx * sg.s0;
        const sy = w.y1 + ty * sg.s0;
        const ex = w.x1 + tx * sg.s1;
        const ey = w.y1 + ty * sg.s1;
        const pts = `${sx},${sy} ${ex},${ey} ${ex + nx * depth},${ey + ny * depth} ${sx + nx * depth},${sy + ny * depth}`;
        furnBands.push(`<polygon class="fw-pad-furn${isSel ? ' is-sel' : ''}" points="${pts}" />`);
      });
    }
    if (hasUpper) {
      const uc = fwLayoutUpperCornersMap(walls)[w.id] || { start: 0, end: 0 };
      const uDepth = 35;
      const uStart = uc.start;
      const uEnd = len - uc.end;
      const uSegs = split2dSegs(uStart, uEnd, wallObs, 16);
      uSegs.forEach((sg) => {
        const sx = w.x1 + tx * sg.s0;
        const sy = w.y1 + ty * sg.s0;
        const ex = w.x1 + tx * sg.s1;
        const ey = w.y1 + ty * sg.s1;
        const pts = `${sx},${sy} ${ex},${ey} ${ex + nx * uDepth},${ey + ny * uDepth} ${sx + nx * uDepth},${sy + ny * uDepth}`;
        upperBands.push(`<polygon class="fw-pad-upper" points="${pts}" />`);
      });
    }

    wallLines.push(`
      <line class="fw-pad-wall-hit" x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" data-pad-wall="${esc(w.id)}" />
      <line class="fw-pad-wall${w.hasFurniture ? ' has-furn' : ''}${isSel ? ' is-sel' : ''}" x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" />
      <circle class="fw-pad-node${isSel ? ' is-sel' : ''}" cx="${w.x1}" cy="${w.y1}" r="5.5" />
      <circle class="fw-pad-node${isSel ? ' is-sel' : ''}" cx="${w.x2}" cy="${w.y2}" r="5.5" />
    `);

    const dimOff = Math.abs(nx) > 0.5 ? 36 : 24;
    const mx = (w.x1 + w.x2) / 2 - nx * dimOff;
    const my = (w.y1 + w.y2) / 2 - ny * dimOff;
    wallLabels.push(`
      <g class="fw-pad-dim${isSel ? ' is-sel' : ''}" transform="translate(${mx},${my})">
        <rect x="-28" y="-11" width="56" height="22" rx="11" />
        <text text-anchor="middle" dominant-baseline="central">${len} cm</text>
      </g>
    `);

    // Ventanas sobre esta pared
    windows.filter((win) => win.wallId === w.id).forEach((win) => {
      const ww = Math.max(40, Math.min(len, Number(win.widthCm) || 120));
      const off = Math.max(0, Math.min(len - ww, Number(win.offsetCm) || 0));
      const wx0 = w.x1 + tx * off;
      const wy0 = w.y1 + ty * off;
      const wx1 = wx0 + tx * ww;
      const wy1 = wy0 + ty * ww;
      const wSel = isItemSelected('window', win.id);
      winSvg.push(`
        <g class="fw-pad-win${wSel ? ' is-sel' : ''}" data-pad-win="${esc(win.id)}">
          <line class="is-bg" x1="${wx0}" y1="${wy0}" x2="${wx1}" y2="${wy1}" />
          <line class="is-glass" x1="${wx0}" y1="${wy0}" x2="${wx1}" y2="${wy1}" />
        </g>
      `);
    });

    // Puertas sobre esta pared (arco arquitectónico + hoja)
    (rl.doors || []).filter((dr) => dr.wallId === w.id).forEach((dr) => {
      const dw = Math.max(60, Math.min(len, Number(dr.widthCm) || 80));
      const off = Math.max(0, Math.min(len - dw, Number(dr.offsetCm) || 0));
      const dx0 = w.x1 + tx * off;
      const dy0 = w.y1 + ty * off;
      const dx1 = dx0 + tx * dw;
      const dy1 = dy0 + ty * dw;
      const ox = dx0 + nx * dw;
      const oy = dy0 + ny * dw;
      const sweep = (tx * ny - ty * nx) >= 0 ? 1 : 0;
      const dSel = isItemSelected('door', dr.id);
      winSvg.push(`
        <g class="fw-pad-door${dSel ? ' is-sel' : ''}" data-pad-door="${esc(dr.id)}">
          <line class="is-gap" x1="${dx0}" y1="${dy0}" x2="${dx1}" y2="${dy1}" />
          <line class="is-leaf" x1="${dx0}" y1="${dy0}" x2="${ox}" y2="${oy}" />
          <path class="is-arc" d="M ${dx1} ${dy1} A ${dw} ${dw} 0 0 ${sweep} ${ox} ${oy}" />
        </g>
      `);
    });

    // Refrigerador (con profundidad real y mueble superior opcional)
    if (fridge && fridge.wallId === w.id) {
      const fw = Math.max(55, Math.min(len, Number(fridge.widthCm) || 80));
      const off = Math.max(0, Math.min(len - fw, Number(fridge.offsetCm) || 0));
      const fDepth = Math.max(50, Math.min(95, Number(fridge.depthCm) || 70));
      const fx0 = w.x1 + tx * off;
      const fy0 = w.y1 + ty * off;
      const fx1 = fx0 + tx * fw;
      const fy1 = fy0 + ty * fw;
      const pts = `${fx0},${fy0} ${fx1},${fy1} ${fx1 + nx * fDepth},${fy1 + ny * fDepth} ${fx0 + nx * fDepth},${fy0 + ny * fDepth}`;
      const fcx = (fx0 + fx1) / 2 + nx * (fDepth / 2);
      const fcy = (fy0 + fy1) / 2 + ny * (fDepth / 2);
      const fSel = isItemSelected('fridge');
      const overLine = fridge.overCabinet
        ? `<line class="fw-pad-fridge-over" x1="${fx0 + nx * 8}" y1="${fy0 + ny * 8}" x2="${fx1 + nx * 8}" y2="${fy1 + ny * 8}" />`
        : '';
      fridgeSvg.push(`
        <g class="fw-pad-fridge${fSel ? ' is-sel' : ''}${fridge.overCabinet ? ' has-over' : ''}" data-pad-fridge="1">
          <polygon points="${pts}" />
          ${overLine}
          <g class="fw-furn-ico" transform="translate(${fcx - 11},${fcy - 11}) scale(1.57)"><rect x="3.5" y="1.8" width="7" height="10.4" rx="1.4"/><path d="M3.5 6h7M5.3 4v.8M5.3 7.5v1.6"/></g>
        </g>
      `);
    }

    // Torres de hornos
    towers.filter((tw) => tw.wallId === w.id).forEach((tw) => {
      const tW = Math.max(45, Math.min(len, Number(tw.widthCm) || 60));
      const off = Math.max(0, Math.min(len - tW, Number(tw.offsetCm) || 0));
      const tDepth = 62;
      const tx0 = w.x1 + tx * off;
      const ty0 = w.y1 + ty * off;
      const tx1 = tx0 + tx * tW;
      const ty1 = ty0 + ty * tW;
      const pts = `${tx0},${ty0} ${tx1},${ty1} ${tx1 + nx * tDepth},${ty1 + ny * tDepth} ${tx0 + nx * tDepth},${ty0 + ny * tDepth}`;
      const tcx = (tx0 + tx1) / 2 + nx * (tDepth / 2);
      const tcy = (ty0 + ty1) / 2 + ny * (tDepth / 2);
      const tSel = isItemSelected('tower', tw.id);
      towerSvg.push(`
        <g class="fw-pad-tower${tSel ? ' is-sel' : ''}" data-pad-tower="${esc(tw.id)}">
          <polygon points="${pts}" />
          <g class="fw-furn-ico" transform="translate(${tcx - 11},${tcy - 11}) scale(1.57)"><rect x="3.5" y="1.6" width="7" height="10.8" rx="1"/><rect x="4.8" y="4.6" width="4.4" height="3.2" rx=".5"/></g>
        </g>
      `);
    });

    // Espacios libres
    gaps.filter((g) => g.wallId === w.id).forEach((g) => {
      const gw = Math.max(20, Math.min(len, Number(g.widthCm) || 60));
      const off = Math.max(0, Math.min(len - gw, Number(g.offsetCm) || 0));
      const gDepth = 60;
      const gx0 = w.x1 + tx * off;
      const gy0 = w.y1 + ty * off;
      const gx1 = gx0 + tx * gw;
      const gy1 = gy0 + ty * gw;
      const pts = `${gx0},${gy0} ${gx1},${gy1} ${gx1 + nx * gDepth},${gy1 + ny * gDepth} ${gx0 + nx * gDepth},${gy0 + ny * gDepth}`;
      const gcx = (gx0 + gx1) / 2 + nx * (gDepth / 2);
      const gcy = (gy0 + gy1) / 2 + ny * (gDepth / 2);
      const gSel = isItemSelected('gap', g.id);
      gapSvg.push(`
        <g class="fw-pad-gap${gSel ? ' is-sel' : ''}" data-pad-gap="${esc(g.id)}">
          <polygon points="${pts}" />
          <text x="${gcx}" y="${gcy}" text-anchor="middle" dominant-baseline="central">${gw >= 45 ? `${gw} cm` : '·'}</text>
        </g>
      `);
    });

    // Puntos de luz, agua, gas y desagüe (arrastrables y apilables en el mismo punto)
    const wallPts = points.filter((pt) => pt.wallId === w.id).map((pt) => {
      const fromEnd = pt.anchor === 'end';
      const dist = Math.max(0, Math.min(len, Number(pt.distCm) ?? 60));
      const posAlong = fromEnd ? (len - dist) : dist;
      return { pt, fromEnd, dist, posAlong, stackIdx: 0, stackCount: 1 };
    });
    const clusters = [];
    wallPts.forEach((wp) => {
      let cl = clusters.find((c) => Math.abs(c.pos - wp.posAlong) <= 12);
      if (!cl) { cl = { pos: wp.posAlong, items: [] }; clusters.push(cl); }
      cl.items.push(wp);
    });
    clusters.forEach((cl) => {
      // Ordenar por altura ascendente para que el más bajo quede cerca de la pared
      cl.items.sort((a, b) => (Number(a.pt.heightCm) || 0) - (Number(b.pt.heightCm) || 0));
      cl.items.forEach((wp, idx) => {
        wp.stackIdx = idx;
        wp.stackCount = cl.items.length;
      });
    });

    wallPts.forEach(({ pt, fromEnd, dist, posAlong, stackIdx, stackCount }) => {
      const vx = w.x1 + tx * (fromEnd ? len : 0);
      const vy = w.y1 + ty * (fromEnd ? len : 0);
      const dirX = fromEnd ? -tx : tx;
      const dirY = fromEnd ? -ty : ty;
      const ax = w.x1 + tx * posAlong;
      const ay = w.y1 + ty * posAlong;
      const nOff = 18 + stackIdx * 28;
      const px = ax + nx * nOff;
      const py = ay + ny * nOff;
      const pSel = isItemSelected('point', pt.id);
      const pm = ptMeta[pt.kind] || ptMeta.luz;
      const hVal = Math.round(Number(pt.heightCm) || pm.defH);
      if (pSel && !multiMode) {
        cornerBeacons.push(`
          <g class="fw-pad-corner-beacon is-${esc(pt.kind)}" transform="translate(${vx},${vy})">
            <circle class="is-halo" r="14" />
            <circle class="is-core" r="7" />
          </g>
        `);
        const sx = vx + nx * nOff + dirX * 22;
        const sy = vy + ny * nOff + dirY * 22;
        const ex = px - dirX * 16;
        const ey = py - dirY * 16;
        const span = (ex - sx) * dirX + (ey - sy) * dirY;
        const fTipX = dist < 32 ? (px + dirX * 36) : (span >= 16 ? ex : px - dirX * 16);
        const fTipY = dist < 32 ? (py + dirY * 36) : (span >= 16 ? ey : py - dirY * 16);
        const fTailX = dist < 32 ? (px + dirX * 14) : (span >= 16 ? sx : px - dirX * 42);
        const fTailY = dist < 32 ? (py + dirY * 14) : (span >= 16 ? sy : py - dirY * 42);
        const ah = 8;
        const aw = 5.5;
        const tri = `${fTipX},${fTipY} ${fTipX - dirX * ah + dirY * aw},${fTipY - dirY * ah - dirX * aw} ${fTipX - dirX * ah - dirY * aw},${fTipY - dirY * ah + dirX * aw}`;
        ptsSvg.push(`
          <line class="fw-pad-pt-arrow is-${esc(pt.kind)}" x1="${fTailX}" y1="${fTailY}" x2="${fTipX - dirX * (ah - 1)}" y2="${fTipY - dirY * (ah - 1)}" />
          <polygon class="fw-pad-pt-arrowhead is-${esc(pt.kind)}" points="${tri}" />
        `);
      }
      const stemSvg = stackIdx > 0
        ? `<line class="fw-pad-pt-stem" x1="${ax + nx * (nOff - 15)}" y1="${ay + ny * (nOff - 15)}" x2="${px - nx * 13}" y2="${py - ny * 13}" />`
        : '';
      const hBadge = stackCount > 1
        ? `<g class="fw-pad-pt-hbadge" transform="translate(${px + dirX * 22},${py + dirY * 22})"><rect x="-14" y="-7" width="28" height="14" rx="7" /><text text-anchor="middle" dominant-baseline="central">${hVal}</text></g>`
        : '';
      const isFloorPt = (pt.kind === 'desague' || pt.kind === 'gas') && pt.mount === 'floor';
      ptsSvg.push(`
        ${stemSvg}
        <g class="fw-pad-pt is-${esc(pt.kind)}${pSel ? ' is-sel' : ''}${isFloorPt ? ' is-floor' : ''}" transform="translate(${px},${py})" data-pad-pt="${esc(pt.id)}" data-stack-off="${nOff}">
          <circle class="fw-pad-pt-hit" r="20" fill="transparent" />
          ${pSel ? '<circle class="fw-pad-pt-halo" r="19" />' : ''}
          ${isFloorPt ? '<circle class="fw-pad-pt-floor" r="16" />' : ''}
          <circle class="fw-pad-pt-dot" r="13" />
          <g class="fw-pt-ico" transform="translate(-8,-8) scale(1.14)">${pm.svg}</g>
        </g>
        ${hBadge}
      `);
    });
  });

  // Isla independiente
  let islandSvg = '';
  if (island) {
    const iw = island.rot ? (Number(island.depthCm) || 80) : (Number(island.lengthCm) || 180);
    const ih = island.rot ? (Number(island.lengthCm) || 180) : (Number(island.depthCm) || 80);
    const ix = Number(island.x) || 150;
    const iy = Number(island.y) || 160;
    const iSel = isItemSelected('island');
    islandSvg = `<g class="fw-pad-island${iSel ? ' is-sel' : ''}" data-pad-island="1">
      <rect x="${ix - iw / 2}" y="${iy - ih / 2}" width="${iw}" height="${ih}" rx="6" />
      <g class="fw-furn-ico" transform="translate(${ix - 13},${iy - 13}) scale(1.86)"><rect x="2" y="4.2" width="10" height="5.6" rx="1.4"/><path d="M4.5 7h5"/></g>
    </g>`;
  }

  // Inspector contextual
  let inspectorHTML = '';
  if (multiMode) {
    inspectorHTML = `<div class="fw-pad-insp">
      <div class="fw-pad-insp-row">
        <span class="fw-pi-tag">${multiList.length} ${multiList.length === 1 ? 'seleccionado' : 'seleccionados'}</span>
        <div class="fw-elev-chips" style="margin:0">
          <button type="button" class="fw-ec-pill is-sink${multiList.length >= 2 ? ' active' : ''}" data-act="fwLayGroup"${multiList.length >= 2 ? '' : ' disabled'}>Agrupar</button>
          <button type="button" class="fw-ec-pill is-danger" data-act="fwLayMultiDelete">Eliminar</button>
        </div>
      </div>
    </div>`;
  } else if (tool === 'furn') {
    const bH = Math.round(Number(f.base?.alturaCm) || 90);
    const bD = Math.round(Number(f.base?.fondoCm) || 60);
    inspectorHTML = `<div class="fw-pad-insp">
      <div class="fw-pad-insp-row">
        <span class="fw-pi-tag">Base</span>
        <div class="fw-pi-num-pair">
          <div class="fw-pi-num" title="Altura base">
            <span class="fw-pi-mini">H</span>
            <button type="button" class="fw-pi-step" data-act="fwLayBaseHStep" data-delta="-1" aria-label="Restar altura">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="baseH" value="${bH}" min="75" max="105" step="1" inputmode="numeric" aria-label="Altura base en cm">
            <span class="fw-pi-unit">cm</span>
            <button type="button" class="fw-pi-step" data-act="fwLayBaseHStep" data-delta="1" aria-label="Sumar altura">+</button>
          </div>
          <div class="fw-pi-num" title="Profundidad base">
            <span class="fw-pi-mini">F</span>
            <button type="button" class="fw-pi-step" data-act="fwLayBaseDStep" data-delta="-1" aria-label="Restar fondo">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="baseD" value="${bD}" min="35" max="90" step="1" inputmode="numeric" aria-label="Profundidad base en cm">
            <span class="fw-pi-unit">cm</span>
            <button type="button" class="fw-pi-step" data-act="fwLayBaseDStep" data-delta="1" aria-label="Sumar fondo">+</button>
          </div>
        </div>
      </div>
    </div>`;
  } else if (tool === 'upper') {
    const upH = Math.round(Number(f.aereos?.alturaPisoCm) || 150);
    const alTecho = !!f.aereos?.alTecho;
    inspectorHTML = `<div class="fw-pad-insp">
      <div class="fw-pad-insp-row">
        <span class="fw-pi-tag">Aéreos</span>
        <div class="fw-pi-num">
          <button type="button" class="fw-pi-step" data-act="fwLayUpperHStep" data-delta="-5" aria-label="Restar 5 cm">−</button>
          <input type="number" class="fw-pi-inp" data-lay-input="upperH" value="${upH}" min="110" max="240" step="5" inputmode="numeric" aria-label="Altura aéreos sobre piso en cm">
          <span class="fw-pi-unit">cm</span>
          <button type="button" class="fw-pi-step" data-act="fwLayUpperHStep" data-delta="5" aria-label="Sumar 5 cm">+</button>
        </div>
        <button type="button" class="fw-ec-pill is-sink${alTecho ? ' active' : ''}" data-act="fwLayUpperAlTecho">${alTecho ? '✓ Al techo' : 'Al techo'}</button>
      </div>
    </div>`;
  } else if (sel && sel.kind === 'wall') {
    const w = walls.find((x) => x.id === sel.id);
    if (w) {
      const len = fwWallLenCm(w);
      const hasUp = w.hasUpper !== undefined ? !!w.hasUpper : !!w.hasFurniture;
      inspectorHTML = `<div class="fw-pad-insp">
        <div class="fw-pad-insp-row">
          <span class="fw-pi-tag">${esc(w.label || 'Pared')}${activeGrp ? ' · Grupo' : ''}</span>
          <div class="fw-pi-num">
            <button type="button" class="fw-pi-step" data-act="fwLayWallStep" data-id="${esc(w.id)}" data-delta="-10" aria-label="Restar 10 cm">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="wallLen" data-id="${esc(w.id)}" value="${len}" min="40" max="1200" step="5" inputmode="numeric" aria-label="Medida pared en cm">
            <span class="fw-pi-unit">cm</span>
            <button type="button" class="fw-pi-step" data-act="fwLayWallStep" data-id="${esc(w.id)}" data-delta="10" aria-label="Sumar 10 cm">+</button>
          </div>
          <button type="button" class="fw-ec-del is-rm" data-act="fwLayDelWall" data-id="${esc(w.id)}" aria-label="Eliminar pared">${icon('trash', 'xs')}</button>
        </div>
        <div class="fw-elev-chips">
          <button type="button" class="fw-ec-pill" data-act="fwLayFlipSide" data-id="${esc(w.id)}">Lado ⇄</button>
          ${activeGrp ? `<button type="button" class="fw-ec-pill" data-act="fwLayUngroup" data-id="${esc(activeGrp.id)}">Desagrupar</button>` : ''}
        </div>
      </div>`;
    }
  } else if (sel && sel.kind === 'window') {
    const win = windows.find((x) => x.id === sel.id);
    if (win) {
      const ww = walls.find((x) => x.id === win.wallId);
      const wLen = ww ? fwWallLenCm(ww) : 300;
      const wW = Math.round(Number(win.widthCm) || 120);
      const wH = Math.round(Number(win.heightCm) || 100);
      const wSill = Math.round(Number(win.sillCm) ?? 110);
      const wOff = Math.max(0, Math.min(wLen - wW, Number(win.offsetCm) || 0));
      const dimOpen = !!state.fwLayDimOpen;
      let win2dHTML = '';
      if (dimOpen) {
        const pxPerCm = Math.min(92 / Math.max(40, wW), 94 / Math.max(120, wSill + wH));
        const dw = Math.max(42, Math.round(wW * pxPerCm));
        const dh = Math.max(26, Math.round(wH * pxPerCm));
        const ds = Math.max(16, Math.round(wSill * pxPerCm));
        const floorY = 126;
        const winY = Math.max(26, floorY - ds - dh);
        const winHpx = Math.max(22, floorY - ds - winY);
        const cornerX = 24;
        const winX = Math.round(146 - dw / 2);
        const topDimY = Math.max(15, winY - 12);
        const rightDimX = winX + dw + 12;
        const sillMidY = Math.round((winY + winHpx + floorY) / 2);
        const hMidY = Math.round(winY + winHpx / 2);
        const esqDimY = Math.round(winY + winHpx / 2);
        win2dHTML = `<div class="fw-pad-dim-drawer" role="region" aria-label="Dibujo 2D de ventana">
          <div class="fw-2d-stage">
            <svg viewBox="0 0 320 140" class="fw-2d-svg" aria-hidden="true">
              <line x1="${cornerX}" y1="16" x2="${cornerX}" y2="${floorY}" class="fw-2d-corner" />
              <line x1="${cornerX}" y1="${floorY}" x2="226" y2="${floorY}" class="fw-2d-floor" />
              <rect x="${winX}" y="${winY}" width="${dw}" height="${winHpx}" rx="2" class="fw-2d-win-box" />
              <line x1="${winX + dw / 2}" y1="${winY}" x2="${winX + dw / 2}" y2="${winY + winHpx}" class="fw-2d-win-mul" />
              <line x1="${winX}" y1="${winY + winHpx / 2}" x2="${winX + dw}" y2="${winY + winHpx / 2}" class="fw-2d-win-mul" />
              <!-- Línea de cota Desde esquina -->
              <line x1="${cornerX}" y1="${esqDimY}" x2="${winX}" y2="${esqDimY}" class="fw-2d-dimline is-muted" />
              <line x1="${winX}" y1="${esqDimY - 5}" x2="${winX}" y2="${esqDimY + 5}" class="fw-2d-tick is-muted" />
              <!-- Línea de cota Ancho -->
              <line x1="${winX}" y1="${topDimY}" x2="${winX + dw}" y2="${topDimY}" class="fw-2d-dimline is-win" />
              <line x1="${winX}" y1="${topDimY - 4}" x2="${winX}" y2="${winY - 2}" class="fw-2d-tick is-win" />
              <line x1="${winX + dw}" y1="${topDimY - 4}" x2="${winX + dw}" y2="${winY - 2}" class="fw-2d-tick is-win" />
              <!-- Línea de cota Alto -->
              <line x1="${rightDimX}" y1="${winY}" x2="${rightDimX}" y2="${winY + winHpx}" class="fw-2d-dimline is-win" />
              <line x1="${winX + dw + 2}" y1="${winY}" x2="${rightDimX + 4}" y2="${winY}" class="fw-2d-tick is-win" />
              <line x1="${winX + dw + 2}" y1="${winY + winHpx}" x2="${rightDimX + 4}" y2="${winY + winHpx}" class="fw-2d-tick is-win" />
              <!-- Línea de cota Altura piso -->
              <line x1="${rightDimX}" y1="${winY + winHpx}" x2="${rightDimX}" y2="${floorY}" class="fw-2d-dimline is-muted" />
              <line x1="${winX + dw + 2}" y1="${floorY}" x2="${rightDimX + 4}" y2="${floorY}" class="fw-2d-tick is-muted" />
              <text x="${cornerX}" y="${floorY + 11}" text-anchor="middle" class="fw-2d-caption">ESQ.</text>
              <text x="146" y="${floorY + 11}" text-anchor="middle" class="fw-2d-caption">PISO</text>
            </svg>
            <label class="fw-2d-pill" style="left:${Math.round(((cornerX + winX) / 2) / 3.2)}%;top:${Math.round((esqDimY - 12) / 1.4)}%" title="Distancia desde esquina A">
              <span>Esq</span>
              <input type="number" class="fw-2d-inp" data-lay-input="winOff" data-id="${esc(win.id)}" value="${Math.round(wOff)}" min="0" max="${Math.max(0, wLen - wW)}" step="5" inputmode="numeric">
              <em>cm</em>
            </label>
            <label class="fw-2d-pill is-win" style="left:${Math.round((winX + dw / 2) / 3.2)}%;top:${Math.max(4, Math.round((topDimY - 12) / 1.4))}%" title="Ancho ventana">
              <span>A</span>
              <input type="number" class="fw-2d-inp" data-lay-input="winW" data-id="${esc(win.id)}" value="${wW}" min="40" max="${Math.max(40, wLen)}" step="5" inputmode="numeric">
              <em>cm</em>
            </label>
            <label class="fw-2d-pill is-win is-right" style="left:${Math.min(72, Math.round((rightDimX + 6) / 3.2))}%;top:${Math.round((hMidY - 12) / 1.4)}%" title="Alto ventana">
              <span>H</span>
              <input type="number" class="fw-2d-inp" data-lay-input="winH" data-id="${esc(win.id)}" value="${wH}" min="30" max="230" step="5" inputmode="numeric">
              <em>cm</em>
            </label>
            <label class="fw-2d-pill is-right" style="left:${Math.min(70, Math.round((rightDimX + 6) / 3.2))}%;top:${Math.min(76, Math.round((sillMidY - 11) / 1.4))}%" title="Altura desde el piso">
              <span>Piso</span>
              <input type="number" class="fw-2d-inp" data-lay-input="winSill" data-id="${esc(win.id)}" value="${wSill}" min="10" max="210" step="5" inputmode="numeric">
              <em>cm</em>
            </label>
          </div>
        </div>`;
      }
      inspectorHTML = `<div class="fw-pad-insp${dimOpen ? ' has-drawer' : ''}">
        ${win2dHTML}
        <div class="fw-pad-insp-row">
          <span class="fw-pi-tag is-window">Ventana · ${wW}×${wH}</span>
          <div class="fw-elev-chips" style="margin:0">
            <button type="button" class="fw-ec-pill fw-dim-toggle${dimOpen ? ' active' : ''}" data-act="fwLayDimToggle">Medidas ${dimOpen ? '⌄' : '⌃'}</button>
          </div>
          <button type="button" class="fw-ec-del is-rm" data-act="fwLayDelWin" data-id="${esc(win.id)}" aria-label="Quitar ventana">${icon('trash', 'xs')}</button>
        </div>
      </div>`;
    }
  } else if (sel && sel.kind === 'door') {
    const dr = (rl.doors || []).find((x) => x.id === sel.id);
    if (dr) {
      const dw = walls.find((x) => x.id === dr.wallId);
      const wLen = dw ? fwWallLenCm(dw) : 300;
      const dW = Math.round(Number(dr.widthCm) || 80);
      const dH = Math.round(Number(dr.heightCm) || 210);
      const dOff = Math.max(0, Math.min(wLen - dW, Math.round(Number(dr.offsetCm) || 0)));
      inspectorHTML = `<div class="fw-pad-insp">
        <div class="fw-pad-insp-row">
          <span class="fw-pi-tag">Puerta · ${esc(dw?.label || 'Pared')}</span>
          <button type="button" class="fw-ec-del is-rm" data-act="fwLayDelDoor" data-id="${esc(dr.id)}" aria-label="Eliminar puerta">${icon('trash', 'xs')}</button>
        </div>
        <div class="fw-pi-num-pair">
          <div class="fw-pi-num">
            <span class="fw-pi-unit" style="margin-left:2px">A</span>
            <button type="button" class="fw-pi-step" data-act="fwLayDoorStep" data-id="${esc(dr.id)}" data-field="widthCm" data-delta="-5">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="doorW" data-id="${esc(dr.id)}" value="${dW}" min="60" max="${Math.min(180, wLen)}" step="5" inputmode="numeric">
            <button type="button" class="fw-pi-step" data-act="fwLayDoorStep" data-id="${esc(dr.id)}" data-field="widthCm" data-delta="5">+</button>
          </div>
          <div class="fw-pi-num">
            <span class="fw-pi-unit" style="margin-left:2px">H</span>
            <button type="button" class="fw-pi-step" data-act="fwLayDoorStep" data-id="${esc(dr.id)}" data-field="heightCm" data-delta="-5">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="doorH" data-id="${esc(dr.id)}" value="${dH}" min="180" max="260" step="5" inputmode="numeric">
            <button type="button" class="fw-pi-step" data-act="fwLayDoorStep" data-id="${esc(dr.id)}" data-field="heightCm" data-delta="5">+</button>
          </div>
        </div>
        <div class="fw-pad-insp-row" style="margin-top:4px">
          <span class="fw-pi-unit">Desde esq. A</span>
          <div class="fw-pi-num">
            <button type="button" class="fw-pi-step" data-act="fwLayDoorStep" data-id="${esc(dr.id)}" data-field="offsetCm" data-delta="-5">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="doorOff" data-id="${esc(dr.id)}" value="${dOff}" min="0" max="${Math.max(0, wLen - dW)}" step="5" inputmode="numeric">
            <span class="fw-pi-unit">cm</span>
            <button type="button" class="fw-pi-step" data-act="fwLayDoorStep" data-id="${esc(dr.id)}" data-field="offsetCm" data-delta="5">+</button>
          </div>
        </div>
      </div>`;
    }
  } else if (sel && sel.kind === 'tower') {
    const tw = towers.find((x) => x.id === sel.id);
    if (tw) {
      const twWall = walls.find((x) => x.id === tw.wallId);
      const wLen = twWall ? fwWallLenCm(twWall) : 300;
      const tW = Math.round(Number(tw.widthCm) || 63);
      inspectorHTML = `<div class="fw-pad-insp">
        <div class="fw-pad-insp-row">
          <span class="fw-pi-tag">Torre · ${esc(twWall?.label || 'Pared')}</span>
          <div class="fw-pi-num">
            <button type="button" class="fw-pi-step" data-act="fwLayTowerWStep" data-id="${esc(tw.id)}" data-delta="-1" aria-label="Restar 1 cm">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="towerW" data-id="${esc(tw.id)}" value="${tW}" min="40" max="${Math.max(40, Math.min(120, wLen))}" step="1" inputmode="numeric" aria-label="Ancho torre en cm">
            <span class="fw-pi-unit">cm</span>
            <button type="button" class="fw-pi-step" data-act="fwLayTowerWStep" data-id="${esc(tw.id)}" data-delta="1" aria-label="Sumar 1 cm">+</button>
          </div>
          <button type="button" class="fw-ec-del is-rm" data-act="fwLayDelTower" data-id="${esc(tw.id)}" aria-label="Quitar torre">${icon('trash', 'xs')}</button>
        </div>
      </div>`;
    }
  } else if (sel && sel.kind === 'fridge' && fridge) {
    const fw = walls.find((x) => x.id === fridge.wallId);
    const wLen = fw ? fwWallLenCm(fw) : 300;
    const fW = Math.round(Number(fridge.widthCm) || 80);
    const fH = Math.round(Number(fridge.heightCm) || 180);
    const fD = Math.round(Number(fridge.depthCm) || 70);
    const dimOpen = !!state.fwLayDimOpen;
    let fridge2dHTML = '';
    if (dimOpen) {
      const floorY = 124;
      const sc = Math.min(82 / Math.max(120, fH), 66 / Math.max(55, fW), 62 / Math.max(50, fD));
      const dw = Math.max(36, Math.round(fW * sc));
      const dh = Math.max(56, Math.round(fH * sc));
      const dd = Math.max(30, Math.round(fD * sc));
      const fy = floorY - dh;
      const splitY = fy + Math.round(dh * 0.66);
      const fx = Math.round(112 - dw / 2);
      const sx = Math.round(236 - dd / 2);
      const topDimY = Math.max(16, fy - 12);
      const leftDimX = fx - 12;
      const overH = fridge.overCabinet ? 18 : 0;
      const overSvgF = fridge.overCabinet ? `<rect x="${fx}" y="${Math.max(20, fy - overH - 2)}" width="${dw}" height="${overH}" rx="1.5" class="fw-2d-over-box" />` : '';
      const overSvgS = fridge.overCabinet ? `<rect x="${sx}" y="${Math.max(20, fy - overH - 2)}" width="${dd}" height="${overH}" rx="1.5" class="fw-2d-over-box" />` : '';
      fridge2dHTML = `<div class="fw-pad-dim-drawer" role="region" aria-label="Dibujo 2D de refrigerador">
        <div class="fw-2d-stage">
          <svg viewBox="0 0 320 140" class="fw-2d-svg" aria-hidden="true">
            <line x1="58" y1="${floorY}" x2="294" y2="${floorY}" class="fw-2d-floor" />
            <!-- Frente -->
            ${overSvgF}
            <rect x="${fx}" y="${fy}" width="${dw}" height="${dh}" rx="3" class="fw-2d-fridge-box" />
            <line x1="${fx}" y1="${splitY}" x2="${fx + dw}" y2="${splitY}" class="fw-2d-fridge-split" />
            <line x1="${fx + dw - 6}" y1="${fy + 10}" x2="${fx + dw - 6}" y2="${splitY - 7}" class="fw-2d-fridge-handle" />
            <line x1="${fx + dw - 6}" y1="${splitY + 6}" x2="${fx + dw - 6}" y2="${floorY - 7}" class="fw-2d-fridge-handle" />
            <!-- Perfil -->
            ${overSvgS}
            <rect x="${sx}" y="${fy}" width="${dd}" height="${dh}" rx="2" class="fw-2d-fridge-box is-side" />
            <line x1="${sx + dd - 5}" y1="${fy}" x2="${sx + dd - 5}" y2="${floorY}" class="fw-2d-fridge-split" />
            <line x1="${sx + dd - 5}" y1="${splitY}" x2="${sx + dd}" y2="${splitY}" class="fw-2d-fridge-split" />
            <!-- Cotas Frente: Ancho + Alto -->
            <line x1="${fx}" y1="${topDimY}" x2="${fx + dw}" y2="${topDimY}" class="fw-2d-dimline" />
            <line x1="${fx}" y1="${topDimY - 4}" x2="${fx}" y2="${fy - 2}" class="fw-2d-tick" />
            <line x1="${fx + dw}" y1="${topDimY - 4}" x2="${fx + dw}" y2="${fy - 2}" class="fw-2d-tick" />
            <line x1="${leftDimX}" y1="${fy}" x2="${leftDimX}" y2="${floorY}" class="fw-2d-dimline" />
            <line x1="${leftDimX - 4}" y1="${fy}" x2="${fx - 2}" y2="${fy}" class="fw-2d-tick" />
            <line x1="${leftDimX - 4}" y1="${floorY}" x2="${fx - 2}" y2="${floorY}" class="fw-2d-tick" />
            <!-- Cota Perfil: Profundidad -->
            <line x1="${sx}" y1="${topDimY}" x2="${sx + dd}" y2="${topDimY}" class="fw-2d-dimline" />
            <line x1="${sx}" y1="${topDimY - 4}" x2="${sx}" y2="${fy - 2}" class="fw-2d-tick" />
            <line x1="${sx + dd}" y1="${topDimY - 4}" x2="${sx + dd}" y2="${fy - 2}" class="fw-2d-tick" />
            <text x="${fx + dw / 2}" y="${floorY + 11}" text-anchor="middle" class="fw-2d-caption">FRENTE</text>
            <text x="${sx + dd / 2}" y="${floorY + 11}" text-anchor="middle" class="fw-2d-caption">PERFIL</text>
          </svg>
          <label class="fw-2d-pill" style="left:${Math.round((fx + dw / 2) / 3.2)}%;top:${Math.max(2, Math.round((topDimY - 12) / 1.4))}%" title="Ancho refrigerador">
            <span>A</span>
            <input type="number" class="fw-2d-inp" data-lay-input="fridgeW" value="${fW}" min="55" max="${Math.max(55, wLen)}" step="5" inputmode="numeric">
            <em>cm</em>
          </label>
          <label class="fw-2d-pill is-left" style="left:1%;top:${Math.round(((fy + floorY) / 2 - 11) / 1.4)}%" title="Alto refrigerador">
            <span>H</span>
            <input type="number" class="fw-2d-inp" data-lay-input="fridgeH" value="${fH}" min="120" max="230" step="5" inputmode="numeric">
            <em>cm</em>
          </label>
          <label class="fw-2d-pill" style="left:${Math.round((sx + dd / 2) / 3.2)}%;top:${Math.max(2, Math.round((topDimY - 12) / 1.4))}%" title="Profundidad refrigerador">
            <span>P</span>
            <input type="number" class="fw-2d-inp" data-lay-input="fridgeD" value="${fD}" min="50" max="95" step="5" inputmode="numeric">
            <em>cm</em>
          </label>
        </div>
      </div>`;
    }
    inspectorHTML = `<div class="fw-pad-insp${dimOpen ? ' has-drawer' : ''}">
      ${fridge2dHTML}
      <div class="fw-pad-insp-row">
        <span class="fw-pi-tag">Refri · ${fW}×${fH}×${fD}</span>
        <div class="fw-elev-chips" style="margin:0">
          <button type="button" class="fw-ec-pill fw-dim-toggle${dimOpen ? ' active' : ''}" data-act="fwLayDimToggle">Medidas ${dimOpen ? '⌄' : '⌃'}</button>
        </div>
        <button type="button" class="fw-ec-del is-rm" data-act="fwLayDelFridge" aria-label="Quitar refrigerador">${icon('trash', 'xs')}</button>
      </div>
    </div>`;
  } else if (sel && sel.kind === 'gap') {
    const g = gaps.find((x) => x.id === sel.id);
    if (g) {
      const gw = walls.find((x) => x.id === g.wallId);
      const wLen = gw ? fwWallLenCm(gw) : 300;
      const gW = Math.round(Number(g.widthCm) || 60);
      const maxW = Math.max(20, wLen);
      inspectorHTML = `<div class="fw-pad-insp">
        <div class="fw-pad-insp-row">
          <span class="fw-pi-tag">Libre</span>
          <div class="fw-pi-num">
            <button type="button" class="fw-pi-step" data-act="fwLayGapWStep" data-id="${esc(g.id)}" data-delta="-5" aria-label="Restar 5 cm">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="gapW" data-id="${esc(g.id)}" value="${gW}" min="20" max="${maxW}" step="5" inputmode="numeric" aria-label="Ancho espacio libre en cm">
            <span class="fw-pi-unit">cm</span>
            <button type="button" class="fw-pi-step" data-act="fwLayGapWStep" data-id="${esc(g.id)}" data-delta="5" aria-label="Sumar 5 cm">+</button>
          </div>
          <button type="button" class="fw-ec-del is-rm" data-act="fwLayDelGap" data-id="${esc(g.id)}" aria-label="Quitar espacio libre">${icon('trash', 'xs')}</button>
        </div>
      </div>`;
    }
  } else if (sel && sel.kind === 'island' && island) {
    const iLen = Number(island.lengthCm) || 180;
    const iDep = Number(island.depthCm) || 80;
    inspectorHTML = `<div class="fw-pad-insp">
      <div class="fw-pad-insp-row">
        <span class="fw-pi-tag">Isla${activeGrp ? ' · Grupo' : ''}</span>
        <div class="fw-pi-num">
          <button type="button" class="fw-pi-step" data-act="fwLayIslandLenStep" data-delta="-10">−</button>
          <input type="number" class="fw-pi-inp" data-lay-input="islandLen" value="${Math.round(iLen)}" min="80" max="420" step="10" inputmode="numeric">
          <span class="fw-pi-unit">cm</span>
          <button type="button" class="fw-pi-step" data-act="fwLayIslandLenStep" data-delta="10">+</button>
        </div>
        <button type="button" class="fw-ec-del is-rm" data-act="fwLayDelIsland" aria-label="Quitar isla">${icon('trash', 'xs')}</button>
      </div>
      <div class="fw-elev-chips">
        ${[60, 80, 95].map((dOpt) => `<button type="button" class="fw-ec-pill is-sink${iDep === dOpt ? ' active' : ''}" data-act="fwLayIslandDepth" data-val="${dOpt}">Fondo ${dOpt}</button>`).join('')}
        <button type="button" class="fw-ec-pill" data-act="fwLayIslandRot">Rotar 90° ⇄</button>
        ${activeGrp ? `<button type="button" class="fw-ec-pill" data-act="fwLayUngroup" data-id="${esc(activeGrp.id)}">Desagrupar</button>` : ''}
      </div>
    </div>`;
  } else if (sel && sel.kind === 'point') {
    const pt = points.find((x) => x.id === sel.id);
    if (pt) {
      const pw = walls.find((x) => x.id === pt.wallId);
      const pm = ptMeta[pt.kind] || ptMeta.luz;
      const fromEnd = pt.anchor === 'end';
      const canFloor = pt.kind === 'desague' || pt.kind === 'gas';
      const isFloor = canFloor && pt.mount === 'floor';
      inspectorHTML = `<div class="fw-pad-insp">
        <div class="fw-pad-insp-row">
          <span class="fw-pi-tag is-${esc(pt.kind)}">${pm.label} · ${esc(pw?.label || 'Pared')}</span>
          <div class="fw-elev-chips" style="margin:0">
            <button type="button" class="fw-ec-pill${!fromEnd ? ' active' : ''}" data-act="fwLayPtAnchor" data-id="${esc(pt.id)}" data-val="start">Esq. A</button>
            <button type="button" class="fw-ec-pill${fromEnd ? ' active' : ''}" data-act="fwLayPtAnchor" data-id="${esc(pt.id)}" data-val="end">Esq. B</button>
          </div>
          <button type="button" class="fw-ec-del is-rm" data-act="fwLayDelPt" data-id="${esc(pt.id)}" aria-label="Eliminar punto">${icon('trash', 'xs')}</button>
        </div>
        ${canFloor ? `<div class="fw-elev-chips">
          <button type="button" class="fw-ec-pill is-sink${!isFloor ? ' active' : ''}" data-act="fwLayPtMount" data-id="${esc(pt.id)}" data-val="wall">Pared</button>
          <button type="button" class="fw-ec-pill is-sink${isFloor ? ' active' : ''}" data-act="fwLayPtMount" data-id="${esc(pt.id)}" data-val="floor">Suelo</button>
        </div>` : ''}
        <div class="fw-pad-pt-inputs">
          <label class="fw-pi-field">
            <span>Desde esq. ${fromEnd ? 'B' : 'A'}</span>
            <span class="fw-pi-num">
              <input type="number" class="fw-pi-inp" data-lay-input="ptDist" data-id="${esc(pt.id)}" value="${Math.round(Number(pt.distCm) ?? 60)}" min="0" max="${pw ? fwWallLenCm(pw) : 900}" step="5" inputmode="numeric">
              <span class="fw-pi-unit">cm</span>
            </span>
          </label>
          ${!isFloor ? `<label class="fw-pi-field">
            <span>Altura piso</span>
            <span class="fw-pi-num">
              <input type="number" class="fw-pi-inp" data-lay-input="ptHeight" data-id="${esc(pt.id)}" value="${Math.round(Number(pt.heightCm) || pm.defH)}" min="10" max="240" step="5" inputmode="numeric">
              <span class="fw-pi-unit">cm</span>
            </span>
          </label>` : ''}
        </div>
      </div>`;
    }
  } else {
    const ceilCm = Math.round(Number(rl.ceilingCm) || 240);
    inspectorHTML = `<div class="fw-pad-insp">
      <div class="fw-pad-insp-row">
        <span class="fw-pi-tag">Altura lugar (H)</span>
        <div class="fw-pi-num">
          <button type="button" class="fw-pi-step" data-act="fwLayCeilingStep" data-delta="-5" aria-label="Restar 5 cm">−</button>
          <input type="number" class="fw-pi-inp" data-lay-input="ceilingH" value="${ceilCm}" min="180" max="400" step="5" inputmode="numeric" aria-label="Altura del lugar en cm">
          <span class="fw-pi-unit">cm</span>
          <button type="button" class="fw-pi-step" data-act="fwLayCeilingStep" data-delta="5" aria-label="Sumar 5 cm">+</button>
        </div>
      </div>
    </div>`;
  }

  const hintByTool = {
    select: multiMode
      ? 'Toca elementos para seleccionar y agrupar'
      : 'Arrastra el fondo para mover · Pellizca para zoom',
    wall: 'Modo paredes activo · Dibuja varias seguidas',
    furn: 'Toca una pared para activar o quitar muebles base',
    upper: 'Toca una pared para activar o quitar aéreos',
    fridge: 'Toca la pared donde va el refrigerador',
    tower: 'Toca la pared donde va la torre de hornos',
    gap: 'Toca una pared para dejar un espacio libre',
    window: 'Toca una pared para ubicar una ventana',
    agua: 'Toca una pared para marcar punto de agua',
    luz: 'Toca una pared para marcar punto eléctrico',
    gas: 'Toca una pared para marcar punto de gas',
    desague: 'Toca una pared para marcar desagüe',
    island: 'Toca la cuadrícula donde va la isla',
  };

  const sumTxt = walls.length || island
    ? `${walls.length} ${walls.length === 1 ? 'pared' : 'paredes'} · ${fwRound1(f.base?.ml || 0)} ml${island ? ' · Isla' : ''}${fridge ? ' · Refri' : ''}${towers.length ? ` · ${towers.length}T` : ''}${points.length ? ` · ${points.length} pt.` : ''}`
    : 'En blanco';

  const emptyHintSvg = (!walls.length && !island)
    ? `<text class="fw-pad-empty-txt" x="${minX + vbW / 2}" y="${minY + vbH / 2}" text-anchor="middle" dominant-baseline="central">En blanco · Usa el lápiz para dibujar</text>`
    : '';

  const undoDisabled = !(Array.isArray(state.fwLayUndo) && state.fwLayUndo.length > 0);
  const renderToolBtn = (t) => `<button type="button" class="fw-pad-tool is-${t.key}${tool === t.key ? ' active' : ''}" data-act="fwLayTool" data-tool="${t.key}">${t.ico}<span>${t.label}</span></button>`;

  if (isFullscreen) {
    return `<div class="fw-pad-full" id="fwLayFull" role="dialog" aria-label="Configurador de layout">
      <div class="fw-pad-full-head">
        <button type="button" class="fw-pad-back" data-act="fwLayCloseFull" aria-label="Atrás" title="Atrás">
          <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11.2 4L6 9l5.2 5"/></svg>
        </button>
        <div class="fw-pad-full-meta" style="margin-right:auto">
          <span class="fw-pad-full-title">Layout</span>
          <span class="fw-pad-summary">${sumTxt}</span>
        </div>
        <div class="fw-pad-head-acts">
          <button type="button" class="fw-pad-ceil-pill${state.fwLayCeilOpen ? ' active' : ''}" data-act="fwLayToggleCeil" aria-label="Altura del lugar (H)" aria-expanded="${!!state.fwLayCeilOpen}">
            <span>H</span><strong>${Math.round(Number(rl.ceilingCm) || 240)}</strong>
          </button>
          <button type="button" class="fw-pad-undo" data-act="fwLayUndo"${undoDisabled ? ' disabled' : ''} aria-label="Deshacer" title="Deshacer">
            <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 7.5H11a3.5 3.5 0 1 1 0 7H8.5"/><path d="M7.5 4.8L4.5 7.5l3 2.7"/></svg>
          </button>
          <button type="button" class="fw-pad-done" data-act="fwLayNextMod">Siguiente</button>
        </div>
      </div>
      ${state.fwLayCeilOpen ? (() => {
        const ceilCm = Math.round(Number(rl.ceilingCm) || 240);
        return `<div class="fw-pad-ceil-bar" role="region" aria-label="Altura del lugar">
          <div class="fw-pad-ceil-row">
            <span class="fw-pi-tag">Altura lugar (H)</span>
            <div class="fw-pi-num">
              <button type="button" class="fw-pi-step" data-act="fwLayCeilingStep" data-delta="-5" aria-label="Restar 5 cm">−</button>
              <input type="number" class="fw-pi-inp" data-lay-input="ceilingH" value="${ceilCm}" min="180" max="400" step="5" inputmode="numeric" aria-label="Altura del lugar en cm">
              <span class="fw-pi-unit">cm</span>
              <button type="button" class="fw-pi-step" data-act="fwLayCeilingStep" data-delta="5" aria-label="Sumar 5 cm">+</button>
            </div>
          </div>
          <div class="fw-pad-ceil-presets">
            ${[220, 240, 260, 280].map((v) => `<button type="button" class="fw-ec-pill${ceilCm === v ? ' active' : ''}" data-act="fwLayCeilingSet" data-val="${v}">${v} cm</button>`).join('')}
          </div>
        </div>`;
      })() : ''}
      <div class="fw-pad-tool-carousel" role="toolbar" aria-label="Herramientas de layout">
        <div class="fw-pad-tool-tabs" role="tablist" aria-label="Categoría de componentes">
          <button type="button" class="fw-pad-tool-tab${(state.fwLayToolPage || 0) === 0 ? ' active' : ''}" data-act="fwLayToolTab" data-page="0" role="tab" aria-selected="${(state.fwLayToolPage || 0) === 0}">Ambiente</button>
          <button type="button" class="fw-pad-tool-tab${(state.fwLayToolPage || 0) === 1 ? ' active' : ''}" data-act="fwLayToolTab" data-page="1" role="tab" aria-selected="${(state.fwLayToolPage || 0) === 1}">Muebles</button>
          <div class="fw-pad-tool-dots" aria-hidden="true">
            <span class="fw-pad-tool-dot${(state.fwLayToolPage || 0) === 0 ? ' active' : ''}"></span>
            <span class="fw-pad-tool-dot${(state.fwLayToolPage || 0) === 1 ? ' active' : ''}"></span>
          </div>
        </div>
        <div class="fw-pad-tool-deck" id="fwPadToolDeck" data-page="${state.fwLayToolPage || 0}">
          <div class="fw-pad-tool-slide" data-slide="0">${toolsEnv.map(renderToolBtn).join('')}</div>
          <div class="fw-pad-tool-slide" data-slide="1">${toolsFurn.map(renderToolBtn).join('')}</div>
        </div>
      </div>
      <div class="fw-pad-wrap fw-pad-full-stage" id="fwPadWrap">
        <svg class="fw-pad-svg is-full" id="fwPadSvg" viewBox="${minX} ${minY} ${vbW} ${vbH}" data-tool="${esc(tool)}" data-vb="${minX},${minY},${vbW},${vbH}" preserveAspectRatio="xMidYMid meet">
          <defs>
            <pattern id="fwPadGridMinor" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" class="fw-pad-grid-minor" vector-effect="non-scaling-stroke" />
            </pattern>
            <pattern id="fwPadGridMajor" width="100" height="100" patternUnits="userSpaceOnUse">
              <rect width="100" height="100" fill="url(#fwPadGridMinor)" />
              <path d="M 100 0 L 0 0 0 100" fill="none" class="fw-pad-grid-major" vector-effect="non-scaling-stroke" />
            </pattern>
          </defs>
          <rect x="${minX - 2400}" y="${minY - 2400}" width="${vbW + 4800}" height="${vbH + 4800}" fill="url(#fwPadGridMajor)" />
          ${emptyHintSvg}
          <g class="fw-pad-layer-furn">${furnBands.join('')}</g>
          <g class="fw-pad-layer-upper">${upperBands.join('')}</g>
          <g class="fw-pad-layer-gaps">${gapSvg.join('')}</g>
          <g class="fw-pad-layer-towers">${towerSvg.join('')}</g>
          <g class="fw-pad-layer-fridge">${fridgeSvg.join('')}</g>
          <g class="fw-pad-layer-island">${islandSvg}</g>
          <g class="fw-pad-layer-walls">${wallLines.join('')}</g>
          <g class="fw-pad-layer-wins">${winSvg.join('')}</g>
          <g class="fw-pad-layer-dims">${wallLabels.join('')}</g>
          <g class="fw-pad-layer-beacons">${cornerBeacons.join('')}</g>
          <g class="fw-pad-layer-pts">${ptsSvg.join('')}</g>
          <g id="fwPadPreview" style="display:none">
            <line id="fwPadPrevLine" class="fw-pad-prev-line" x1="0" y1="0" x2="0" y2="0" />
            <circle id="fwPadPrevStart" class="fw-pad-prev-dot" cx="0" cy="0" r="6" />
            <circle id="fwPadPrevEnd" class="fw-pad-prev-dot" cx="0" cy="0" r="6" />
            <g id="fwPadPrevTag" class="fw-pad-dim is-live">
              <rect x="-30" y="-11" width="60" height="22" rx="11" />
              <text id="fwPadPrevTxt" text-anchor="middle" dominant-baseline="central">0 cm</text>
            </g>
          </g>
          <g id="fwPadMovePreview" style="display:none">
            <line id="fwPadMoveLine" class="fw-pad-move-line" x1="0" y1="0" x2="0" y2="0" />
            <circle id="fwPadMoveStart" class="fw-pad-prev-dot" cx="0" cy="0" r="6" />
            <circle id="fwPadMoveEnd" class="fw-pad-prev-dot" cx="0" cy="0" r="6" />
            <g id="fwPadMoveTag" class="fw-pad-dim is-live">
              <rect x="-34" y="-11" width="68" height="22" rx="11" />
              <text id="fwPadMoveTxt" text-anchor="middle" dominant-baseline="central">Mover</text>
            </g>
          </g>
        </svg>
        ${tool === 'wall' ? `<button type="button" class="fw-pad-wall-done" data-act="fwLayWallDone" aria-label="Listas las paredes" title="Listas las paredes">
          <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.2 9.4l3.1 3.1 6.5-7"/></svg>
        </button>` : ''}
        <button type="button" class="fw-pad-multi-btn${multiMode ? ' active' : ''}" data-act="fwLayToggleMulti" aria-label="Selección múltiple" title="Selección múltiple">
          <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3.2 2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="12" height="12" rx="2"/></svg>
        </button>
        <div class="fw-pad-hint">${esc(hintByTool[tool] || '')}</div>
      </div>
      ${inspectorHTML}
    </div>`;
  }

  return `<button type="button" class="fw-pad-preview-card" data-act="fwLayOpenFull" aria-label="Abrir configurador de layout en pantalla completa">
    <div class="fw-pad-pc-head">
      <span class="fw-pad-pc-title">Layout</span>
      <span class="fw-pad-summary">${sumTxt}</span>
    </div>
    <div class="fw-pad-pc-canvas">
      <svg class="fw-pad-svg is-thumb" viewBox="${minX} ${minY} ${vbW} ${vbH}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <pattern id="fwPadGridMinorThumb" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M 10 0 L 0 0 0 10" fill="none" class="fw-pad-grid-minor" vector-effect="non-scaling-stroke" />
          </pattern>
          <pattern id="fwPadGridMajorThumb" width="100" height="100" patternUnits="userSpaceOnUse">
            <rect width="100" height="100" fill="url(#fwPadGridMinorThumb)" />
            <path d="M 100 0 L 0 0 0 100" fill="none" class="fw-pad-grid-major" vector-effect="non-scaling-stroke" />
          </pattern>
        </defs>
        <rect x="${minX - 1500}" y="${minY - 1500}" width="${vbW + 3000}" height="${vbH + 3000}" fill="url(#fwPadGridMajorThumb)" />
        ${emptyHintSvg}
        <g class="fw-pad-layer-furn">${furnBands.join('')}</g>
        <g class="fw-pad-layer-upper">${upperBands.join('')}</g>
        <g class="fw-pad-layer-gaps">${gapSvg.join('')}</g>
        <g class="fw-pad-layer-towers">${towerSvg.join('')}</g>
        <g class="fw-pad-layer-fridge">${fridgeSvg.join('')}</g>
        <g class="fw-pad-layer-island">${islandSvg}</g>
        <g class="fw-pad-layer-walls">${wallLines.join('')}</g>
        <g class="fw-pad-layer-wins">${winSvg.join('')}</g>
        <g class="fw-pad-layer-dims">${wallLabels.join('')}</g>
        <g class="fw-pad-layer-beacons">${cornerBeacons.join('')}</g>
        <g class="fw-pad-layer-pts">${ptsSvg.join('')}</g>
      </svg>
      <span class="fw-pad-pc-cta">Editar</span>
    </div>
  </button>`;
}

/* ---------- Editor 2D/3D Frontal de Modulación por Pared ---------- */
const FW_MOD_STD_WIDTHS = [30, 40, 60, 80];
const FW_MOD_TYPES_BASE = [
  { key: 'puertas', label: 'Puertas', w: 60, imgKey: 'base' },
  { key: 'horno', label: 'Horno', w: 60, imgKey: 'horno' },
  { key: 'esquinero', label: 'Esquinero', w: 80, imgKey: 'esquinero' },
  { key: 'libre', label: 'Libre', w: 60, imgKey: 'hueco' },
];
const FW_MOD_TYPES_UPPER = [
  { key: 'aereo', label: 'Aéreo', w: 60, imgKey: 'aereos' },
  { key: 'campana', label: 'Campana', w: 60, imgKey: 'campana' },
  { key: 'microondas', label: 'Microondas', w: 60, imgKey: 'microondas' },
  { key: 'vitrina', label: 'Vitrina', w: 60, imgKey: 'vitrina' },
  { key: 'libre', label: 'Libre', w: 60, imgKey: 'hueco' },
];
const FW_MOD_TOP_EQUIP = [
  { key: 'lavaplatos', label: 'Lavaplatos', imgKey: 'lavaplatos' },
  { key: 'encimera', label: 'Encimera', imgKey: 'encimera' },
];
function fwModFurnitureWalls(f) {
  const rl = fwEnsureRoomLayout(f);
  return (rl.walls || []).filter((w) => !!w.hasFurniture || !!w.hasUpper);
}
function fwModTypeMeta(row, key) {
  const list = row === 'upper' ? FW_MOD_TYPES_UPPER : FW_MOD_TYPES_BASE;
  return list.find((x) => x.key === key) || list[0];
}
function fwModStepStdWidth(curW, dir) {
  const cur = Math.round(Number(curW) || 60);
  if (dir > 0) {
    const next = FW_MOD_STD_WIDTHS.find((w) => w > cur);
    return next !== undefined ? next : FW_MOD_STD_WIDTHS[FW_MOD_STD_WIDTHS.length - 1];
  }
  for (let i = FW_MOD_STD_WIDTHS.length - 1; i >= 0; i--) {
    if (FW_MOD_STD_WIDTHS[i] < cur) return FW_MOD_STD_WIDTHS[i];
  }
  return FW_MOD_STD_WIDTHS[0];
}
function fwModSubtractSpans(s0, s1, obstacles, minW = 20) {
  let segs = [{ s0, s1 }];
  (obstacles || []).forEach((ob) => {
    const next = [];
    segs.forEach((sg) => {
      if (ob.s1 <= sg.s0 + 1 || ob.s0 >= sg.s1 - 1) {
        next.push(sg);
      } else {
        if (ob.s0 - sg.s0 >= minW) next.push({ s0: sg.s0, s1: ob.s0 });
        if (sg.s1 - ob.s1 >= minW) next.push({ s0: ob.s1, s1: sg.s1 });
      }
    });
    segs = next;
  });
  return segs.filter((sg) => sg.s1 - sg.s0 >= minW);
}
function fwModWallSpans(f, wall, row) {
  const rl = fwEnsureRoomLayout(f);
  const walls = rl.walls || [];
  const wLen = fwWallLenCm(wall);
  const isUpper = row === 'upper';
  const corners = isUpper ? fwLayoutUpperCornersMap(walls) : fwLayoutCornersMap(walls);
  const c = corners[wall.id] || { start: 0, end: 0 };
  const obs = [];
  if (rl.fridge && rl.fridge.wallId === wall.id) {
    const fw = Math.max(55, Math.min(wLen, Number(rl.fridge.widthCm) || 80));
    const off = Math.max(0, Math.min(wLen - fw, Number(rl.fridge.offsetCm) || 0));
    obs.push({ s0: off, s1: off + fw });
  }
  (rl.towers || []).filter((tw) => tw.wallId === wall.id).forEach((tw) => {
    const twW = Math.max(40, Math.min(wLen, Number(tw.widthCm) || 63));
    const off = Math.max(0, Math.min(wLen - twW, Number(tw.offsetCm) || 0));
    obs.push({ s0: off, s1: off + twW });
  });
  (rl.doors || []).filter((dr) => dr.wallId === wall.id).forEach((dr) => {
    const dw = Math.max(60, Math.min(wLen, Number(dr.widthCm) || 80));
    const off = Math.max(0, Math.min(wLen - dw, Number(dr.offsetCm) || 0));
    obs.push({ s0: off, s1: off + dw });
  });
  if (isUpper) {
    const ceilCm = Math.round(Number(rl.ceilingCm) || 240);
    const upFloor = Math.round(Number(f.aereos?.alturaPisoCm) || 150);
    const upTop = f.aereos?.alTecho ? ceilCm : Math.min(ceilCm, upFloor + 70);
    (rl.windows || []).filter((win) => win.wallId === wall.id).forEach((win) => {
      const ws = Math.max(0, Number(win.sillCm) ?? 110);
      const wh = Math.max(30, Number(win.heightCm) || 100);
      if (ws < upTop - 5 && (ws + wh) > upFloor + 5) {
        const ww = Math.max(40, Math.min(wLen, Number(win.widthCm) || 120));
        const off = Math.max(0, Math.min(wLen - ww, Number(win.offsetCm) || 0));
        obs.push({ s0: off, s1: off + ww });
      }
    });
  }
  return fwModSubtractSpans(c.start, wLen - c.end, obs, 20);
}
function fwModObsSig(f, wall) {
  const bSpans = wall.hasFurniture ? fwModWallSpans(f, wall, 'base') : [];
  const uSpans = wall.hasUpper ? fwModWallSpans(f, wall, 'upper') : [];
  return JSON.stringify(['std2', fwWallLenCm(wall), bSpans, uSpans]);
}
function fwModFillStdWidths(spanW) {
  const total = Math.floor(Number(spanW) || 0);
  if (total < 30) return [];
  // Prefer 60 & 80 first, then 40 & 30; maximize coverage, tie-break by fewest modules
  const opts = [60, 80, 40, 30];
  const best = new Array(total + 1).fill(null);
  best[0] = { used: 0, count: 0, list: [] };
  for (let s = 1; s <= total; s++) {
    let pick = best[s - 1];
    for (let i = 0; i < opts.length; i++) {
      const w = opts[i];
      if (w > s) continue;
      const prev = best[s - w];
      if (!prev) continue;
      const candUsed = prev.used + w;
      const candCount = prev.count + 1;
      if (
        !pick ||
        candUsed > pick.used ||
        (candUsed === pick.used && candCount < pick.count)
      ) {
        pick = { used: candUsed, count: candCount, list: prev.list.concat(w) };
      }
    }
    best[s] = pick;
  }
  return best[total] ? best[total].list : [];
}
function fwModPushUndo(f) {
  if (!f) return;
  if (!Array.isArray(state.fwModUndo)) state.fwModUndo = [];
  try {
    state.fwModUndo.push(JSON.parse(JSON.stringify(f.wallMod || {})));
    if (state.fwModUndo.length > 25) state.fwModUndo.shift();
  } catch (_) {}
}
function fwEnsureWallMod(f, wall) {
  if (!f || !wall) return { base: [], upper: [] };
  if (!f.wallMod || typeof f.wallMod !== 'object') f.wallMod = {};
  const sig = fwModObsSig(f, wall);
  const existing = f.wallMod[wall.id];
  const needsAuto = !existing || !Array.isArray(existing.base) || !Array.isArray(existing.upper) || (!existing.customized && existing.sig !== sig);
  if (needsAuto) {
    const fillRow = (enabled, row, defKey) => {
      if (!enabled) return [];
      const spans = fwModWallSpans(f, wall, row);
      const arr = [];
      spans.forEach((sg) => {
        const spanW = Math.round(sg.s1 - sg.s0);
        const widths = fwModFillStdWidths(spanW);
        let cursor = Math.round(sg.s0);
        widths.forEach((w) => {
          arr.push({ id: fwLayoutUid('m'), type: defKey, xCm: cursor, widthCm: w, top: null });
          cursor += w;
        });
      });
      return arr;
    };
    const baseArr = fillRow(!!wall.hasFurniture, 'base', 'puertas');
    const upperArr = (() => {
      if (!wall.hasUpper) return [];
      const uSpans = fwModWallSpans(f, wall, 'upper');
      if (!uSpans.length) return [];
      if (!baseArr.length) return fillRow(true, 'upper', 'aereo');
      const arr = [];
      // Align aéreos vertically with base modules by default using strictly 30/40/60/80 cm widths
      baseArr.forEach((b) => {
        const bx0 = Math.round(Number(b.xCm) || 0);
        const bx1 = bx0 + Math.round(Number(b.widthCm) || 60);
        uSpans.forEach((sg) => {
          const s0 = Math.max(bx0, Math.round(sg.s0));
          const s1 = Math.min(bx1, Math.round(sg.s1));
          const segW = s1 - s0;
          if (segW < 30) return;
          if (FW_MOD_STD_WIDTHS.includes(segW)) {
            arr.push({ id: fwLayoutUid('m'), type: 'aereo', xCm: s0, widthCm: segW, top: null });
          } else {
            let cursor = s0;
            fwModFillStdWidths(segW).forEach((w) => {
              arr.push({ id: fwLayoutUid('m'), type: 'aereo', xCm: cursor, widthCm: w, top: null });
              cursor += w;
            });
          }
        });
      });
      // Fill any leftover upper free spans not covered by base columns (strictly 30/40/60/80 cm)
      uSpans.forEach((sg) => {
        const occ = arr.map((u) => ({ s0: u.xCm, s1: u.xCm + u.widthCm }));
        fwModSubtractSpans(Math.round(sg.s0), Math.round(sg.s1), occ, 30).forEach((rem) => {
          const spanW = Math.round(rem.s1 - rem.s0);
          let cursor = Math.round(rem.s0);
          fwModFillStdWidths(spanW).forEach((w) => {
            arr.push({ id: fwLayoutUid('m'), type: 'aereo', xCm: cursor, widthCm: w, top: null });
            cursor += w;
          });
        });
      });
      arr.sort((a, b) => a.xCm - b.xCm);
      return arr;
    })();
    f.wallMod[wall.id] = {
      sig,
      customized: false,
      base: baseArr,
      upper: upperArr,
    };
  }
  const wm = f.wallMod[wall.id];
  const wLen = fwWallLenCm(wall);
  // Migrate legacy cajonera → puertas with 3 individual drawers
  if (Array.isArray(wm.base)) {
    wm.base.forEach((m) => {
      if (m.type === 'cajonera') {
        m.type = 'puertas';
        m.drawers = Math.max(1, Number(m.drawers) || 3);
      }
    });
  }
  // Always guarantee zero overlap even on previously saved/customized fichas (fixes overlapping aéreos & base)
  if (Array.isArray(wm.base) && wm.base.length) fwModResolveNoOverlap(wm.base, wLen);
  if (Array.isArray(wm.upper) && wm.upper.length) fwModResolveNoOverlap(wm.upper, wLen);
  return wm;
}
function fwModAddDrawerToWall(f, wall, preferXCm = null) {
  const wm = fwEnsureWallMod(f, wall);
  const bases = (wm.base || []).filter((m) => m.type !== 'libre' && m.type !== 'horno');
  if (!bases.length) return null;
  let target = null;
  if (preferXCm !== null && Number.isFinite(preferXCm)) {
    target = bases.find((m) => preferXCm >= (Number(m.xCm) || 0) && preferXCm <= (Number(m.xCm) || 0) + (Number(m.widthCm) || 60));
    if (!target) {
      target = bases.slice().sort((a, b) => Math.abs((a.xCm + a.widthCm / 2) - preferXCm) - Math.abs((b.xCm + b.widthCm / 2) - preferXCm))[0];
    }
  } else {
    const sel = state.fwModSel;
    if (sel && sel.wallId === wall.id && sel.row === 'base') {
      target = bases.find((m) => m.id === sel.id) || null;
    }
    if (!target) target = bases[0];
  }
  if (target) {
    target.drawers = Math.min(4, Math.max(0, Number(target.drawers) || 0) + 1);
    wm.customized = true;
  }
  return target;
}
function fwModStampTopOnWall(f, wall, topKey, preferXCm = null) {
  const wm = fwEnsureWallMod(f, wall);
  const bases = (wm.base || []).filter((m) => m.type !== 'libre');
  if (!bases.length) {
    const u = fwModAddUnitToWall(f, wall, 'base', 'puertas', preferXCm);
    u.top = topKey;
    wm.customized = true;
    return u;
  }
  let target = null;
  if (preferXCm !== null && Number.isFinite(preferXCm)) {
    target = bases.find((m) => preferXCm >= (Number(m.xCm) || 0) && preferXCm <= (Number(m.xCm) || 0) + (Number(m.widthCm) || 60));
    if (!target) {
      target = bases.slice().sort((a, b) => Math.abs((a.xCm + a.widthCm / 2) - preferXCm) - Math.abs((b.xCm + b.widthCm / 2) - preferXCm))[0];
    }
  } else {
    const sel = state.fwModSel;
    if (sel && sel.wallId === wall.id && sel.row === 'base') {
      target = bases.find((m) => m.id === sel.id) || null;
    }
    if (!target) target = bases.find((m) => !m.top) || bases[0];
  }
  if (target) {
    // Preserva m.type y m.drawers — nunca altera la configuración al poner encimera/lavaplatos
    target.top = target.top === topKey && preferXCm === null ? null : topKey;
    wm.customized = true;
  }
  return target;
}
function fwModResolveNoOverlap(list, wLen, anchorId = null) {
  if (!Array.isArray(list) || !list.length) return;
  list.forEach((m) => {
    m.widthCm = Math.max(15, Math.min(wLen, Math.round(Number(m.widthCm) || 60)));
    m.xCm = Math.max(0, Math.min(Math.max(0, wLen - m.widthCm), Math.round(Number(m.xCm) || 0)));
  });
  list.sort((a, b) => (Number(a.xCm) || 0) - (Number(b.xCm) || 0));
  const ai = anchorId ? list.findIndex((m) => m.id === anchorId) : -1;
  if (ai >= 0) {
    // Push neighbors right of anchor
    for (let i = ai + 1; i < list.length; i++) {
      const prevEnd = list[i - 1].xCm + list[i - 1].widthCm;
      if (list[i].xCm < prevEnd) list[i].xCm = prevEnd;
    }
    // Clamp rightmost and cascade left if overflow
    const last = list[list.length - 1];
    if (last.xCm + last.widthCm > wLen) {
      last.xCm = Math.max(0, wLen - last.widthCm);
      for (let i = list.length - 2; i >= 0; i--) {
        if (list[i].xCm + list[i].widthCm > list[i + 1].xCm) {
          list[i].xCm = list[i + 1].xCm - list[i].widthCm;
        }
      }
    }
    // Push neighbors left of anchor
    for (let i = ai - 1; i >= 0; i--) {
      if (list[i].xCm + list[i].widthCm > list[i + 1].xCm) {
        list[i].xCm = list[i + 1].xCm - list[i].widthCm;
      }
    }
    // Clamp leftmost and cascade right if underflow
    if (list[0].xCm < 0) {
      list[0].xCm = 0;
      for (let i = 1; i < list.length; i++) {
        const prevEnd = list[i - 1].xCm + list[i - 1].widthCm;
        if (list[i].xCm < prevEnd) list[i].xCm = prevEnd;
      }
    }
  } else {
    // Left-to-right non-overlap sweep
    for (let i = 1; i < list.length; i++) {
      const prevEnd = list[i - 1].xCm + list[i - 1].widthCm;
      if (list[i].xCm < prevEnd) list[i].xCm = prevEnd;
    }
    // Right-to-left clamp if overflow
    const last = list[list.length - 1];
    if (last.xCm + last.widthCm > wLen) {
      last.xCm = Math.max(0, wLen - last.widthCm);
      for (let i = list.length - 2; i >= 0; i--) {
        if (list[i].xCm + list[i].widthCm > list[i + 1].xCm) {
          list[i].xCm = Math.max(0, list[i + 1].xCm - list[i].widthCm);
        }
      }
    }
  }
}
function fwModAddUnitToWall(f, wall, row, typeKey, preferXCm = null) {
  const wm = fwEnsureWallMod(f, wall);
  const meta = fwModTypeMeta(row, typeKey);
  const spans = fwModWallSpans(f, wall, row);
  const list = wm[row] || [];
  const wLen = fwWallLenCm(wall);
  const defW = meta.w;

  const occupied = list.map((m) => ({ s0: Number(m.xCm) || 0, s1: (Number(m.xCm) || 0) + (Number(m.widthCm) || 60) }));
  let freeSlots = [];
  (spans.length ? spans : [{ s0: 0, s1: wLen }]).forEach((sg) => {
    freeSlots = freeSlots.concat(fwModSubtractSpans(sg.s0, sg.s1, occupied, 20));
  });

  let xCm = 0;
  let widthCm = defW;
  if (preferXCm !== null && Number.isFinite(preferXCm)) {
    const px = Math.max(0, Math.min(wLen, Math.round(preferXCm / 5) * 5));
    const hit = list.find((m) => px >= (Number(m.xCm) || 0) && px <= (Number(m.xCm) || 0) + (Number(m.widthCm) || 60));
    if (hit) {
      hit.type = meta.key;
      wm.customized = true;
      return hit;
    }
    const slot = freeSlots.find((sg) => px >= sg.s0 && px <= sg.s1) || freeSlots[0];
    if (slot) {
      widthCm = Math.min(defW, Math.round(slot.s1 - slot.s0));
      xCm = Math.max(slot.s0, Math.min(slot.s1 - widthCm, Math.round((px - widthCm / 2) / 5) * 5));
    } else {
      xCm = Math.max(0, Math.min(wLen - Math.min(defW, wLen), Math.round((px - defW / 2) / 5) * 5));
      widthCm = Math.min(defW, wLen);
    }
  } else if (freeSlots.length) {
    const slot = freeSlots[0];
    widthCm = Math.min(defW, Math.round(slot.s1 - slot.s0));
    xCm = Math.round(slot.s0);
  } else {
    const widest = list.slice().sort((a, b) => (b.widthCm || 60) - (a.widthCm || 60))[0];
    if (widest && (widest.widthCm || 60) >= 60) {
      const half = Math.round((widest.widthCm / 2) / 5) * 5;
      const rem = widest.widthCm - half;
      widest.widthCm = half;
      xCm = (Number(widest.xCm) || 0) + half;
      widthCm = rem;
    } else {
      xCm = 0;
      widthCm = Math.min(defW, wLen);
    }
  }
  const newUnit = { id: fwLayoutUid('m'), type: meta.key, xCm: Math.round(xCm), widthCm: Math.max(20, Math.round(widthCm)), top: null };
  list.push(newUnit);
  fwModResolveNoOverlap(list, wLen, newUnit.id);
  wm[row] = list;
  wm.customized = true;
  return newUnit;
}
function fwModPaletteItems(f, query = '') {
  const q = String(query || '').trim().toLowerCase();
  const items = [
    ...FW_MOD_TYPES_BASE.map((t) => ({ id: `base:${t.key}`, row: 'base', kind: 'mod', type: t.key, label: t.label, sub: `Base`, imgKey: t.imgKey })),
    { id: 'drawer:cajon', row: 'base', kind: 'drawer', type: 'cajon', label: 'Cajón', sub: 'Individual', imgKey: 'cajonero' },
    ...FW_MOD_TOP_EQUIP.map((t) => ({ id: `top:${t.key}`, row: 'top', kind: 'top', type: t.key, label: t.label, sub: 'Sobre base', imgKey: t.imgKey })),
    ...FW_MOD_TYPES_UPPER.map((t) => ({ id: `upper:${t.key}`, row: 'upper', kind: 'mod', type: t.key, label: t.label, sub: 'Aéreo', imgKey: t.imgKey })),
  ];
  const accs = (typeof fwAccCatalogFor === 'function') ? fwAccCatalogFor('cocina') : [];
  accs.forEach((a) => {
    items.push({ id: `acc:${a.key}`, row: 'acc', kind: 'acc', key: a.key, label: a.label, sub: 'Accesorio', imgKey: a.key, customUrl: a.photoUrl || null, customColor: a.color || null });
  });
  if (!q) return items;
  return items.filter((it) => it.label.toLowerCase().includes(q) || (it.sub || '').toLowerCase().includes(q));
}
function fwRenderModUnitDetailSVG(rowKey, m, mx, my, mw, hCm, idPfx, doorSide = 'right') {
  const parts = [];
  const t = 2.1; // visible board thickness (~18-20mm scaled)
  const singleHandleX = doorSide === 'left' ? (mx + t + 4.5) : (mx + mw - t - 4.5);
  if (m.type === 'libre') {
    parts.push(`<line class="fw-md-dash" x1="${mx + 3}" y1="${my + 3}" x2="${mx + mw - 3}" y2="${my + hCm - 3}" />`);
    return parts.join('');
  }
  if (rowKey === 'base') {
    const zoc = Math.min(12, hCm * 0.13);
    const bodyH = hCm - zoc;
    // Recessed matte charcoal toe-kick zócalo
    parts.push(`<rect class="fw-md-zoc-fill" x="${mx + 0.5}" y="${my + bodyH}" width="${Math.max(8, mw - 1)}" height="${zoc}" />`);
    // Subtle outer gable / board frame lines (architectural reference style)
    parts.push(`<line class="fw-md-gable" x1="${mx + t}" y1="${my + 0.5}" x2="${mx + t}" y2="${my + bodyH}" />`);
    parts.push(`<line class="fw-md-gable" x1="${mx + mw - t}" y1="${my + 0.5}" x2="${mx + mw - t}" y2="${my + bodyH}" />`);
    const drawers = Math.min(4, Math.max(0, Number(m.drawers) || 0));
    if (m.type === 'horno') {
      const pad = Math.min(5, mw * 0.1);
      parts.push(`<rect class="fw-md-oven-face" x="${mx + t + 0.5}" y="${my + 3}" width="${Math.max(10, mw - (t + 0.5) * 2)}" height="${Math.max(20, bodyH - 12)}" rx="1" />`);
      parts.push(`<rect class="fw-md-oven-glass" x="${mx + pad + 2}" y="${my + 16}" width="${Math.max(8, mw - (pad + 2) * 2)}" height="${Math.max(14, bodyH - 34)}" rx="1" />`);
      parts.push(`<line class="fw-md-steel" x1="${mx + pad + 3}" y1="${my + 13}" x2="${mx + mw - pad - 3}" y2="${my + 13}" />`);
    } else if (drawers >= 3) {
      // Full stack of individual drawers (3 or 4)
      const hw = Math.min(16, mw * 0.30);
      const cx = mx + mw / 2;
      const stepH = bodyH / drawers;
      for (let i = 0; i < drawers; i++) {
        const dy0 = my + i * stepH;
        if (i > 0) parts.push(`<line class="fw-md-seam" x1="${mx + t}" y1="${dy0}" x2="${mx + mw - t}" y2="${dy0}" />`);
        parts.push(`<line class="fw-md-handle" x1="${cx - hw / 2}" y1="${dy0 + stepH * 0.5}" x2="${cx + hw / 2}" y2="${dy0 + stepH * 0.5}" />`);
      }
    } else if (drawers > 0) {
      // 1 or 2 individual top drawers + doors below
      const hw = Math.min(16, mw * 0.30);
      const cx = mx + mw / 2;
      const drH = Math.min(20, bodyH * 0.24);
      let doorTop = my;
      for (let i = 0; i < drawers; i++) {
        const dy0 = my + i * drH;
        if (i > 0) parts.push(`<line class="fw-md-seam" x1="${mx + t}" y1="${dy0}" x2="${mx + mw - t}" y2="${dy0}" />`);
        parts.push(`<line class="fw-md-handle" x1="${cx - hw / 2}" y1="${dy0 + drH * 0.52}" x2="${cx + hw / 2}" y2="${dy0 + drH * 0.52}" />`);
        doorTop = dy0 + drH;
      }
      parts.push(`<line class="fw-md-seam" x1="${mx + t}" y1="${doorTop}" x2="${mx + mw - t}" y2="${doorTop}" />`);
      if (mw >= 55) {
        parts.push(`<line class="fw-md-seam" x1="${cx}" y1="${doorTop}" x2="${cx}" y2="${my + bodyH}" />`);
        parts.push(`<line class="fw-md-handle" x1="${cx - 4.2}" y1="${doorTop + 7}" x2="${cx - 4.2}" y2="${doorTop + 16}" />`);
        parts.push(`<line class="fw-md-handle" x1="${cx + 4.2}" y1="${doorTop + 7}" x2="${cx + 4.2}" y2="${doorTop + 16}" />`);
      } else {
        parts.push(`<line class="fw-md-handle" x1="${singleHandleX}" y1="${doorTop + 7}" x2="${singleHandleX}" y2="${doorTop + 16}" />`);
      }
    } else {
      // puertas / esquinero (60cm = 2×30cm, 80cm = 2×40cm)
      if (mw >= 55) {
        const cx = mx + mw / 2;
        parts.push(`<line class="fw-md-seam" x1="${cx}" y1="${my + 0.5}" x2="${cx}" y2="${my + bodyH}" />`);
        parts.push(`<line class="fw-md-handle" x1="${cx - 4.2}" y1="${my + 9}" x2="${cx - 4.2}" y2="${my + 19}" />`);
        parts.push(`<line class="fw-md-handle" x1="${cx + 4.2}" y1="${my + 9}" x2="${cx + 4.2}" y2="${my + 19}" />`);
      } else {
        parts.push(`<line class="fw-md-handle" x1="${singleHandleX}" y1="${my + 9}" x2="${singleHandleX}" y2="${my + 19}" />`);
      }
    }
    // Equipamiento superior (Lavaplatos / Encimera) — independiente de puertas/cajones
    if (m.top === 'lavaplatos') {
      const cx = mx + mw / 2;
      const bw = Math.min(mw - 8, 52);
      parts.push(`<rect class="fw-md-sink-rim" x="${cx - bw / 2}" y="${my - 4.2}" width="${bw}" height="2.4" rx="1" />`);
      parts.push(`<path class="fw-md-faucet" d="M ${cx} ${my - 4} L ${cx} ${my - 19} A 5.5 5.5 0 0 1 ${cx + 10} ${my - 19} L ${cx + 10} ${my - 13}" />`);
    } else if (m.top === 'encimera') {
      const pad = Math.min(6, mw * 0.10);
      const cw = Math.max(18, mw - pad * 2);
      parts.push(`<rect class="fw-md-cook-slab" x="${mx + pad}" y="${my - 5.5}" width="${cw}" height="3.2" rx="1" />`);
      parts.push(`<line class="fw-md-cook-glow" x1="${mx + pad + 4}" y1="${my - 4.3}" x2="${mx + pad + cw - 4}" y2="${my - 4.3}" />`);
    }
  } else {
    if (m.type === 'campana') {
      const ductW = Math.min(22, mw * 0.36);
      const cx = mx + mw / 2;
      const hoodY = my + hCm - 15;
      parts.push(`<rect class="fw-md-hood" x="${cx - ductW / 2}" y="${my}" width="${ductW}" height="${Math.max(10, hCm - 15)}" />`);
      parts.push(`<polygon class="fw-md-hood" points="${cx - ductW / 2},${hoodY} ${cx + ductW / 2},${hoodY} ${mx + mw - 2},${my + hCm} ${mx + 2},${my + hCm}" />`);
      parts.push(`<line class="fw-md-steel" x1="${mx + 3}" y1="${my + hCm - 1.5}" x2="${mx + mw - 3}" y2="${my + hCm - 1.5}" />`);
    } else if (m.type === 'microondas') {
      const pad = 4;
      parts.push(`<line class="fw-md-gable" x1="${mx + t}" y1="${my + 0.5}" x2="${mx + t}" y2="${my + hCm - 0.5}" />`);
      parts.push(`<line class="fw-md-gable" x1="${mx + mw - t}" y1="${my + 0.5}" x2="${mx + mw - t}" y2="${my + hCm - 0.5}" />`);
      parts.push(`<rect class="fw-md-oven-face" x="${mx + t + 0.5}" y="${my + hCm - 36}" width="${Math.max(10, mw - (t + 0.5) * 2)}" height="32" rx="1" />`);
      parts.push(`<rect class="fw-md-oven-glass" x="${mx + pad + 1}" y="${my + hCm - 32}" width="${Math.max(10, mw - pad * 2 - 10)}" height="24" rx="1" />`);
    } else if (m.type === 'vitrina') {
      // Reference-inspired open/glazed cabinet showing visible board frame + 2 horizontal shelves with thickness
      const ix = mx + t;
      const iy = my + t;
      const iw = Math.max(8, mw - t * 2);
      const ih = Math.max(10, hCm - t * 2);
      const sh1 = iy + ih * 0.33;
      const sh2 = iy + ih * 0.66;
      parts.push(`<rect class="fw-md-vitrina-back" x="${ix}" y="${iy}" width="${iw}" height="${ih}" />`);
      parts.push(`<rect class="fw-md-shelf" x="${ix}" y="${sh1 - 1.1}" width="${iw}" height="2.2" />`);
      parts.push(`<rect class="fw-md-shelf" x="${ix}" y="${sh2 - 1.1}" width="${iw}" height="2.2" />`);
      parts.push(`<rect class="fw-md-vitrina-glass" x="${ix}" y="${iy}" width="${iw}" height="${ih}" />`);
      parts.push(`<line class="fw-md-sheen" x1="${ix + 4}" y1="${iy + ih - 5}" x2="${ix + iw - 4}" y2="${iy + 5}" />`);
    } else {
      // Clean flat architectural gables + top/bottom board lines
      parts.push(`<line class="fw-md-gable" x1="${mx + t}" y1="${my + 0.5}" x2="${mx + t}" y2="${my + hCm - 0.5}" />`);
      parts.push(`<line class="fw-md-gable" x1="${mx + mw - t}" y1="${my + 0.5}" x2="${mx + mw - t}" y2="${my + hCm - 0.5}" />`);
      parts.push(`<line class="fw-md-gable" x1="${mx + t}" y1="${my + t}" x2="${mx + mw - t}" y2="${my + t}" />`);
      parts.push(`<line class="fw-md-gable" x1="${mx + t}" y1="${my + hCm - t}" x2="${mx + mw - t}" y2="${my + hCm - t}" />`);
      if (mw >= 55) {
        const cx = mx + mw / 2;
        parts.push(`<line class="fw-md-seam" x1="${cx}" y1="${my + t}" x2="${cx}" y2="${my + hCm - t}" />`);
        parts.push(`<line class="fw-md-handle" x1="${cx - 4.2}" y1="${my + hCm - 29}" x2="${cx - 4.2}" y2="${my + hCm - 20}" />`);
        parts.push(`<line class="fw-md-handle" x1="${cx + 4.2}" y1="${my + hCm - 29}" x2="${cx + 4.2}" y2="${my + hCm - 20}" />`);
      } else {
        parts.push(`<line class="fw-md-handle" x1="${singleHandleX}" y1="${my + hCm - 29}" x2="${singleHandleX}" y2="${my + hCm - 20}" />`);
      }
    }
  }
  return parts.join('');
}
function fwRenderModElevationSVG(f, wall, opts = {}) {
  const isThumb = !!opts.thumb;
  const rl = fwEnsureRoomLayout(f);
  const ceilCm = Math.round(Number(rl.ceilingCm) || 240);
  const baseH = Math.round(Number(f.base?.alturaCm) || 90);
  const upFloor = Math.round(Number(f.aereos?.alturaPisoCm) || 150);
  const alTecho = !!f.aereos?.alTecho;
  const upH = alTecho ? Math.max(30, ceilCm - upFloor) : 70;
  const cub = f.cubierta || {};
  const wLen = fwWallLenCm(wall);
  const wm = fwEnsureWallMod(f, wall);

  const baseColor = fwMaterialById('melaminas', f.base?.puertasMat)?.color || '#C9A882';
  const upperColor = fwMaterialById('melaminas', f.aereos?.puertasMat)?.color || baseColor;
  const cubColor = fwMaterialById('cubiertas', cub.matId)?.color || '#F1EFEA';

  const padX = isThumb ? 12 : 28;
  const padTop = isThumb ? 10 : 28;
  const padBot = isThumb ? 10 : 24;
  const vbW = wLen + padX * 2;
  const vbH = ceilCm + padTop + padBot;
  const fy = (cmFromFloor) => padTop + (ceilCm - cmFromFloor);
  const pfx = isThumb ? 'mt' : 'mf';

  // Fixed architectural openings & tall elements (clean studio white/gray frontal 3D)
  const fixedSvg = [];
  (rl.windows || []).filter((win) => win.wallId === wall.id).forEach((win) => {
    const ww = Math.max(40, Math.min(wLen, Number(win.widthCm) || 120));
    const wh = Math.max(30, Number(win.heightCm) || 100);
    const ws = Math.max(0, Number(win.sillCm) ?? 110);
    const wx = padX + Math.max(0, Math.min(wLen - ww, Number(win.offsetCm) || 0));
    const wy = fy(ws + wh);
    fixedSvg.push(`<g class="fw-mod-win">
      <rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" rx="2" fill="url(#${pfx}WinGrad)" />
      <line x1="${wx + ww / 2}" y1="${wy}" x2="${wx + ww / 2}" y2="${wy + wh}" />
      <line x1="${wx}" y1="${wy + wh / 2}" x2="${wx + ww}" y2="${wy + wh / 2}" />
      ${!isThumb && ww >= 50 ? `<text x="${wx + ww / 2}" y="${wy + 12}" text-anchor="middle">${Math.round(ww)}×${Math.round(wh)}</text>` : ''}
    </g>`);
  });
  (rl.doors || []).filter((dr) => dr.wallId === wall.id).forEach((dr) => {
    const dw = Math.max(60, Math.min(wLen, Number(dr.widthCm) || 80));
    const dh = Math.max(120, Math.min(ceilCm, Number(dr.heightCm) || 210));
    const dx = padX + Math.max(0, Math.min(wLen - dw, Number(dr.offsetCm) || 0));
    const dy = fy(dh);
    fixedSvg.push(`<g class="fw-mod-door">
      <rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" rx="1.5" />
      <rect class="is-panel" x="${dx + 8}" y="${dy + 12}" width="${dw - 16}" height="${dh - 24}" rx="1" />
      <circle cx="${dx + dw - 10}" cy="${dy + dh * 0.52}" r="2.4" />
      ${!isThumb ? `<text x="${dx + dw / 2}" y="${dy + 26}" text-anchor="middle">Puerta ${Math.round(dw)}</text>` : ''}
    </g>`);
  });
  if (rl.fridge && rl.fridge.wallId === wall.id) {
    const fw = Math.max(55, Math.min(wLen, Number(rl.fridge.widthCm) || 80));
    const fh = Math.max(120, Math.min(ceilCm, Number(rl.fridge.heightCm) || 180));
    const fx = padX + Math.max(0, Math.min(wLen - fw, Number(rl.fridge.offsetCm) || 0));
    const fy0 = fy(fh);
    fixedSvg.push(`<g class="fw-mod-tall is-fridge" filter="url(#${pfx}Sh)">
      <rect x="${fx}" y="${fy0}" width="${fw}" height="${fh}" rx="3" fill="url(#${pfx}FridgeGrad)" />
      <line x1="${fx}" y1="${fy0 + fh * 0.34}" x2="${fx + fw}" y2="${fy0 + fh * 0.34}" />
      <line class="is-grip" x1="${fx + 7}" y1="${fy0 + fh * 0.16}" x2="${fx + 7}" y2="${fy0 + fh * 0.29}" />
      <line class="is-grip" x1="${fx + 7}" y1="${fy0 + fh * 0.40}" x2="${fx + 7}" y2="${fy0 + fh * 0.56}" />
      ${!isThumb ? `<text x="${fx + fw / 2}" y="${fy0 + fh * 0.72}" text-anchor="middle">Refri</text>
      <text x="${fx + fw / 2}" y="${fy0 + fh * 0.82}" text-anchor="middle" class="is-sub">${Math.round(fw)}</text>` : ''}
    </g>`);
  }
  (rl.towers || []).filter((tw) => tw.wallId === wall.id).forEach((tw) => {
    const twW = Math.max(40, Math.min(wLen, Number(tw.widthCm) || 63));
    const twH = Math.min(ceilCm, 220);
    const tx0 = padX + Math.max(0, Math.min(wLen - twW, Number(tw.offsetCm) || 0));
    const ty0 = fy(twH);
    fixedSvg.push(`<g class="fw-mod-tall is-tower" filter="url(#${pfx}Sh)">
      <rect x="${tx0}" y="${ty0}" width="${twW}" height="${twH}" rx="2" fill="url(#${pfx}CabGrad)" />
      <rect class="fw-md-zoc-fill" x="${tx0 + 0.5}" y="${ty0 + twH - 11}" width="${twW - 1}" height="11" />
      <rect class="fw-md-oven-face" x="${tx0 + 4}" y="${ty0 + twH * 0.34}" width="${Math.max(12, twW - 8)}" height="${Math.max(24, twH * 0.26)}" rx="1.5" />
      <rect class="fw-md-oven-glass" x="${tx0 + 8}" y="${ty0 + twH * 0.39}" width="${Math.max(8, twW - 16)}" height="${Math.max(16, twH * 0.16)}" rx="1.2" />
      <line class="fw-md-steel" x1="${tx0 + 9}" y1="${ty0 + twH * 0.37}" x2="${tx0 + twW - 9}" y2="${ty0 + twH * 0.37}" />
      <line x1="${tx0}" y1="${ty0 + twH * 0.68}" x2="${tx0 + twW}" y2="${ty0 + twH * 0.68}" />
      <line x1="${tx0}" y1="${ty0 + twH * 0.82}" x2="${tx0 + twW}" y2="${ty0 + twH * 0.82}" />
      ${!isThumb ? `<text x="${tx0 + twW / 2}" y="${ty0 + twH * 0.18}" text-anchor="middle">Torre</text>
      <text x="${tx0 + twW / 2}" y="${ty0 + twH * 0.27}" text-anchor="middle" class="is-sub">${Math.round(twW)}</text>` : ''}
    </g>`);
  });

  // Editable Frontal-3D Cabinet Units
  const sel = isThumb ? null : (state.fwModSel || null);
  const renderRow = (rowKey, list, yCmBottom, hCm) => {
    const sorted = (list || []).slice().sort((a, b) => (Number(a.xCm) || 0) - (Number(b.xCm) || 0));
    const isSingleDoor = (m) => {
      if (!m) return false;
      const mw = Math.max(15, Math.min(180, Math.round(Number(m.widthCm) || 60)));
      if (mw >= 55) return false;
      if (m.type === 'libre' || m.type === 'horno' || m.type === 'campana' || m.type === 'microondas' || m.type === 'vitrina') return false;
      if (rowKey === 'base' && (Number(m.drawers) || 0) >= 3) return false;
      return true;
    };
    const doorSides = new Map();
    let runIdx = 0;
    sorted.forEach((m, idx) => {
      if (!isSingleDoor(m)) {
        runIdx = 0;
        return;
      }
      const prev = idx > 0 ? sorted[idx - 1] : null;
      const prevEnd = prev ? ((Number(prev.xCm) || 0) + (Number(prev.widthCm) || 60)) : -999;
      const touchesPrev = prev && isSingleDoor(prev) && Math.abs((Number(m.xCm) || 0) - prevEnd) <= 2;
      if (!touchesPrev) runIdx = 0;
      else runIdx += 1;
      // Pair handles so adjacent 30cm/40cm doors open opposite ways: [ | ] [ | ] -> right, left, right, left...
      doorSides.set(m.id, m.doorSide || (runIdx % 2 === 0 ? 'right' : 'left'));
    });
    return sorted.map((m) => {
      const mw = Math.max(15, Math.min(180, Math.round(Number(m.widthCm) || 60)));
      const mx = padX + Math.max(0, Math.min(wLen - mw, Math.round(Number(m.xCm) || 0)));
      const my = fy(yCmBottom + hCm);
      const isSel = sel && sel.wallId === wall.id && sel.row === rowKey && sel.id === m.id;
      const isGap = m.type === 'libre';
      const isHood = rowKey === 'upper' && m.type === 'campana';
      const isJustAdded = !isThumb && state.fwModJustAddedId === m.id;
      const cls = `fw-mod-unit is-${rowKey}${isGap ? ' is-gap' : ''}${isHood ? ' is-hood' : ''}${isSel ? ' is-sel' : ''}${isJustAdded ? ' is-just-added' : ''}`;
      const detail = fwRenderModUnitDetailSVG(rowKey, m, mx, my, mw, hCm, pfx, doorSides.get(m.id) || 'right');
      const dimBadge = (!isThumb && mw >= 26)
        ? `<g class="fw-mod-unit-dim" pointer-events="none">
            <rect x="${mx + mw / 2 - 11}" y="${my + hCm - (rowKey === 'base' ? 24 : 15)}" width="22" height="11" rx="5.5" />
            <text x="${mx + mw / 2}" y="${my + hCm - (rowKey === 'base' ? 16 : 7)}" text-anchor="middle">${mw}</text>
          </g>`
        : '';
      const boxMarkup = isGap
        ? `<rect class="fw-md-box" x="${mx + 0.5}" y="${my}" width="${Math.max(8, mw - 1)}" height="${hCm}" rx="1.5" />`
        : (isHood
          ? `<rect class="fw-md-hit" x="${mx + 0.5}" y="${my}" width="${Math.max(8, mw - 1)}" height="${hCm}" />`
          : `<rect class="fw-md-box" x="${mx + 0.5}" y="${my}" width="${Math.max(8, mw - 1)}" height="${hCm}" rx="0.6" />`);
      return `<g class="${cls}" data-mod-unit="${esc(m.id)}" data-mod-row="${rowKey}" data-x="${Math.round(Number(m.xCm) || 0)}" data-w="${mw}">
        ${boxMarkup}
        ${detail}
        ${dimBadge}
      </g>`;
    }).join('');
  };

  const baseRowSvg = renderRow('base', wm.base, 0, baseH);
  const upperRowSvg = renderRow('upper', wm.upper, upFloor, upH);

  // Ghosted dashed silhouettes for cabinets belonging to adjoining perpendicular walls
  const adjBaseC = (fwLayoutCornersMap(rl.walls || []) || {})[wall.id] || { start: 0, end: 0 };
  const adjUpC = (fwLayoutUpperCornersMap(rl.walls || []) || {})[wall.id] || { start: 0, end: 0 };
  const adjGhosts = [];
  const pushGhost = (xCm, wCm, yBot, hCm, isBase) => {
    if (wCm < 8) return;
    const gx = padX + xCm;
    const gy = fy(yBot + hCm);
    const zLine = isBase ? `<line x1="${gx}" y1="${gy + hCm - Math.min(12, hCm * 0.13)}" x2="${gx + wCm}" y2="${gy + hCm - Math.min(12, hCm * 0.13)}" />` : '';
    const cubLine = isBase && cub.enabled !== false ? `<rect class="is-cub" x="${gx}" y="${gy - 3}" width="${wCm}" height="3" />` : '';
    adjGhosts.push(`<g class="fw-mod-adj-ghost" pointer-events="none">
      ${cubLine}
      <rect x="${gx + 0.5}" y="${gy}" width="${Math.max(6, wCm - 1)}" height="${hCm}" rx="1" />
      ${zLine}
    </g>`);
  };
  if (adjBaseC.start > 0) pushGhost(0, adjBaseC.start, 0, baseH, true);
  if (adjBaseC.end > 0) pushGhost(wLen - adjBaseC.end, adjBaseC.end, 0, baseH, true);
  if (adjUpC.start > 0) pushGhost(0, adjUpC.start, upFloor, upH, false);
  if (adjUpC.end > 0) pushGhost(wLen - adjUpC.end, adjUpC.end, upFloor, upH, false);
  const adjGhostsSvg = adjGhosts.join('');

  // Architectural dimension callouts for ALL empty spaces (corners / gaps)
  const renderEmptyGapDims = (rowKey, list, yCmBottom, hCm) => {
    if (isThumb) return '';
    const isEnabled = rowKey === 'upper' ? !!wall.hasUpper : !!wall.hasFurniture;
    if (!isEnabled && !(list && list.length)) return '';
    const occ = [];
    (list || []).forEach((m) => {
      const x0 = Math.max(0, Number(m.xCm) || 0);
      occ.push({ s0: x0, s1: Math.min(wLen, x0 + (Number(m.widthCm) || 60)) });
    });
    if (rl.fridge && rl.fridge.wallId === wall.id) {
      const fw = Math.max(55, Math.min(wLen, Number(rl.fridge.widthCm) || 80));
      const off = Math.max(0, Math.min(wLen - fw, Number(rl.fridge.offsetCm) || 0));
      occ.push({ s0: off, s1: off + fw });
    }
    (rl.towers || []).filter((tw) => tw.wallId === wall.id).forEach((tw) => {
      const twW = Math.max(40, Math.min(wLen, Number(tw.widthCm) || 63));
      const off = Math.max(0, Math.min(wLen - twW, Number(tw.offsetCm) || 0));
      occ.push({ s0: off, s1: off + twW });
    });
    (rl.doors || []).filter((dr) => dr.wallId === wall.id).forEach((dr) => {
      const dw = Math.max(60, Math.min(wLen, Number(dr.widthCm) || 80));
      const off = Math.max(0, Math.min(wLen - dw, Number(dr.offsetCm) || 0));
      occ.push({ s0: off, s1: off + dw });
    });
    if (rowKey === 'upper') {
      (rl.windows || []).filter((win) => win.wallId === wall.id).forEach((win) => {
        const ws = Math.max(0, Number(win.sillCm) ?? 110);
        const wh = Math.max(30, Number(win.heightCm) || 100);
        if (ws < (yCmBottom + hCm) - 5 && (ws + wh) > yCmBottom + 5) {
          const ww = Math.max(40, Math.min(wLen, Number(win.widthCm) || 120));
          const off = Math.max(0, Math.min(wLen - ww, Number(win.offsetCm) || 0));
          occ.push({ s0: off, s1: off + ww });
        }
      });
    }
    const gaps = fwModSubtractSpans(0, wLen, occ, 8);
    const cy = fy(yCmBottom + hCm / 2);
    return gaps.map((g) => {
      const gw = Math.round(g.s1 - g.s0);
      const x0 = padX + g.s0;
      const x1 = padX + g.s1;
      const cx = (x0 + x1) / 2;
      const lbl = `${gw} cm`;
      const bw = lbl.length * 4.5 + 8;
      return `<g class="fw-mod-gap-dim" pointer-events="none">
        <line x1="${x0 + 1}" y1="${cy}" x2="${x1 - 1}" y2="${cy}" />
        <line x1="${x0 + 1}" y1="${cy - 4}" x2="${x0 + 1}" y2="${cy + 4}" />
        <line x1="${x1 - 1}" y1="${cy - 4}" x2="${x1 - 1}" y2="${cy + 4}" />
        <rect x="${cx - bw / 2}" y="${cy - 6.5}" width="${bw}" height="13" rx="6.5" />
        <text x="${cx}" y="${cy + 2.5}" text-anchor="middle">${lbl}</text>
      </g>`;
    }).join('');
  };
  const emptyGapDimsSvg = renderEmptyGapDims('upper', wm.upper, upFloor, upH) + renderEmptyGapDims('base', wm.base, 0, baseH);

  // Shaded Countertop ONLY over non-libre base units (crisp white/stone)
  const cubThick = cub.regrueso === '4cm' ? 4.5 : (cub.regrueso === '6cm' ? 6 : 2.8);
  const cubSvg = (cub.enabled !== false)
    ? (wm.base || []).filter((m) => m.type !== 'libre').map((m) => {
        const mw = Math.max(15, Math.min(180, Math.round(Number(m.widthCm) || 60)));
        const mx = padX + Math.max(0, Math.min(wLen - mw, Math.round(Number(m.xCm) || 0)));
        const cy = fy(baseH) - cubThick;
        const zoc = cub.salpicadero === 'sanitario'
          ? `<rect class="fw-mod-salp" x="${mx}" y="${cy - 4.5}" width="${mw}" height="4.5" fill="#F4F4F5" />`
          : '';
        return `${zoc}<rect class="fw-mod-cub" x="${mx}" y="${cy}" width="${mw}" height="${cubThick}" fill="#FFFFFF" />
          <line x1="${mx}" y1="${cy + 0.6}" x2="${mx + mw}" y2="${cy + 0.6}" stroke="rgba(255,255,255,.95)" stroke-width="0.9" />`;
      }).join('')
    : '';

  const ptsSvg = (rl.points || []).filter((pt) => pt.wallId === wall.id).map((pt) => {
    const dist = Number(pt.distCm) || 0;
    const xCm = pt.anchor === 'end' ? (wLen - dist) : dist;
    const yCm = pt.mount === 'floor' ? 4 : Math.max(4, Math.min(ceilCm - 4, Number(pt.heightCm) || 60));
    return `<g class="fw-mod-pt is-${esc(pt.kind)}"><circle cx="${padX + xCm}" cy="${fy(yCm)}" r="${isThumb ? 4 : 5}" /></g>`;
  }).join('');

  return `<svg class="fw-mod-svg${isThumb ? ' is-thumb' : ''}" ${isThumb ? '' : 'id="fwModSvg"'} viewBox="0 0 ${vbW} ${vbH}" preserveAspectRatio="xMidYMid meet" data-wall-id="${esc(wall.id)}" data-pad-x="${padX}" data-w-len="${wLen}" data-ceil="${ceilCm}" data-pad-top="${padTop}">
    <defs>
      <pattern id="${pfx}GridMinor" width="10" height="10" patternUnits="userSpaceOnUse">
        <path d="M 10 0 L 0 0 0 10" fill="none" class="fw-pad-grid-minor" vector-effect="non-scaling-stroke" />
      </pattern>
      <pattern id="${pfx}GridMajor" width="100" height="100" patternUnits="userSpaceOnUse">
        <rect width="100" height="100" fill="url(#${pfx}GridMinor)" />
        <path d="M 100 0 L 0 0 0 100" fill="none" class="fw-pad-grid-major" vector-effect="non-scaling-stroke" />
      </pattern>
      <linearGradient id="${pfx}UpGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFFFFF" />
        <stop offset="100%" stop-color="#F1F2F4" />
      </linearGradient>
      <linearGradient id="${pfx}CabGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#F8F9FA" />
        <stop offset="100%" stop-color="#E5E7EB" />
      </linearGradient>
      <linearGradient id="${pfx}FridgeGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FAFAFA" />
        <stop offset="55%" stop-color="#E4E4E7" />
        <stop offset="100%" stop-color="#D4D4D8" />
      </linearGradient>
      <linearGradient id="${pfx}WinGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#F8FAFC" stop-opacity="0.95" />
        <stop offset="100%" stop-color="#E2E8F0" stop-opacity="0.72" />
      </linearGradient>
      <filter id="${pfx}Sh" x="-8%" y="-8%" width="116%" height="122%">
        <feDropShadow dx="0" dy="2" stdDeviation="2.4" flood-color="#111827" flood-opacity="0.09" />
      </filter>
    </defs>
    <!-- Cuadrícula 10cm de borde a borde como Layout -->
    <rect x="-1800" y="-1800" width="4400" height="4400" fill="url(#${pfx}GridMajor)" />
    <rect class="fw-mod-wall-bg" x="${padX}" y="${padTop}" width="${wLen}" height="${ceilCm}" />
    <line class="fw-mod-floor-line" x1="${padX - 10}" y1="${padTop + ceilCm}" x2="${padX + wLen + 10}" y2="${padTop + ceilCm}" />
    ${!isThumb ? `
      <text x="${padX + wLen / 2}" y="${padTop - 8}" text-anchor="middle" class="fw-mod-dim">${wLen} cm</text>
      <text x="${padX - 6}" y="${padTop + 9}" text-anchor="end" class="fw-mod-dim">${ceilCm}</text>
      <text x="${padX - 6}" y="${fy(upFloor) + 3}" text-anchor="end" class="fw-mod-dim is-light">${upFloor}</text>
      <text x="${padX - 6}" y="${fy(baseH) + 3}" text-anchor="end" class="fw-mod-dim is-light">${baseH}</text>
      <rect class="fw-mod-dropzone" data-mod-drop="upper" x="${padX}" y="${fy(upFloor + upH)}" width="${wLen}" height="${upH}" />
      <rect class="fw-mod-dropzone" data-mod-drop="base" x="${padX}" y="${fy(baseH)}" width="${wLen}" height="${baseH}" />
    ` : ''}
    ${adjGhostsSvg}
    ${fixedSvg.join('')}
    ${upperRowSvg}
    ${cubSvg}
    ${baseRowSvg}
    ${emptyGapDimsSvg}
    ${ptsSvg}
  </svg>`;
}
function fwRenderModulationCard(f) {
  const walls = fwModFurnitureWalls(f);
  const modCount = walls.reduce((s, w) => {
    const wm = f.wallMod?.[w.id];
    return s + (wm ? (wm.base?.length || 0) + (wm.upper?.length || 0) : 0);
  }, 0);
  const sumTxt = walls.length
    ? `${walls.length} ${walls.length === 1 ? 'pared' : 'paredes'}${modCount ? ` · ${modCount} mód.` : ''}`
    : 'Marca paredes con muebles';
  const thumbInner = walls.length
    ? fwRenderModElevationSVG(f, walls[0], { thumb: true })
    : `<div class="fw-mod-thumb-empty">Marca al menos una pared con Base o Aéreos en Layout</div>`;
  return `<button type="button" class="fw-pad-preview-card fw-mod-preview-card" data-act="fwModOpenFull" aria-label="Abrir editor de modulación en pantalla completa">
    <div class="fw-pad-pc-head">
      <span class="fw-pad-pc-title">Modulación</span>
      <span class="fw-pad-summary">${sumTxt}</span>
    </div>
    <div class="fw-pad-pc-canvas fw-mod-pc-canvas">
      ${thumbInner}
      <span class="fw-pad-pc-cta">Modular</span>
    </div>
  </button>`;
}
function fwRenderModulationFull(f) {
  const rl = fwEnsureRoomLayout(f);
  const walls = fwModFurnitureWalls(f);
  const ceilCm = Math.round(Number(rl.ceilingCm) || 240);
  const upFloor = Math.round(Number(f.aereos?.alturaPisoCm) || 150);
  const alTecho = !!f.aereos?.alTecho;
  const wIdx = Math.max(0, Math.min(Math.max(0, walls.length - 1), Number(state.fwModWallIdx) || 0));
  const wall = walls[wIdx] || null;
  const cub = f.cubierta || {};
  const q = String(state.fwModSearch || '');
  const palette = fwModPaletteItems(f, q);
  const dockTab = state.fwModDockTab || 'add';

  let stageHTML = '';
  let dockHTML = '';
  if (!wall) {
    stageHTML = `<div class="fw-mod-empty">
      <p>Marca al menos una pared con <strong>Base</strong> o <strong>Aéreos</strong> en Layout para modularla.</p>
      <button type="button" class="fw-pad-done" data-act="fwModBackToLay">Ir a Layout</button>
    </div>`;
  } else {
    const wm = fwEnsureWallMod(f, wall);
    const wallName = wall.label || `Pared ${wIdx + 1}`;
    stageHTML = `<div class="fw-pad-wrap fw-pad-full-stage fw-mod-stage" id="fwModStage">
      <div class="fw-mod-wall-pill" aria-live="polite">
        <strong>${esc(wallName)}</strong>
        ${walls.length > 1 ? `<span>${wIdx + 1}/${walls.length}</span>` : ''}
      </div>
      ${fwRenderModElevationSVG(f, wall, { thumb: false })}
      ${walls.length > 1 ? `<div class="fw-mod-dots" role="tablist" aria-label="Navegar entre paredes">
        ${walls.map((w, i) => `<button type="button" class="fw-mod-dot${i === wIdx ? ' active' : ''}" data-act="fwModWallIdx" data-idx="${i}" aria-label="${esc(w.label || `Pared ${i + 1}`)}" aria-selected="${i === wIdx}"></button>`).join('')}
      </div>` : ''}
    </div>`;

    const sel = state.fwModSel || null;
    const selObj = (sel && sel.wallId === wall.id) ? (wm[sel.row] || []).find((x) => x.id === sel.id) : null;
    if (selObj) {
      const typeOpts = sel.row === 'upper' ? FW_MOD_TYPES_UPPER : FW_MOD_TYPES_BASE;
      const meta = fwModTypeMeta(sel.row, selObj.type);
      const isBase = sel.row === 'base' && selObj.type !== 'libre';
      dockHTML = `<div class="fw-mod-dock is-sel">
        <div class="fw-mod-dock-head">
          <span class="fw-mod-dock-badge">${esc(meta.label)}</span>
          <div class="fw-mod-dock-acts">
            <div class="fw-pi-num">
              <button type="button" class="fw-pi-step" data-act="fwModWidthStep" data-id="${esc(selObj.id)}" data-row="${esc(sel.row)}" data-delta="-1" aria-label="Medida estándar anterior">−</button>
              <input type="number" class="fw-pi-inp" data-mod-input="width" data-id="${esc(selObj.id)}" data-row="${esc(sel.row)}" value="${Math.round(Number(selObj.widthCm) || 60)}" min="15" max="180" step="1" inputmode="numeric" aria-label="Ancho exacto en cm">
              <span class="fw-pi-unit">cm</span>
              <button type="button" class="fw-pi-step" data-act="fwModWidthStep" data-id="${esc(selObj.id)}" data-row="${esc(sel.row)}" data-delta="1" aria-label="Medida estándar siguiente">+</button>
            </div>
            <button type="button" class="fw-ec-del is-rm" data-act="fwModDelUnit" data-id="${esc(selObj.id)}" data-row="${esc(sel.row)}" aria-label="Eliminar módulo">${icon('trash', 'xs')}</button>
          </div>
        </div>
        <div class="fw-mod-type-pills" role="radiogroup" aria-label="Tipo de módulo">
          ${typeOpts.map((t) => `<button type="button" class="fw-photo-pill fw-mod-ppill${selObj.type === t.key ? ' active' : ''}" data-mod-drag="${esc(sel.row)}:${esc(t.key)}" data-act="fwModSetType" data-id="${esc(selObj.id)}" data-row="${esc(sel.row)}" data-type="${esc(t.key)}">
            ${fwPillThumbHTML(t.imgKey, t.label)}
            <span class="fw-pp-label">${esc(t.label)}</span>
          </button>`).join('')}
          ${isBase && selObj.type !== 'horno' ? `<button type="button" class="fw-photo-pill fw-mod-ppill${(Number(selObj.drawers) || 0) > 0 ? ' active' : ''}" data-mod-drag="drawer:cajon" data-act="fwModAddDrawer" data-id="${esc(selObj.id)}">
            ${fwPillThumbHTML('cajonero', 'Cajón')}
            <span class="fw-pp-label">Cajón${(Number(selObj.drawers) || 0) > 0 ? ` (${Number(selObj.drawers)})` : ''}</span>
          </button>` : ''}
          ${isBase ? FW_MOD_TOP_EQUIP.map((eq) => `<button type="button" class="fw-photo-pill fw-mod-ppill${selObj.top === eq.key ? ' active' : ''}" data-mod-drag="top:${esc(eq.key)}" data-act="fwModToggleTop" data-id="${esc(selObj.id)}" data-top="${esc(eq.key)}">
            ${fwPillThumbHTML(eq.imgKey, eq.label)}
            <span class="fw-pp-label">${esc(eq.label)}</span>
          </button>`).join('') : ''}
        </div>
      </div>`;
    } else {
      let tabBody = '';
      if (dockTab === 'aereos') {
        tabBody = `<div class="fw-mod-panel-row">
          <span class="fw-mod-plbl">Altura piso</span>
          <div class="fw-pi-num">
            <button type="button" class="fw-pi-step" data-act="fwLayUpperHStep" data-delta="-5">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="upperH" value="${upFloor}" min="110" max="200" step="5" inputmode="numeric" aria-label="Altura aéreos sobre piso">
            <span class="fw-pi-unit">cm</span>
            <button type="button" class="fw-pi-step" data-act="fwLayUpperHStep" data-delta="5">+</button>
          </div>
          <button type="button" class="fw-mod-toggle${alTecho ? ' active' : ''}" data-act="fwLayUpperAlTecho">${alTecho ? '✓ Al techo' : 'Al techo'}</button>
        </div>`;
      } else if (dockTab === 'cubierta') {
        const cubOn = cub.enabled !== false;
        tabBody = `<div class="fw-mod-panel-row">
          <button type="button" class="fw-mod-toggle${cubOn ? ' active' : ''}" data-act="fwModToggleCub">${cubOn ? '✓ Cubierta' : 'Sin cubierta'}</button>
          ${cubOn ? `
            <button type="button" class="fw-mod-toggle${cub.regrueso === '4cm' ? ' active' : ''}" data-act="fwModCubRegrueso" data-val="${cub.regrueso === '4cm' ? 'ninguno' : '4cm'}">Regrueso 4 cm</button>
            <button type="button" class="fw-mod-toggle${cub.salpicadero === 'sanitario' ? ' active' : ''}" data-act="fwModCubSalp" data-val="${cub.salpicadero === 'sanitario' ? 'ninguno' : 'sanitario'}">Zócalo</button>
          ` : ''}
        </div>`;
      } else {
        tabBody = `<div class="fw-mod-search-wrap">
          <input type="search" id="fwModSearchInp" class="fw-mod-search" value="${esc(q)}" placeholder="Buscar módulo, lavaplatos, encimera, accesorio…" autocomplete="off" aria-label="Buscar componente para añadir">
        </div>
        <div class="fw-mod-chips" id="fwModChips">
          ${palette.map((it) => `<button type="button" class="fw-photo-pill fw-mod-ppill" draggable="true" data-mod-drag="${esc(it.id)}" data-act="fwModQuickAdd" data-item="${esc(it.id)}">
            ${fwPillThumbHTML(it.imgKey, it.label, it.customUrl, it.customColor)}
            <span class="fw-pp-label">${esc(it.label)}</span>
          </button>`).join('')}
        </div>`;
      }
      dockHTML = `<div class="fw-mod-dock">
        <div class="fw-mod-tabs" role="tablist">
          <button type="button" class="fw-mod-tab${dockTab === 'add' ? ' active' : ''}" data-act="fwModDockTab" data-tab="add">Añadir</button>
          <button type="button" class="fw-mod-tab${dockTab === 'aereos' ? ' active' : ''}" data-act="fwModDockTab" data-tab="aereos">Aéreos</button>
          <button type="button" class="fw-mod-tab${dockTab === 'cubierta' ? ' active' : ''}" data-act="fwModDockTab" data-tab="cubierta">Cubierta</button>
        </div>
        ${tabBody}
      </div>`;
    }
  }

  return `<div class="fw-pad-full fw-mod-full" id="fwModFull" role="dialog" aria-label="Editor de modulación 2D">
    <div class="fw-pad-full-head">
      <button type="button" class="fw-pad-back" data-act="fwModBackToLay" aria-label="Volver a Layout" title="Volver a Layout">
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11.2 4L6 9l5.2 5"/></svg>
      </button>
      <div class="fw-pad-full-meta" style="margin-right:auto">
        <span class="fw-pad-full-title">Modulación</span>
        <span class="fw-pad-summary">${wall ? `${esc(wall.label || `Pared ${wIdx + 1}`)} · ${fwWallLenCm(wall)} cm` : 'Sin paredes con muebles'}</span>
      </div>
      <div class="fw-pad-head-acts">
        <button type="button" class="fw-pad-ceil-pill${state.fwLayCeilOpen ? ' active' : ''}" data-act="fwLayToggleCeil" aria-label="Altura del lugar (H)">
          <span>H</span><strong>${ceilCm}</strong>
        </button>
        <button type="button" class="fw-pad-undo" data-act="fwModUndo" aria-label="Deshacer último cambio" title="Deshacer"${!(Array.isArray(state.fwModUndo) && state.fwModUndo.length) ? ' disabled' : ''}>${icon('undo', 'xs')}</button>
        <button type="button" class="fw-pad-done" data-act="fwModCloseFull">Listo</button>
      </div>
    </div>
    ${state.fwLayCeilOpen ? `<div class="fw-pad-ceil-bar" role="region" aria-label="Altura del lugar">
      <div class="fw-pad-ceil-row">
        <span class="fw-pi-tag">Altura lugar (H)</span>
        <div class="fw-pi-num">
          <button type="button" class="fw-pi-step" data-act="fwLayCeilingStep" data-delta="-5" aria-label="Restar 5 cm">−</button>
          <input type="number" class="fw-pi-inp" data-lay-input="ceilingH" value="${ceilCm}" min="180" max="400" step="5" inputmode="numeric" aria-label="Altura del lugar en cm">
          <span class="fw-pi-unit">cm</span>
          <button type="button" class="fw-pi-step" data-act="fwLayCeilingStep" data-delta="5" aria-label="Sumar 5 cm">+</button>
        </div>
      </div>
      <div class="fw-pad-ceil-presets">
        ${[220, 240, 260, 280].map((v) => `<button type="button" class="fw-ec-pill${ceilCm === v ? ' active' : ''}" data-act="fwLayCeilingSet" data-val="${v}">${v} cm</button>`).join('')}
      </div>
    </div>` : ''}
    ${stageHTML}
    ${dockHTML}
  </div>`;
}

/* ---------- Render de cada paso del Wizard ---------- */
function fwRenderStepContent(f, stepKey, est, animCls = '') {
  const padOpen = `<div class="fw-step-pad${animCls ? ' ' + animCls : ''}">`;
  if (stepKey === 'tipo') {
    return `${padOpen}
      ${fwRenderLayoutNotebook(f, false)}
      <div class="fw-block">
        <div class="fw-block-head"><span>Tipo</span></div>
        ${fwPhotoPillGrid([
          { value: 'cocina', label: 'Cocina', imgKey: 'cocina' },
          { value: 'closet', label: 'Clóset', imgKey: 'closet' },
          { value: 'vanitorio', label: 'Vanitorio', imgKey: 'vanitorio' },
        ], f.tipo, '__switchTipo', 'is-3up')}
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Nombre</span></div>
        <input class="fw-text-input" data-fw-input="nombre" value="${esc(f.nombre || '')}" placeholder="Ej. Cocina principal" autocomplete="off">
      </div>
    </div>`;
  }
  if (stepKey === 'base') {
    const b = f.base || {};
    const bH = Math.round(Number(b.alturaCm) || 90);
    const bD = Math.round(Number(b.fondoCm) || 60);
    return `${padOpen}
      <div class="fw-block">
        <div class="fw-block-head"><span>Altura y profundidad</span></div>
        <div class="fw-pi-num-pair">
          <div class="fw-pi-num">
            <span class="fw-pi-mini">H</span>
            <button type="button" class="fw-pi-step" data-act="fwLayBaseHStep" data-delta="-1">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="baseH" value="${bH}" min="75" max="105" step="1" inputmode="numeric" aria-label="Altura base en cm">
            <span class="fw-pi-unit">cm</span>
            <button type="button" class="fw-pi-step" data-act="fwLayBaseHStep" data-delta="1">+</button>
          </div>
          <div class="fw-pi-num">
            <span class="fw-pi-mini">F</span>
            <button type="button" class="fw-pi-step" data-act="fwLayBaseDStep" data-delta="-1">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="baseD" value="${bD}" min="35" max="90" step="1" inputmode="numeric" aria-label="Profundidad base en cm">
            <span class="fw-pi-unit">cm</span>
            <button type="button" class="fw-pi-step" data-act="fwLayBaseDStep" data-delta="1">+</button>
          </div>
        </div>
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Grosor</span></div>
        ${fwSegControl([
          { value: 15, label: '15 mm' },
          { value: 18, label: '18 mm' },
        ], b.grosor || 15, 'base.grosor')}
      </div>
      <div class="fw-mat-stack">
        ${fwMatField('Estructura', 'melaminas', 'base.estructuraMat', b.estructuraMat)}
        ${fwMatField('Puertas', 'melaminas', 'base.puertasMat', b.puertasMat)}
      </div>
      <div class="fw-block" style="margin-top:4px">
        <div class="fw-block-head"><span>Apertura</span></div>
        ${fwSegControl([
          { value: 'tirador', label: 'Tirador' },
          { value: 'unero', label: 'Uñero' },
          { value: 'gola', label: 'Gola' },
          { value: 'push', label: 'Push' },
        ], f.apertura || 'gola', 'apertura')}
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Herrajes</span></div>
        ${fwSegControl([
          { value: 'estandar', label: 'Estándar' },
          { value: 'cierre_suave', label: 'Cierre suave' },
          { value: 'tandembox', label: 'Tandembox' },
        ], f.herrajes || 'cierre_suave', 'herrajes')}
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Zócalo</span></div>
        ${fwSegControl([
          { value: 'melamina', label: 'Melamina' },
          { value: 'pvc', label: 'PVC' },
          { value: 'aluminio', label: 'Aluminio' },
        ], f.zocalo || 'pvc', 'zocalo')}
      </div>
    </div>`;
  }
  if (stepKey === 'aereos') {
    const a = f.aereos || {};
    const upH = Math.round(Number(a.alturaPisoCm) || 150);
    return `${padOpen}
      ${fwToggleRow('Incluir aéreos', 'Módulos superiores de muro', 'aereos.enabled', !!a.enabled)}
      ${a.enabled ? `
        <div class="fw-block">
          <div class="fw-block-head"><span>Altura sobre piso</span></div>
          <div class="fw-pi-num" style="width:fit-content">
            <button type="button" class="fw-pi-step" data-act="fwLayUpperHStep" data-delta="-5">−</button>
            <input type="number" class="fw-pi-inp" data-lay-input="upperH" value="${upH}" min="110" max="190" step="5" inputmode="numeric" aria-label="Altura aéreos sobre piso en cm">
            <span class="fw-pi-unit">cm</span>
            <button type="button" class="fw-pi-step" data-act="fwLayUpperHStep" data-delta="5">+</button>
          </div>
        </div>
        <div class="fw-mat-stack">
          ${fwMatField('Estructura', 'melaminas', 'aereos.estructuraMat', a.estructuraMat)}
          ${fwMatField('Puertas', 'melaminas', 'aereos.puertasMat', a.puertasMat)}
        </div>
        ${fwToggleRow('Hasta el techo', 'Altillo o cenefa superior', 'aereos.alTecho', !!a.alTecho)}
      ` : '<div class="fw-muted-hint">Sin muebles aéreos</div>'}
    </div>`;
  }
  if (stepKey === 'cubierta') {
    const c = f.cubierta || {};
    return `${padOpen}
      ${fwToggleRow('Incluir cubierta', 'Superficie sobre módulos base', 'cubierta.enabled', !!c.enabled)}
      ${c.enabled ? `
        <div class="fw-mat-stack">
          ${fwMatField('Material', 'cubiertas', 'cubierta.matId', c.matId)}
        </div>
        <div class="fw-block">
          <div class="fw-block-head"><span>Regrueso</span></div>
          ${fwSegControl([
            { value: 'ninguno', label: 'Simple' },
            { value: '4cm', label: '4 cm' },
            { value: '6cm', label: '6 cm' },
          ], c.regrueso || 'ninguno', 'cubierta.regrueso')}
        </div>
        <div class="fw-block">
          <div class="fw-block-head"><span>Salpicadero</span></div>
          ${fwSegControl([
            { value: 'ninguno', label: 'Ninguno' },
            { value: 'sanitario', label: 'Sanitario' },
            { value: 'completo', label: 'Completo' },
          ], c.salpicadero || 'sanitario', 'cubierta.salpicadero')}
        </div>
      ` : '<div class="fw-muted-hint">Sin cubierta incluida</div>'}
    </div>`;
  }
  if (stepKey === 'torre-isla') {
    const tor = f.torre || {};
    const isl = f.isla || {};
    return `${padOpen}
      ${fwToggleRow('Torre', 'Columna vertical', 'torre.enabled', !!tor.enabled)}
      ${tor.enabled ? `<div class="fw-sub-panel">
        <div class="fw-block-head"><span>Ancho</span></div>
        ${fwSegControl([
          { value: '60', label: '60 cm' },
          { value: '70', label: '70 cm' },
        ], tor.ancho || '60', 'torre.ancho')}
        ${fwToggleRow('Cajones inferiores', 'Bajo horno cierre suave', 'torre.cajones', !!tor.cajones)}
      </div>` : ''}
      ${fwToggleRow('Isla o península', 'Módulo central o desayunador', 'isla.enabled', !!isl.enabled)}
      ${isl.enabled ? `<div class="fw-sub-panel">
        ${fwToggleRow('Cubierta en isla', 'Mismo material de cubierta', 'isla.cubierta', !!isl.cubierta)}
        <div class="fw-block-head" style="margin-top:2px"><span>Terminación</span></div>
        ${fwSegControl([
          { value: 'normal', label: 'Recta' },
          { value: 'barra', label: 'Barra' },
          { value: 'cascada', label: 'Cascada' },
        ], isl.estilo || 'normal', 'isla.estilo')}
      </div>` : ''}
    </div>`;
  }
  if (stepKey === 'modulos') {
    return `${padOpen}
      ${fwRenderModulationCard(f)}
    </div>`;
  }
  if (stepKey === 'hw') {
    return `${padOpen}
      <div class="fw-block">
        <div class="fw-block-head"><span>Apertura</span></div>
        ${fwSegControl([
          { value: 'tirador', label: 'Tirador' },
          { value: 'unero', label: 'Uñero' },
          { value: 'gola', label: 'Gola' },
          { value: 'push', label: 'Push' },
        ], f.apertura || 'gola', 'apertura')}
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Herrajes</span></div>
        ${fwSegControl([
          { value: 'estandar', label: 'Estándar' },
          { value: 'cierre_suave', label: 'Cierre suave' },
          { value: 'tandembox', label: 'Tandembox' },
        ], f.herrajes || 'cierre_suave', 'herrajes')}
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Zócalo</span></div>
        ${fwSegControl([
          { value: 'melamina', label: 'Melamina' },
          { value: 'pvc', label: 'PVC' },
          { value: 'aluminio', label: 'Aluminio' },
        ], f.zocalo || 'pvc', 'zocalo')}
      </div>
    </div>`;
  }
  if (stepKey === 'accesorios') {
    const led = f.led || {};
    const catalog = fwAccCatalogFor('cocina');
    const selected = catalog.filter((d) => (Number(fwGetByPath(f, d.path)) || 0) > 0);
    return `${padOpen}
      <div class="fw-block">
        <div class="fw-block-head"><span>Catálogo de accesorios</span></div>
        <div class="fw-acc-catalog">
          ${catalog.map((d) => {
            const q = Math.max(0, Math.round(Number(fwGetByPath(f, d.path)) || 0));
            return `<button type="button" class="fw-photo-pill fw-acc-cat-pill${q > 0 ? ' active' : ''}" data-act="fwToggleQty" data-path="${esc(d.path)}">
              ${fwPillThumbHTML(d.imgKey, d.label, d.thumbUrl, d.thumbColor)}
              <span class="fw-pp-label">${esc(d.shortLabel)}</span>
              ${q > 1 ? `<span class="fw-pp-badge">${q}</span>` : ''}
            </button>`;
          }).join('')}
        </div>
      </div>
      ${selected.length ? `<div class="fw-block">
        <div class="fw-block-head"><span>Añadidos</span></div>
        <div class="fw-acc-list">
          ${selected.map((d) => fwAccPillRow(d.imgKey, d.label, d.path, fwGetByPath(f, d.path) || 0, d.unitPrice, d.thumbUrl, d.thumbColor)).join('')}
        </div>
      </div>` : `<div class="fw-muted-hint">Toca una píldora arriba para añadir un accesorio</div>`}
      ${(f.aereos?.enabled || f.torre?.enabled) ? `<div class="fw-block" style="margin-top:4px">
        <div class="fw-block-head"><span>Iluminación LED</span></div>
        ${f.aereos?.enabled ? fwToggleRow('LED bajo aéreos', 'Perfil aluminio luz cálida', 'led.aereos', !!led.aereos) : ''}
        ${f.torre?.enabled ? fwToggleRow('LED en torre', 'Acento vertical o nicho', 'led.torre', !!led.torre) : ''}
      </div>` : ''}
      <div class="fw-block" style="margin-top:4px">
        <div class="fw-block-head"><span>Observaciones técnicas (opcional)</span></div>
        <textarea class="fw-notes-input" data-fw-input="notes" placeholder="Ej. Punto de agua a 1,2 m del rincón derecho, horno empotrado cliente…">${esc(f.notes || '')}</textarea>
      </div>
    </div>`;
  }
  // --- CLÓSET ---
  if (stepKey === 'closet-base') {
    return `${padOpen}
      <div class="fw-block">
        <div class="fw-block-head"><span>Tipo</span></div>
        ${fwPhotoPillGrid([
          { value: 'cocina', label: 'Cocina', imgKey: 'cocina' },
          { value: 'closet', label: 'Clóset', imgKey: 'closet' },
          { value: 'vanitorio', label: 'Vanitorio', imgKey: 'vanitorio' },
        ], f.tipo, '__switchTipo')}
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Nombre</span></div>
        <input class="fw-text-input" data-fw-input="nombre" value="${esc(f.nombre || '')}" placeholder="Ej. Clóset principal" autocomplete="off">
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Sistema</span></div>
        ${fwPhotoPillGrid([
          { value: 'abatible', label: 'Abatible', imgKey: 'abatible' },
          { value: 'corredera', label: 'Corredera', imgKey: 'corredera' },
          { value: 'walkin', label: 'Walk-in', imgKey: 'walkin' },
        ], f.closetTipo || 'abatible', 'closetTipo')}
      </div>
      ${fwRuler('Ancho', 'ancho', f.ancho, 0.2, 0.6, 10, 'm')}
      ${fwRuler('Alto', 'alto', f.alto, 0.1, 1.5, 3.5, 'm')}
      ${fwToggleRow('Hasta el techo', 'Cierre o cenefa superior', 'alTecho', !!f.alTecho)}
    </div>`;
  }
  if (stepKey === 'closet-mats') {
    return `${padOpen}
      <div class="fw-block">
        <div class="fw-block-head"><span>Grosor</span></div>
        ${fwSegControl([
          { value: 15, label: '15 mm' },
          { value: 18, label: '18 mm' },
        ], f.grosor || 15, 'grosor')}
      </div>
      <div class="fw-mat-stack">
        ${fwMatField('Estructura', 'melaminas', 'estructuraMat', f.estructuraMat)}
        ${fwMatField('Puertas', 'melaminas', 'puertasMat', f.puertasMat)}
      </div>
    </div>`;
  }
  if (stepKey === 'closet-interior') {
    const inn = f.interior || {};
    const closetDefs = fwAccCatalogFor('closet');
    const selected = closetDefs.filter((d) => (Number(fwGetByPath(f, d.path)) || 0) > 0);
    return `${padOpen}
      <div class="fw-block">
        <div class="fw-block-head"><span>Accesorios</span></div>
        <div class="fw-acc-catalog">
          ${closetDefs.map((d) => {
            const q = Math.max(0, Math.round(Number(fwGetByPath(f, d.path)) || 0));
            return `<button type="button" class="fw-photo-pill fw-acc-cat-pill${q > 0 ? ' active' : ''}" data-act="fwToggleQty" data-path="${esc(d.path)}">
              ${fwPillThumbHTML(d.imgKey, d.label, d.thumbUrl, d.thumbColor)}
              <span class="fw-pp-label">${esc(d.shortLabel)}</span>
              ${q > 1 ? `<span class="fw-pp-badge">${q}</span>` : ''}
            </button>`;
          }).join('')}
        </div>
      </div>
      ${selected.length ? `<div class="fw-block">
        <div class="fw-block-head"><span>Añadidos</span></div>
        <div class="fw-acc-list">
          ${selected.map((d) => fwAccPillRow(d.imgKey, d.label, d.path, fwGetByPath(f, d.path) || 0, d.unitPrice, d.thumbUrl, d.thumbColor)).join('')}
        </div>
      </div>` : `<div class="fw-muted-hint">Toca una píldora arriba para añadir un accesorio</div>`}
      <div style="margin-top:4px;display:flex;flex-direction:column;gap:8px">
        ${fwToggleRow('Maletero superior', 'Repisas altas', 'interior.maletero', !!inn.maletero)}
        ${fwToggleRow('Espejo en puerta', 'Cuerpo entero', 'interior.espejo', !!inn.espejo)}
        ${fwToggleRow('LED interior', 'Tira cálida con sensor', 'ledInterior', !!f.ledInterior)}
      </div>
    </div>`;
  }
  if (stepKey === 'closet-hw') {
    return `${padOpen}
      <div class="fw-block">
        <div class="fw-block-head"><span>Apertura</span></div>
        ${fwSegControl([
          { value: 'tirador', label: 'Tirador' },
          { value: 'unero', label: 'Uñero' },
          { value: 'gola', label: 'Gola' },
          { value: 'push', label: 'Push' },
        ], f.apertura || 'tirador', 'apertura')}
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Herrajes</span></div>
        ${fwSegControl([
          { value: 'estandar', label: 'Estándar' },
          { value: 'cierre_suave', label: 'Cierre suave' },
          { value: 'tandembox', label: 'Tandembox' },
        ], f.herrajes || 'cierre_suave', 'herrajes')}
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Zócalo</span></div>
        ${fwSegControl([
          { value: 'melamina', label: 'Melamina' },
          { value: 'pvc', label: 'PVC' },
          { value: 'aluminio', label: 'Aluminio' },
        ], f.zocalo || 'melamina', 'zocalo')}
      </div>
      <div class="fw-block" style="margin-top:4px">
        <div class="fw-block-head"><span>Observaciones técnicas (opcional)</span></div>
        <textarea class="fw-notes-input" data-fw-input="notes" placeholder="Ej. Desnivel en cielo, enchufe lateral derecho…">${esc(f.notes || '')}</textarea>
      </div>
    </div>`;
  }
  // --- VANITORIO ---
  if (stepKey === 'van-base') {
    return `${padOpen}
      <div class="fw-block">
        <div class="fw-block-head"><span>Tipo</span></div>
        ${fwPhotoPillGrid([
          { value: 'cocina', label: 'Cocina', imgKey: 'cocina' },
          { value: 'closet', label: 'Clóset', imgKey: 'closet' },
          { value: 'vanitorio', label: 'Vanitorio', imgKey: 'vanitorio' },
        ], f.tipo, '__switchTipo')}
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Nombre</span></div>
        <input class="fw-text-input" data-fw-input="nombre" value="${esc(f.nombre || '')}" placeholder="Ej. Vanitorio baño principal" autocomplete="off">
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Montaje</span></div>
        ${fwPhotoPillGrid([
          { value: 'suspendido', label: 'Suspendido', imgKey: 'suspendido' },
          { value: 'piso', label: 'A piso', imgKey: 'piso' },
        ], f.montaje || 'suspendido', 'montaje')}
      </div>
      ${fwRuler('Ancho', 'ancho', f.ancho, 0.1, 0.5, 3.0, 'm')}
      <div class="fw-block">
        <div class="fw-block-head"><span>Configuración</span></div>
        ${fwSegControl([
          { value: '2_cajones', label: '2 cajones' },
          { value: 'puertas_cajon', label: 'Mixto' },
          { value: 'doble', label: 'Doble' },
        ], f.config || '2_cajones', 'config')}
      </div>
    </div>`;
  }
  if (stepKey === 'van-mats') {
    return `${padOpen}
      <div class="fw-block">
        <div class="fw-block-head"><span>Grosor</span></div>
        ${fwSegControl([
          { value: 15, label: '15 mm' },
          { value: 18, label: '18 mm' },
        ], f.grosor || 15, 'grosor')}
      </div>
      <div class="fw-mat-stack">
        ${fwMatField('Estructura', 'melaminas', 'estructuraMat', f.estructuraMat)}
        ${fwMatField('Puertas y cajones', 'melaminas', 'puertasMat', f.puertasMat)}
      </div>
    </div>`;
  }
  if (stepKey === 'van-cub') {
    const c = f.cubierta || {};
    const lav = f.lavamanos || {};
    return `${padOpen}
      ${fwToggleRow('Incluir cubierta', 'Cuarzo, granito o porcelánico', 'cubierta.enabled', !!c.enabled)}
      ${c.enabled ? `
        <div class="fw-mat-stack">
          ${fwMatField('Material', 'cubiertas', 'cubierta.matId', c.matId)}
        </div>
        <div class="fw-block">
          <div class="fw-block-head"><span>Regrueso</span></div>
          ${fwSegControl([
            { value: 'ninguno', label: 'Simple' },
            { value: '4cm', label: '4 cm' },
            { value: '6cm', label: '6 cm' },
          ], c.regrueso || 'ninguno', 'cubierta.regrueso')}
        </div>
      ` : ''}
      <div class="fw-block">
        <div class="fw-block-head"><span>Lavamanos</span></div>
        ${fwSegControl([
          { value: 'sobreponer', label: 'Sobreponer' },
          { value: 'bajo', label: 'Bajo cub.' },
          { value: 'integrado', label: 'Integrado' },
        ], lav.tipo || 'sobreponer', 'lavamanos.tipo')}
      </div>
      ${fwToggleRow('Incluir lavamanos', f.config === 'doble' ? '2 unidades' : '1 unidad', 'lavamanos.incluirLavamanos', !!lav.incluirLavamanos)}
      ${fwToggleRow('Incluir grifería', f.config === 'doble' ? '2 monomandos' : '1 monomando', 'lavamanos.incluirGriferia', !!lav.incluirGriferia)}
    </div>`;
  }
  if (stepKey === 'van-esp') {
    return `${padOpen}
      ${fwToggleRow('Luz LED inferior', 'Bajo el mueble', 'ledInferior', !!f.ledInferior)}
      <div class="fw-block">
        <div class="fw-block-head"><span>Apertura</span></div>
        ${fwSegControl([
          { value: 'tirador', label: 'Tirador' },
          { value: 'unero', label: 'Uñero' },
          { value: 'gola', label: 'Gola' },
          { value: 'push', label: 'Push' },
        ], f.apertura || 'unero', 'apertura')}
      </div>
      <div class="fw-block">
        <div class="fw-block-head"><span>Herrajes</span></div>
        ${fwSegControl([
          { value: 'estandar', label: 'Estándar' },
          { value: 'cierre_suave', label: 'Cierre suave' },
          { value: 'tandembox', label: 'Tandembox' },
        ], f.herrajes || 'cierre_suave', 'herrajes')}
      </div>
      <div class="fw-block" style="margin-top:4px">
        <div class="fw-block-head"><span>Observaciones técnicas (opcional)</span></div>
        <textarea class="fw-notes-input" data-fw-input="notes" placeholder="Ej. Desagüe a muro, sifón botella, altura cubierta 85 cm…">${esc(f.notes || '')}</textarea>
      </div>
    </div>`;
  }
  return `${padOpen}</div>`;
}

/* ---------- Pantalla principal del Wizard ---------- */
function screenFichaWizard() {
  const f = state.fwDraft;
  if (!f) {
    return `<div class="screen anim-in" data-screen="ficha-wizard">
      <div class="topbar"><button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button><div class="title-md grow">Ficha técnica</div></div>
      <div class="scroll" style="padding:24px 16px"><div class="gp-empty">Sin ficha activa<span>Vuelve a Fichas técnicas</span></div></div>
    </div>`;
  }
  const steps = fichaWizardSteps(f);
  const idx = Math.max(0, Math.min(steps.length - 1, Number(state.fwStep) || 0));
  state.fwStep = idx;
  const curStep = steps[idx];
  const est = computeFichaEstimate(f);
  const showPrices = can('commercial.view');
  const isLast = idx === steps.length - 1;
  const dir = state.fwStepDir || '';
  state.fwStepDir = '';
  const animCls = dir === 'next' ? 'fw-anim-next' : (dir === 'prev' ? 'fw-anim-prev' : '');
  return `<div class="screen fw-screen" data-screen="ficha-wizard">
    <div class="topbar fw-topbar">
      <button class="icon-btn" data-act="fwPrevOrExit" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="grow ellipsis">
        <div class="fw-top-title ellipsis">${esc(curStep.title)}</div>
        <div class="tiny muted ellipsis">${esc(f.nombre || FW_TIPO_LABEL[f.tipo])}</div>
      </div>
      <span class="fw-step-count">${idx + 1}/${steps.length}</span>
      <button class="icon-btn sm" data-act="fwClose" aria-label="Cerrar">${icon('close', 'sm')}</button>
    </div>
    ${showPrices ? `<button type="button" class="fw-price-bar" id="fwPriceBar" data-act="fwToggleBreakdown" aria-expanded="${!!state.fwBreakdownOpen}" aria-label="Ver desglose de precios">
      <span class="fw-pb-left">
        <span class="fw-pb-lbl">IVA incl.</span>
        <span class="fw-pb-amt">${fmtCLP(est.total)}</span>
      </span>
      <span class="fw-pb-right">
        <span class="fw-pb-count">${est.items.length} ítems</span>
        <span class="fw-pb-chev">${icon(state.fwBreakdownOpen ? 'chevronUp' : 'chevronDown', 'xs')}</span>
      </span>
      <span class="fw-price-handle" aria-hidden="true"></span>
    </button>` : ''}
    <div class="fw-3d-wrap" id="fw3dWrap">
      <div class="fw-3d-mount" id="fw3dMount" aria-label="Vista previa 3D interactiva"></div>
      <div class="fw-3d-pull-edge" id="fw3dPullEdge" role="button" tabindex="0" aria-label="Mantén presionado y desliza hacia abajo para pantalla completa">
        <span class="fw-3d-pull-bar" aria-hidden="true"></span>
      </div>
    </div>
    <div class="fw-step-rail" id="fwStepRail" role="tablist" aria-label="Pasos de la ficha">
      ${steps.map((s, i) => `<button type="button" class="fw-rail-pill${i === idx ? ' active' : (i < idx ? ' done' : '')}" data-act="fwJumpStep" data-step="${i}" role="tab" aria-selected="${i === idx}">${esc(s.label)}</button>`).join('')}
      <span class="fw-rail-indicator" id="fwRailIndicator" aria-hidden="true"></span>
    </div>
    <div class="scroll fw-stage" id="fwStage">
      ${fwRenderStepContent(f, curStep.key, est, animCls)}
    </div>
    <div class="fw-footer">
      <button type="button" class="fw-foot-back" data-act="fwPrevOrExit">${idx === 0 ? 'Salir' : '← Atrás'}</button>
      ${!isLast ? `<button type="button" class="btn-primary fw-foot-next" data-act="fwNextStep">Siguiente →</button>`
        : `${can('commercial.edit') ? `<button type="button" class="fw-foot-quote" data-act="fwSaveAndQuote">Cotizar</button>` : ''}<button type="button" class="btn-primary fw-foot-next" data-act="fwSaveOnly">Guardar</button>`}
    </div>
  </div>`;
}

/* ---------- Overlays del Wizard: 3D Fullscreen + Desglose con píldoras + Modal edición + Picker visual ---------- */
function fwOverlayHTML() {
  if (!state.fwDraft) return '';
  const f = state.fwDraft;
  const est = computeFichaEstimate(f);
  const showPrices = can('commercial.view');
  let html = '';

  if (state.fw3dFull) {
    html += `<div class="fw-3d-full" id="fw3dFull" role="dialog" aria-label="Vista 3D pantalla completa">
      <div class="fw-3d-full-mount" id="fw3dFullMount"></div>
    </div>`;
  }

  if (state.fwLayFull) {
    html += fwRenderLayoutNotebook(f, true);
  }

  if (state.fwModFull) {
    html += fwRenderModulationFull(f);
  }

  if (state.fwBreakdownOpen && showPrices) {
    html += `<div class="fw-breakdown-scrim" data-act="fwCloseBreakdown"></div>
    <div class="fw-breakdown-drawer" id="fwBreakdownDrawer" role="dialog" aria-label="Desglose en vivo">
      <div class="fw-bd-head">
        <div>
          <div class="fw-bd-title">${esc(f.nombre || FW_TIPO_LABEL[f.tipo])}</div>
          <div class="tiny muted">Toca una píldora para editar</div>
        </div>
        <button type="button" class="icon-btn sm" data-act="fwCloseBreakdown" aria-label="Cerrar desglose">${icon('close', 'sm')}</button>
      </div>
      <div class="fw-bd-scroll">
        <div class="fw-bd-pills">
          ${est.items.map((it) => `<button type="button" class="fw-bd-pill" data-act="fwEditBlock" data-block="${esc(it.key)}">
            ${fwPillThumbHTML(it.thumbKey || it.key, it.title, it.thumbUrl, it.thumbColor)}
            <span class="fw-bdp-meta">
              <span class="fw-bdp-title">${esc(it.title)}${it.isOverridden ? '<span class="fw-ov-badge">Editado</span>' : ''}</span>
              <span class="fw-bdp-sub">${esc(it.detail)}</span>
            </span>
            <span class="fw-bdp-amt">${fmtCLP(it.neto)}</span>
          </button>`).join('')}
        </div>
        <div class="fw-totals-box" style="margin-top:10px">
          <div><span>Neto</span><strong>${fmtCLP(est.neto)}</strong></div>
          <div><span>IVA 19%</span><strong>${fmtCLP(est.iva)}</strong></div>
          <div class="is-grand"><span>Total cliente</span><strong>${fmtCLP(est.total)}</strong></div>
        </div>
        <div class="fw-bd-acts">
          <button type="button" class="fw-bd-btn" data-act="fwSaveOnly">Guardar</button>
          ${can('commercial.edit') ? `<button type="button" class="fw-bd-btn is-accent" data-act="fwSaveAndQuote">Cotizar</button>` : ''}
          <button type="button" class="fw-bd-btn" data-act="fwSaveAndPdf">PDF</button>
        </div>
      </div>
      <button type="button" class="fw-bd-handle" data-act="fwCloseBreakdown" aria-label="Cerrar desglose"><span></span></button>
    </div>`;
  }

  if (state.fwEditBlock) {
    const key = state.fwEditBlock;
    const item = est.items.find((x) => x.key === key);
    let bodyHtml = '';
    if (item?.editSpec?.kind === 'qty') {
      const sp = item.editSpec;
      const curQty = Number(fwGetByPath(f, sp.path)) || 0;
      bodyHtml = `<div class="fw-step-pad">
        ${fwAccPillRow(sp.imgKey || item.thumbKey, sp.label || item.title, sp.path, curQty, sp.unitPrice || 0, sp.thumbUrl || item.thumbUrl, sp.thumbColor || item.thumbColor)}
        <button type="button" class="fw-acc-rm-btn" data-act="fwRemoveBlockItem" data-path="${esc(sp.path)}" data-kind="qty">Quitar del presupuesto</button>
      </div>`;
    } else if (item?.editSpec?.kind === 'toggle') {
      const sp = item.editSpec;
      const curOn = !!fwGetByPath(f, sp.path);
      bodyHtml = `<div class="fw-step-pad">
        ${fwToggleRow(sp.label || item.title, sp.sub || '', sp.path, curOn)}
      </div>`;
    } else if (key === 'estructura' && f.tipo === 'closet') {
      bodyHtml = fwRenderStepContent(f, 'closet-base', est) + fwRenderStepContent(f, 'closet-mats', est);
    } else if (key === 'mueble' && f.tipo === 'vanitorio') {
      bodyHtml = fwRenderStepContent(f, 'van-base', est) + fwRenderStepContent(f, 'van-mats', est);
    } else {
      const stepMap = {
        base: 'base', aereos: 'aereos', cubierta: f.tipo === 'vanitorio' ? 'van-cub' : 'cubierta',
        torre: f.modulos?.walls ? 'modulos' : 'torre-isla', isla: 'torre-isla',
        herrajes: f.tipo === 'cocina' ? 'hw' : (f.tipo === 'closet' ? 'closet-hw' : 'van-esp'),
        accesorios: 'accesorios',
        estructura: 'closet-base', interior: 'closet-interior', mueble: 'van-base',
      };
      const bodyStepKey = key.startsWith('torre:') ? 'modulos' : stepMap[key];
      bodyHtml = bodyStepKey ? fwRenderStepContent(f, bodyStepKey, est) : '';
    }
    const ovVal = item?.isOverridden ? String(item.overrideNeto) : '';
    html += `<div class="fw-modal-overlay" data-act="fwCloseEditBlock"></div>
    <div class="fw-modal-card" role="dialog" aria-label="Editar ${esc(item?.title || 'ítem')}">
      <div class="fw-mc-head">
        <div class="grow">
          <div class="fw-mc-title">${esc(item?.title || 'Editar bloque')}</div>
          ${showPrices && item ? `<div class="tiny muted" id="fwModalPriceHint">Auto: ${fmtCLP(item.autoNeto)} · Actual: ${fmtCLP(item.neto)}</div>` : ''}
        </div>
        <button type="button" class="icon-btn sm" data-act="fwCloseEditBlock" aria-label="Cerrar">${icon('close', 'sm')}</button>
      </div>
      <div class="fw-mc-body">
        ${bodyHtml}
        ${showPrices && item ? `<div class="fw-override-box">
          <div class="fw-block-head"><span>Precio manual (Neto CLP)</span></div>
          <div class="fw-ov-row">
            <input type="number" class="fw-text-input" id="fwOvInput" value="${esc(ovVal)}" placeholder="${esc(item.autoNeto)}" inputmode="numeric">
            <button type="button" class="fw-ov-apply" data-act="fwApplyOverride" data-block="${esc(key)}">Aplicar</button>
          </div>
          ${item.isOverridden ? `<button type="button" class="fw-ov-reset" data-act="fwResetOverride" data-block="${esc(key)}">Restablecer automático (${fmtCLP(item.autoNeto)})</button>` : ''}
        </div>` : ''}
      </div>
      <div class="fw-mc-foot">
        ${item ? `<button type="button" class="del-cancel" data-act="fwJumpFromBlock" data-step="${item.stepIdx}">Ir al paso</button>` : ''}
        <button type="button" class="btn-primary" data-act="fwCloseEditBlock">Listo</button>
      </div>
    </div>`;
  }

  if (state.fwMatPicker) {
    const { catKey, path } = state.fwMatPicker;
    const list = (MATERIALS_CATALOG && Array.isArray(MATERIALS_CATALOG[catKey])) ? MATERIALS_CATALOG[catKey] : [];
    const curVal = fwGetByPath(f, path);
    const title = catKey === 'cubiertas' ? 'Cubierta' : 'Melamina';
    html += `<div class="fw-modal-overlay is-top" data-act="fwCloseMat"></div>
    <div class="fw-modal-card is-top" role="dialog" aria-label="Seleccionar ${title}">
      <div class="fw-mc-head">
        <div class="grow fw-mc-title">${title}</div>
        <button type="button" class="fw-mini-add" data-act="matNewQuick" data-cat="${esc(catKey)}">+ Nuevo</button>
        <button type="button" class="icon-btn sm" data-act="fwCloseMat" aria-label="Cerrar">${icon('close', 'sm')}</button>
      </div>
      <div class="fw-mat-search-wrap">
        <input class="fw-text-input" id="fwMatSearch" placeholder="Buscar ${title.toLowerCase()}…" autocomplete="off">
      </div>
      <div class="fw-mc-body">
        <div class="mat-pick-list" id="fwMatGrid">
          ${list.map((m) => `<button type="button" class="mat-pick-row${m.id === curVal ? ' active' : ''}" data-act="fwPickMat" data-id="${esc(m.id)}" data-name="${esc(m.name.toLowerCase())}">
            ${fwMatThumbHTML(m, 'pick')}
            <span class="mpr-name">${esc(m.name)}</span>
            <span class="mpr-tier">${esc(FW_TIER_LABEL[m.tier] || 'Estándar')}</span>
            <span class="mpr-dot" aria-hidden="true"></span>
          </button>`).join('')}
        </div>
      </div>
    </div>`;
  }

  return html;
}

/* ---------- Pantalla: PDF / Documento Ficha Técnica + Cotización ---------- */
function screenFichaDoc(r) {
  const pid = r.kid || state.fichaDocTarget?.pid;
  const fid = r.id || state.fichaDocTarget?.fid;
  const proj = findProject(pid);
  const f = (FICHAS_BY_PROJECT[proj?.id] || []).find((x) => x.id === fid) || null;
  if (!proj || !f) {
    return `<div class="screen anim-in" data-screen="ficha-doc">
      <div class="topbar"><button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button><div class="title-md grow">Documento</div></div>
      <div class="scroll" style="padding:24px 16px"><div class="gp-empty">Ficha no encontrada<span>Vuelve a Fichas técnicas</span></div></div>
      ${dockHTML('projects')}
    </div>`;
  }
  const client = contactOfProject(proj);
  const est = computeFichaEstimate(f);
  const showPrices = can('commercial.view');
  const canEdit = fwCanEditFicha();
  const qLinked = f.linkedQuoteId ? (QUOTES_BY_PROJECT[proj.id] || []).find((q) => q.id === f.linkedQuoteId) : null;
  const matRow = (label, catKey, matId) => {
    const m = fwMaterialById(catKey, matId);
    return `<div class="ficha-row"><span>${esc(label)}</span><strong class="ficha-mat-val">${fwMatThumbHTML(m, 'xs')}${esc(m.name)}</strong></div>`;
  };
  const specRow = (label, val) => `<div class="ficha-row"><span>${esc(label)}</span><strong>${esc(val)}</strong></div>`;

  let specsHTML = '';
  if (f.tipo === 'cocina') {
    const accMap = f.accesorios || {};
    const accCat = fwAccCatalogFor('cocina');
    const accParts = [];
    const seenAcc = new Set();
    accCat.forEach((d) => {
      seenAcc.add(d.id);
      const q = Number(accMap[d.id]) || 0;
      if (q > 0) accParts.push(`${d.label}${q > 1 ? ` ×${q}` : ''}`);
    });
    Object.keys(accMap).forEach((k) => {
      if (seenAcc.has(k)) return;
      const q = Number(accMap[k]) || 0;
      if (q > 0) accParts.push(`${k}${q > 1 ? ` ×${q}` : ''}`);
    });
    const ledParts = [];
    if (f.led?.aereos && f.aereos?.enabled) ledParts.push('Bajo aéreos');
    const modTowers = fwAllModTowers(f);
    if (f.led?.torre && (f.torre?.enabled || modTowers.length > 0)) ledParts.push('Torre de hornos');
    const torreSpec = modTowers.length
      ? specRow(modTowers.length > 1 ? `Torres (${modTowers.length})` : 'Torre', modTowers.map((t) => `${t.type === 'torre_despensero' ? 'Despensa' : 'Hornos'} ${t.w} cm (${t.wallLabel} ${t.side === 'right' ? 'der.' : 'izq.'})`).join(' · '))
      : (f.torre?.enabled ? specRow('Torre de hornos', `${f.torre.ancho || '60'} cm${f.torre.cajones ? ' · Con cajones' : ''}`) : '');
    let modSpec = '';
    if (f.modulos?.walls) {
      const mParts = fwCocinaActiveWalls(f).map((aw) => {
        const wd = f.modulos.walls[aw.key];
        if (!wd || !(wd.base || []).length) return '';
        const bTxt = wd.base.map((m) => `${(FW_MOD_TYPES[m.type]?.short || m.type)} ${m.w}${m.top === 'lavaplatos' ? ' (Lav.)' : (m.top === 'encimera' ? ' (Enc.)' : '')}`).join(' + ');
        return `${aw.label}: ${bTxt} cm`;
      }).filter(Boolean);
      if (mParts.length) modSpec = specRow('Modulación base', mParts.join(' | '));
    }
    let layoutSpec = '';
    if (f.roomLayout?.walls?.length) {
      const rl = f.roomLayout;
      const wTxt = rl.walls.map((w) => `${w.label || 'Pared'} ${fwWallLenCm(w)} cm${w.hasFurniture ? ' (muebles)' : ''}`).join(' · ');
      layoutSpec += specRow('Paredes layout', wTxt);
      if (rl.fridge) {
        const fw = rl.walls.find((x) => x.id === rl.fridge.wallId);
        layoutSpec += specRow('Refrigerador', `${fw?.label || 'Pared'} · ${rl.fridge.widthCm || 80} cm (a ${Math.round(rl.fridge.offsetCm || 0)} cm)`);
      }
      if (rl.points && rl.points.length) {
        const pTxt = rl.points.map((pt) => {
          const pw = rl.walls.find((x) => x.id === pt.wallId);
          const lbl = pt.kind === 'agua' ? 'Agua' : (pt.kind === 'gas' ? 'Gas' : 'Luz');
          const esq = pt.anchor === 'end' ? 'esq. B' : 'esq. A';
          return `${lbl}: ${pw?.label || 'Pared'} a ${Math.round(pt.distCm ?? 0)} cm de ${esq} (h=${Math.round(pt.heightCm || 0)} cm)`;
        }).join(' · ');
        layoutSpec += specRow('Puntos agua / luz / gas', pTxt);
      }
    } else {
      layoutSpec = specRow('Distribución', FW_LAYOUT_LABEL[f.layout] || 'Cocina');
    }
    specsHTML = `
      ${layoutSpec}
      ${specRow('Módulos base', `${fwRound1(f.base?.ml || 0)} ml · ${f.base?.grosor || 15} mm`)}
      ${modSpec}
      ${matRow('Estructura base', 'melaminas', f.base?.estructuraMat)}
      ${matRow('Puertas base', 'melaminas', f.base?.puertasMat)}
      ${f.aereos?.enabled ? `${specRow('Muebles aéreos', `${fwRound1(f.aereos?.ml || 0)} ml${f.aereos?.alTecho ? ' · Hasta el techo' : ''}`)}
        ${matRow('Estructura aéreos', 'melaminas', f.aereos?.estructuraMat)}
        ${matRow('Puertas aéreos', 'melaminas', f.aereos?.puertasMat)}` : specRow('Muebles aéreos', 'No incluye')}
      ${f.cubierta?.enabled ? `${matRow('Cubierta', 'cubiertas', f.cubierta?.matId)}
        ${specRow('Medida cubierta', `${fwRound1(f.cubierta?.ml || 0)} ml · Regrueso: ${f.cubierta?.regrueso || 'ninguno'} · Salpicadero: ${f.cubierta?.salpicadero || 'ninguno'}`)}` : specRow('Cubierta', 'No incluye')}
      ${torreSpec}
      ${f.isla?.enabled ? specRow('Isla / Península', `${fwRound1(f.isla.ml || 0)} ml · ${f.isla.estilo || 'normal'}${f.isla.cubierta ? ' · Con cubierta' : ''}`) : ''}
      ${specRow('Apertura / Herrajes / Zócalo', `${FW_APERTURA_LABEL[f.apertura] || 'Tirador'} · ${FW_HERRAJES_LABEL[f.herrajes] || 'Estándar'} · ${FW_ZOCALO_LABEL[f.zocalo] || 'PVC'}`)}
      ${accParts.length ? specRow('Accesorios', accParts.join(' · ')) : ''}
      ${ledParts.length ? specRow('Iluminación LED', ledParts.join(' · ')) : ''}
    `;
  } else if (f.tipo === 'closet') {
    const inn = f.interior || {};
    const cCat = fwAccCatalogFor('closet');
    const cParts = [];
    const seenC = new Set();
    cCat.forEach((d) => {
      seenC.add(d.id);
      const q = Number(fwGetByPath(f, d.path)) || 0;
      if (q > 0) cParts.push(`${d.shortLabel} ×${q}`);
    });
    Object.keys(f.accesorios || {}).forEach((k) => {
      if (seenC.has(k)) return;
      const q = Number(f.accesorios[k]) || 0;
      if (q > 0) cParts.push(`${k} ×${q}`);
    });
    if (inn.maletero) cParts.push('Maletero superior');
    if (inn.espejo) cParts.push('Espejo en puerta');
    specsHTML = `
      ${specRow('Tipo', f.closetTipo === 'corredera' ? 'Corredera' : (f.closetTipo === 'walkin' ? 'Walk-in' : 'Abatible'))}
      ${specRow('Medidas', `${fwRound1(f.ancho || 0)} × ${fwRound1(f.alto || 0)} m · ${f.grosor || 15} mm${f.alTecho ? ' · Al techo' : ''}`)}
      ${matRow('Estructura', 'melaminas', f.estructuraMat)}
      ${matRow('Puertas', 'melaminas', f.puertasMat)}
      ${cParts.length ? specRow('Accesorios interiores', cParts.join(' · ')) : ''}
      ${specRow('Apertura / Herrajes / Zócalo', `${FW_APERTURA_LABEL[f.apertura] || 'Tirador'} · ${FW_HERRAJES_LABEL[f.herrajes] || 'Estándar'} · ${FW_ZOCALO_LABEL[f.zocalo] || 'Melamina'}`)}
      ${f.ledInterior ? specRow('Iluminación LED', 'LED interior') : ''}
    `;
  } else {
    specsHTML = `
      ${specRow('Montaje', f.montaje === 'suspendido' ? 'Suspendido' : 'A piso')}
      ${specRow('Ancho / Config.', `${fwRound1(f.ancho || 0)} m · ${f.grosor || 15} mm · ${f.config === 'doble' ? 'Doble' : (f.config === 'puertas_cajon' ? 'Puertas + cajón' : '2 cajones')}`)}
      ${matRow('Estructura', 'melaminas', f.estructuraMat)}
      ${matRow('Puertas / cajones', 'melaminas', f.puertasMat)}
      ${f.cubierta?.enabled ? matRow('Cubierta', 'cubiertas', f.cubierta?.matId) : specRow('Cubierta', 'No incluye')}
      ${specRow('Lavamanos', `${f.lavamanos?.tipo || 'sobreponer'}${f.lavamanos?.incluirLavamanos ? ' · Incluido' : ''}${f.lavamanos?.incluirGriferia ? ' · Con grifería' : ''}`)}
      ${f.ledInferior ? specRow('Iluminación LED', 'LED inferior') : ''}
      ${specRow('Apertura / Herrajes', `${FW_APERTURA_LABEL[f.apertura] || 'Uñero'} · ${FW_HERRAJES_LABEL[f.herrajes] || 'Estándar'}`)}
    `;
  }

  return `<div class="screen anim-in" data-screen="ficha-doc">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="grow ellipsis">
        <div class="title-md ellipsis">${esc(f.nombre)}</div>
        <div class="tiny muted ellipsis">${esc(FW_TIPO_LABEL[f.tipo])} · ${esc(proj.name)}</div>
      </div>
      ${canEdit ? `<button class="icon-btn" data-act="fwOpenEdit" data-kid="${proj.id}" data-id="${esc(f.id)}" aria-label="Editar">${icon('edit')}</button>` : ''}
      <button class="icon-btn" data-act="printDoc" aria-label="Descargar PDF">${icon('download')}</button>
    </div>
    <div class="scroll" style="padding:12px 16px 124px">
      <div class="ficha-doc printable">
        <div class="ficha-doc-head">
          <div>
            <div class="ficha-brand">QBO MODULAR</div>
            <h1 class="ficha-title">${esc(f.nombre)}</h1>
            <div class="ficha-doc-sub">${esc(FW_TIPO_LABEL[f.tipo])} · ${esc(proj.name)}</div>
          </div>
          ${qLinked ? `<span class="ficha-doc-qnum">${esc(qLinked.numero)}</span>` : ''}
        </div>
        <div class="ficha-rows">
          ${specRow('Cliente', client ? client.name : '—')}
          ${specRow('Dirección', proj.address || '—')}
          ${specRow('Fecha', fmtDateCL(f.updatedAt || new Date().toISOString()))}
          ${specsHTML}
        </div>
        ${f.notes ? `<div class="ficha-sec">Observaciones técnicas</div><p class="ficha-p">${esc(f.notes)}</p>` : ''}
        ${showPrices ? `<div class="ficha-sec">Detalle económico (CLP)</div>
          <div class="ficha-doc-table">
            ${est.items.map((it) => `<div class="fdt-row">
              <div class="fdt-main"><strong>${esc(it.title)}</strong><span>${esc(it.detail)}</span></div>
              <div class="fdt-amt">${fmtCLP(it.neto)}</div>
            </div>`).join('')}
          </div>
          <div class="ficha-doc-totals">
            <div><span>Subtotal neto</span><strong>${fmtCLP(est.subtotalNeto)}</strong></div>
            ${est.discountAmount > 0 ? `<div><span>Descuento (${est.discountPct}%)</span><strong>−${fmtCLP(est.discountAmount)}</strong></div>` : ''}
            <div><span>Neto</span><strong>${fmtCLP(est.neto)}</strong></div>
            <div><span>IVA 19%</span><strong>${fmtCLP(est.iva)}</strong></div>
            <div class="is-grand"><span>Total cliente</span><strong>${fmtCLP(est.total)}</strong></div>
          </div>
          <div class="ficha-doc-foot">Valores expresados en pesos chilenos (CLP). Presupuesto referencial sujeto a rectificación final de medidas.</div>` : ''}
      </div>
      <div class="fw-final-acts" style="margin-top:14px">
        <button type="button" class="btn-primary" data-act="printDoc">Descargar / Compartir PDF</button>
        ${canEdit && can('commercial.edit') ? `<button type="button" class="fw-sec-btn" data-act="fwCreateQuote" data-kid="${proj.id}" data-id="${esc(f.id)}">${qLinked ? 'Actualizar cotización en Comercial' : 'Crear cotización (borrador)'}</button>` : ''}
      </div>
    </div>
    ${dockHTML('projects')}
  </div>`;
}

/* ---------- Pantalla: Catálogo de materiales (Ajustes) ---------- */
function screenMaterials() {
  const canEdit = fwCanEditFicha() || can('stages.edit');
  const showPrice = can('commercial.view');
  const tabKey = (state.matTab === 'cubiertas' || state.matTab === 'accesorios') ? state.matTab : 'melaminas';
  const list = (MATERIALS_CATALOG && Array.isArray(MATERIALS_CATALOG[tabKey])) ? MATERIALS_CATALOG[tabKey] : [];
  return `<div class="screen anim-in" data-screen="materials">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Catálogo de materiales</div>
      ${canEdit ? `<button class="icon-btn" data-act="matNew" aria-label="Nuevo material">${icon('plus')}</button>` : ''}
    </div>
    <div class="scroll" id="matCatalogScroll" style="padding:10px 16px 124px">
      <div class="mat-tabs is-3" role="tablist">
        <button type="button" class="mat-tab${tabKey === 'melaminas' ? ' active' : ''}" data-act="matTab:melaminas" role="tab" aria-selected="${tabKey === 'melaminas'}">Melaminas (${(MATERIALS_CATALOG?.melaminas || []).length})</button>
        <button type="button" class="mat-tab${tabKey === 'cubiertas' ? ' active' : ''}" data-act="matTab:cubiertas" role="tab" aria-selected="${tabKey === 'cubiertas'}">Cubiertas (${(MATERIALS_CATALOG?.cubiertas || []).length})</button>
        <button type="button" class="mat-tab${tabKey === 'accesorios' ? ' active' : ''}" data-act="matTab:accesorios" role="tab" aria-selected="${tabKey === 'accesorios'}">Accesorios (${(MATERIALS_CATALOG?.accesorios || []).length})</button>
      </div>
      <div class="mat-toolbar">
        <input class="fw-text-input" id="matCatalogSearch" placeholder="Buscar en ${tabKey}…" autocomplete="off">
        ${canEdit ? `<button type="button" class="mat-bulk-btn" data-act="matBulkUpload">${iconTint('upload', 'currentColor', 14)}<span>Subir fotos</span></button>
        <input type="file" id="matBulkInput" accept="image/*" multiple hidden>` : ''}
      </div>
      ${list.length ? `<div class="mat-grid" id="matCatalogGrid">
        ${list.map((m) => `<article class="mat-card" data-name="${esc(m.name.toLowerCase())}">
          ${fwMatThumbHTML(m, 'lg')}
          <span class="mat-card-name">${esc(m.name)}</span>
          <span class="mat-tier-pill">${tabKey === 'accesorios'
            ? (showPrice ? (m.price ? fmtCLP(m.price) : 'Sin precio') : (m.scope === 'closet' ? 'Clóset' : (m.scope === 'ambos' ? 'Cocina/Clóset' : 'Cocina')))
            : `${esc(FW_TIER_LABEL[m.tier] || 'Estándar')}${showPrice && m.planchaPrice ? ` · ${fmtCLP(m.planchaPrice)}/pl.` : ''}`}</span>
          ${canEdit ? `<div class="mat-card-acts">
            <button type="button" class="icon-btn sm" data-act="matEdit" data-cat="${tabKey}" data-id="${esc(m.id)}" aria-label="Editar ${esc(m.name)}">${icon('edit', 'sm')}</button>
            <button type="button" class="icon-btn sm" data-act="matDeleteAsk" data-cat="${tabKey}" data-id="${esc(m.id)}" aria-label="Eliminar ${esc(m.name)}">${icon('trash', 'sm')}</button>
          </div>` : ''}
        </article>`).join('')}
      </div>` : `<div class="glass-panel"><div class="gp-empty">Sin ${tabKey}<span>Añade el primero con el botón +</span></div></div>`}
    </div>
    ${dockHTML('settings')}
  </div>`;
}

/* ---------- Persistencia: Guardar ficha, crear cotización, materiales ---------- */
async function fwPersistCurrentFicha(opts = {}) {
  const pid = state.fwPid;
  const f = state.fwDraft;
  if (!pid || !f) return null;
  if (!String(f.nombre || '').trim()) f.nombre = FW_TIPO_LABEL[f.tipo] || 'Ambiente';
  f.updatedAt = new Date().toISOString();
  const list = (FICHAS_BY_PROJECT[pid] || []).slice();
  const idx = list.findIndex((x) => x.id === f.id);
  const copy = cloneFicha(f);
  if (idx >= 0) list[idx] = copy;
  else list.unshift(copy);
  await saveProjectFichas(pid, list);
  if (opts.createQuote) {
    await fwCreateOrUpdateQuote(pid, copy.id, { silent: true });
  }
  return copy;
}

async function fwCreateOrUpdateQuote(pid, fichaId, opts = {}) {
  if (!can('commercial.edit')) { toastErr('Tu rol no puede crear cotizaciones'); return null; }
  const list = FICHAS_BY_PROJECT[pid] || [];
  const f = list.find((x) => x.id === fichaId);
  if (!f) return null;
  const est = computeFichaEstimate(f);
  const existing = f.linkedQuoteId ? (QUOTES_BY_PROJECT[pid] || []).find((q) => q.id === f.linkedQuoteId) : null;
  const numero = existing?.numero || `COT-${String(Date.now()).slice(-6)}`;
  const concepto = `${FW_TIPO_LABEL[f.tipo] || 'Mobiliario'} — ${f.nombre}`;
  const body = {
    numero,
    concepto,
    neto: est.neto,
    estado: existing?.estado || 'borrador',
    filename: existing?.filename || null,
    storage_path: existing?.storagePath || null,
  };
  let row;
  if (existing) row = await sbUpdate('quotes', existing.id, body);
  else row = await sbInsert('quotes', { project_id: pid, fecha: localDateISO(new Date()), ...body });
  const entry = {
    id: String(row.id),
    numero: row.numero || numero,
    concepto: row.concepto || concepto,
    fecha: row.fecha || localDateISO(new Date()),
    neto: Number(row.neto ?? est.neto),
    iva: Number(row.iva ?? est.iva),
    total: Number(row.total ?? est.total),
    estado: row.estado || body.estado,
    filename: row.filename || '',
    storagePath: row.storage_path || '',
    url: existing ? existing.url : null,
  };
  const qList = (QUOTES_BY_PROJECT[pid] = QUOTES_BY_PROJECT[pid] || []);
  if (existing) {
    const qi = qList.findIndex((q) => q.id === existing.id);
    if (qi >= 0) qList[qi] = entry;
  } else {
    qList.unshift(entry);
  }
  f.linkedQuoteId = entry.id;
  await saveProjectFichas(pid, list);
  reloadProjectApproved(pid);
  if (!opts.silent) {
    render();
    toast(existing ? `Cotización ${entry.numero} actualizada` : `Cotización ${entry.numero} creada en Comercial`);
  }
  return entry;
}

async function saveMaterialForm() {
  const val = (id) => ($(id) ? $(id).value.trim() : '');
  const name = val('#matName');
  if (!name) { toastErr('Escribe el nombre'); return; }
  const catKey = state.matTarget?.catKey || state.fwMatPicker?.catKey || state.matTab || 'melaminas';
  const isAcc = catKey === 'accesorios';
  const tier = isAcc ? 'estandar' : ($('#matTier')?.value || 'estandar');
  const scope = isAcc ? ($('#matScope')?.value || 'cocina') : undefined;
  const color = $('#matColor')?.value || '#D9D6CE';
  const planchaPrice = isAcc ? 0 : Math.max(0, Math.round(Number(val('#matPlanchaPrice').replace(/[^0-9]/g, '')) || 0));
  const price = isAcc ? Math.max(0, Math.round(Number(val('#matPrice').replace(/[^0-9]/g, '')) || 0)) : 0;
  const list = (MATERIALS_CATALOG[catKey] || []).slice();
  const editingId = state.matTarget?.id || null;
  const prefix = catKey === 'cubiertas' ? 'cub' : (isAcc ? 'acc' : 'mel');
  const matId = editingId || `${prefix}_${Date.now().toString(36)}`;
  let photoPath = state.matDraftPhoto?.photoPath || '';
  let url = state.matDraftPhoto?.url || null;
  const fileEl = $('#matPhotoInput');
  if (fileEl && fileEl.files && fileEl.files[0]) {
    try {
      const uploaded = await uploadMaterialPhoto(fileEl.files[0], matId);
      photoPath = uploaded.photoPath;
      url = uploaded.url;
    } catch (e) {
      toastErr('No se pudo subir la foto: ' + e.message);
      return;
    }
  } else if (editingId && !state.matDraftPhoto) {
    const old = list.find((x) => x.id === editingId);
    photoPath = old?.photoPath || '';
    url = old?.url || null;
  }
  const entry = { id: matId, name, tier, color, planchaPrice, price, photoPath, url };
  if (isAcc) entry.scope = (scope === 'closet' || scope === 'ambos') ? scope : 'cocina';
  if (editingId) {
    const i = list.findIndex((x) => x.id === editingId);
    if (i >= 0) list[i] = entry;
  } else {
    list.unshift(entry);
  }
  try {
    await saveMaterialsCatalog({ ...MATERIALS_CATALOG, [catKey]: list });
  } catch (e) {
    toastErr(e.message || 'No se pudo guardar el material');
    return;
  }
  // Sincronizar precio de accesorios integrados hacia tarifas
  if (isAcc && (FW_BUILTIN_COCINA_ACC_IDS.has(matId) || FW_CLOSET_ACC_MAP[matId])) {
    if (FW_BUILTIN_COCINA_ACC_IDS.has(matId) && FICHA_TARIFF.cocina?.accesorios) {
      FICHA_TARIFF.cocina.accesorios[matId] = price;
    }
    if (FW_CLOSET_ACC_MAP[matId] && FICHA_TARIFF.closet) {
      FICHA_TARIFF.closet[FW_CLOSET_ACC_MAP[matId].tariffKey] = price;
    }
    saveFichaTariff(FICHA_TARIFF).catch(() => {});
  }
  // Si fue añadido en caliente desde el wizard, seleccionarlo de inmediato
  if (state.fwMatPicker && state.fwDraft && state.fwMatPicker.catKey === catKey && !editingId) {
    fwSetByPath(state.fwDraft, state.fwMatPicker.path, matId);
    state.fwMatPicker = null;
  }
  state.sheet = null;
  state.matTarget = null;
  state.matDraftPhoto = null;
  state.createDraft = {};
  render();
  toast(editingId ? 'Material actualizado' : 'Material guardado');
}

/* ---------- Pantalla: Editor de Precios y Tarifas (ml / c/u) ---------- */
const FW_TARIFF_GROUPS = [
  {
    title: 'Cocina (por ml)',
    fields: [
      { path: 'cocina.baseMl15', label: 'Base 15 mm' },
      { path: 'cocina.baseMl18', label: 'Base 18 mm' },
      { path: 'cocina.aereoMl', label: 'Aéreos' },
      { path: 'cocina.aereoTechoBonusMl', label: 'Extra hasta el techo' },
      { path: 'cocina.islaMl', label: 'Isla / península' },
      { path: 'cocina.ledAereoMl', label: 'LED bajo aéreos' },
    ],
  },
  {
    title: 'Cubiertas (por ml)',
    fields: [
      { path: 'cubiertaMlByTier.estandar', label: 'Cubierta estándar' },
      { path: 'cubiertaMlByTier.especial', label: 'Cubierta especial' },
      { path: 'cubiertaMlByTier.premium', label: 'Cubierta premium' },
      { path: 'cocina.cubiertaRegruesoMl.4cm', label: 'Regrueso 4 cm' },
      { path: 'cocina.cubiertaRegruesoMl.6cm', label: 'Regrueso 6 cm' },
      { path: 'cocina.cubiertaSalpicaderoMl.sanitario', label: 'Zócalo sanitario' },
      { path: 'cocina.cubiertaSalpicaderoMl.completo', label: 'Respaldo completo' },
    ],
  },
  {
    title: 'Torre e isla (extras)',
    fields: [
      { path: 'cocina.torreBase.60', label: 'Torre 60 cm' },
      { path: 'cocina.torreBase.70', label: 'Torre 70 cm' },
      { path: 'cocina.torreCajonesExtra', label: 'Cajones torre' },
      { path: 'cocina.islaBarraExtra', label: 'Isla con barra' },
      { path: 'cocina.islaCascadaExtra', label: 'Isla cascada' },
      { path: 'cocina.ledTorre', label: 'LED torre' },
    ],
  },
  {
    title: 'Apertura, herrajes y zócalo (ml)',
    fields: [
      { path: 'cocina.apertura.unero', label: 'Uñero' },
      { path: 'cocina.apertura.gola', label: 'Perfil Gola' },
      { path: 'cocina.apertura.push', label: 'Push-open' },
      { path: 'cocina.herrajes.cierre_suave', label: 'Cierre suave' },
      { path: 'cocina.herrajes.tandembox', label: 'Tandembox' },
      { path: 'cocina.zocalo.pvc', label: 'Zócalo PVC' },
      { path: 'cocina.zocalo.aluminio', label: 'Zócalo aluminio' },
    ],
  },
  {
    title: 'Accesorios cocina (c/u)',
    fields: FW_ACC_DEFS.map((d) => ({ path: `cocina.accesorios.${d.key}`, label: d.label })),
  },
  {
    title: 'Clóset (m² / c/u)',
    fields: [
      { path: 'closet.m2Base15', label: 'm² base 15 mm' },
      { path: 'closet.m2Base18', label: 'm² base 18 mm' },
      { path: 'closet.correderaExtra', label: 'Extra corredera' },
      { path: 'closet.techoExtra', label: 'Extra al techo' },
      { path: 'closet.cajon', label: 'Cajón interior' },
      { path: 'closet.zapatero', label: 'Zapatero' },
      { path: 'closet.barra', label: 'Barra colgador' },
      { path: 'closet.pantalonero', label: 'Pantalonero' },
      { path: 'closet.maletero', label: 'Maletero' },
      { path: 'closet.espejoPuerta', label: 'Espejo puerta' },
      { path: 'closet.ledInterior', label: 'LED interior' },
    ],
  },
  {
    title: 'Vanitorio (ml / c/u)',
    fields: [
      { path: 'vanitorio.mlBase', label: 'Base por ml' },
      { path: 'vanitorio.suspendidoExtra', label: 'Extra suspendido' },
      { path: 'vanitorio.dobleExtra', label: 'Extra doble bacha' },
      { path: 'vanitorio.lavamanosUnidad', label: 'Lavamanos c/u' },
      { path: 'vanitorio.griferiaUnidad', label: 'Grifería c/u' },
      { path: 'vanitorio.ledInferior', label: 'LED inferior' },
    ],
  },
];

function screenTariffs() {
  return `<div class="screen anim-in" data-screen="tariffs">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Precios y tarifas (Neto CLP)</div>
      <button type="button" class="fw-mini-add" data-act="saveTariffs">Guardar</button>
    </div>
    <div class="scroll" style="padding:10px 16px 124px">
      ${FW_TARIFF_GROUPS.map((g) => `<section class="tariff-group">
        <div class="tariff-head">${esc(g.title)}</div>
        <div class="tariff-card">
          ${g.fields.map((fld) => {
            const val = fwGetByPath(FICHA_TARIFF, fld.path);
            return `<label class="tariff-row">
              <span class="tariff-lbl">${esc(fld.label)}</span>
              <span class="tariff-inp-wrap">
                <span class="tariff-cur">$</span>
                <input type="number" class="tariff-input" data-tariff-path="${esc(fld.path)}" value="${esc(Math.round(Number(val) || 0))}" min="0" step="1000" inputmode="numeric">
              </span>
            </label>`;
          }).join('')}
        </div>
      </section>`).join('')}
      <div class="fw-final-acts" style="margin-top:14px">
        <button type="button" class="btn-primary" data-act="saveTariffs">Guardar precios</button>
        <button type="button" class="del-cancel" data-act="resetTariffs">Restablecer valores por defecto</button>
      </div>
    </div>
    ${dockHTML('settings')}
  </div>`;
}

async function saveTariffForm() {
  const next = JSON.parse(JSON.stringify(FICHA_TARIFF));
  document.querySelectorAll('[data-tariff-path]').forEach((inp) => {
    const p = inp.dataset.tariffPath;
    const raw = String(inp.value || '').replace(/[^0-9.]/g, '');
    const num = Math.max(0, Math.round(Number(raw) || 0));
    fwSetByPath(next, p, num);
  });
  try {
    applyTariffOverrides(next);
    await saveFichaTariff(next);
    // Sincronizar precios integrados hacia catálogo de accesorios
    if (MATERIALS_CATALOG && Array.isArray(MATERIALS_CATALOG.accesorios)) {
      let changed = false;
      const updatedAcc = MATERIALS_CATALOG.accesorios.map((m) => {
        if (!m || !m.id) return m;
        if (FW_BUILTIN_COCINA_ACC_IDS.has(m.id) && next.cocina?.accesorios?.[m.id] != null) {
          const p = Math.round(Number(next.cocina.accesorios[m.id]) || 0);
          if (m.price !== p) { changed = true; return { ...m, price: p }; }
        } else if (FW_CLOSET_ACC_MAP[m.id] && next.closet?.[FW_CLOSET_ACC_MAP[m.id].tariffKey] != null) {
          const p = Math.round(Number(next.closet[FW_CLOSET_ACC_MAP[m.id].tariffKey]) || 0);
          if (m.price !== p) { changed = true; return { ...m, price: p }; }
        }
        return m;
      });
      if (changed) {
        saveMaterialsCatalog({ ...MATERIALS_CATALOG, accesorios: updatedAcc }).catch(() => {});
      }
    }
    render();
    toast('Tarifas guardadas');
  } catch (e) {
    toastErr(e.message || 'No se pudieron guardar las tarifas');
  }
}

async function resetTariffDefaults() {
  try {
    const base = JSON.parse(JSON.stringify(DEFAULT_FICHA_TARIFF));
    applyTariffOverrides(base);
    await saveFichaTariff(base);
    render();
    toast('Tarifas restablecidas');
  } catch (e) {
    toastErr(e.message || 'No se pudieron restablecer');
  }
}

async function handleMatBulkFiles(files) {
  if (!files || !files.length) return;
  const catKey = (state.matTab === 'cubiertas' || state.matTab === 'accesorios') ? state.matTab : 'melaminas';
  const isAcc = catKey === 'accesorios';
  const prefix = catKey === 'cubiertas' ? 'cub' : (isAcc ? 'acc' : 'mel');
  const list = (MATERIALS_CATALOG[catKey] || []).slice();
  let added = 0;
  toast(`Subiendo ${files.length} ${files.length === 1 ? 'foto' : 'fotos'}…`);
  for (const f of files) {
    if (!f.type.startsWith('image/')) continue;
    const rawName = String(f.name || 'Material').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    const name = rawName.charAt(0).toUpperCase() + rawName.slice(1);
    const matId = `${prefix}_${Date.now().toString(36)}_${added}`;
    try {
      const up = await uploadMaterialPhoto(f, matId);
      const entry = { id: matId, name: name || 'Material', tier: 'estandar', color: '#D9D6CE', planchaPrice: 0, price: 0, photoPath: up.photoPath, url: up.url };
      if (isAcc) entry.scope = 'cocina';
      list.unshift(entry);
      added++;
    } catch (e) {
      toastErr(`No se pudo subir "${f.name}"`);
    }
  }
  if (added > 0) {
    await saveMaterialsCatalog({ ...MATERIALS_CATALOG, [catKey]: list });
    render();
    toast(`${added} ${added === 1 ? 'material añadido' : 'materiales añadidos'}`);
  }
}

/* ---------- Gestos táctiles, cinta métrica, 3D en vivo y buscadores ---------- */
function fwSyncLivePrice() {
  if (!state.fwDraft) return;
  if (can('commercial.view')) {
    const est = computeFichaEstimate(state.fwDraft);
    const amtEl = document.querySelector('#fwPriceBar .fw-pb-amt');
    if (amtEl) amtEl.textContent = fmtCLP(est.total);
    const cntEl = document.querySelector('#fwPriceBar .fw-pb-count');
    if (cntEl) cntEl.textContent = `${est.items.length} ítems`;
    if (state.fwEditBlock) {
      const hintEl = document.getElementById('fwModalPriceHint');
      const it = est.items.find((x) => x.key === state.fwEditBlock);
      if (hintEl && it) hintEl.textContent = `Auto: ${fmtCLP(it.autoNeto)} · Actual: ${fmtCLP(it.neto)}`;
    }
  }
  const specEl = document.getElementById('fw3dSpecTag');
  if (specEl) specEl.textContent = fwFichaSpecSummary(state.fwDraft);
  if (window.Qbo3D) window.Qbo3D.update(state.fwDraft);
}

function bindFwModFullEvents() {
  const root = document.getElementById('fwModFull');
  if (!root || !state.fwDraft) return;
  const f = state.fwDraft;
  const walls = fwModFurnitureWalls(f);
  const wIdx = Math.max(0, Math.min(Math.max(0, walls.length - 1), Number(state.fwModWallIdx) || 0));
  const wall = walls[wIdx] || null;

  const svg = document.getElementById('fwModSvg');
  const stage = document.getElementById('fwModStage');

  const clientToWallX = (clientX) => {
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX; pt.y = 0;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const svgPt = pt.matrixTransform(ctm.inverse());
    const padX = Number(svg.dataset.padX) || 28;
    const wLen = Number(svg.dataset.wLen) || 300;
    return Math.max(0, Math.min(wLen, svgPt.x - padX));
  };

  const applyDrop = (itemId, targetRow, clientX) => {
    if (!itemId || !wall) return;
    fwModPushUndo(f);
    if (itemId.startsWith('acc:')) {
      const key = itemId.slice(4);
      if (!f.accesorios) f.accesorios = {};
      f.accesorios[key] = (Number(f.accesorios[key]) || 0) + 1;
      toast('Accesorio añadido');
      render();
      return;
    }
    if (itemId === 'drawer:cajon') {
      const xCm = clientX != null ? clientToWallX(clientX) : null;
      const target = fwModAddDrawerToWall(f, wall, xCm);
      if (target) {
        state.fwModSel = { wallId: wall.id, row: 'base', id: target.id };
        state.fwModJustAddedId = target.id;
        const tid = target.id;
        setTimeout(() => { if (state.fwModJustAddedId === tid) state.fwModJustAddedId = null; }, 480);
      }
      render();
      return;
    }
    if (itemId.startsWith('top:')) {
      const topKey = itemId.slice(4);
      const xCm = clientX != null ? clientToWallX(clientX) : null;
      const target = fwModStampTopOnWall(f, wall, topKey, xCm);
      if (target) {
        state.fwModSel = { wallId: wall.id, row: 'base', id: target.id };
        state.fwModJustAddedId = target.id;
        const tid = target.id;
        setTimeout(() => { if (state.fwModJustAddedId === tid) state.fwModJustAddedId = null; }, 480);
      }
      render();
      return;
    }
    const [rowRaw, typeKey] = itemId.split(':');
    // Always respect the pill's actual category (prevents dropping base modules into upper row or vice versa)
    const row = rowRaw === 'upper' ? 'upper' : (rowRaw === 'base' ? 'base' : (targetRow === 'upper' ? 'upper' : 'base'));
    const xCm = clientX != null ? clientToWallX(clientX) : null;
    const unit = fwModAddUnitToWall(f, wall, row, typeKey, xCm);
    state.fwModSel = { wallId: wall.id, row, id: unit.id };
    state.fwModJustAddedId = unit.id;
    const uid = unit.id;
    setTimeout(() => { if (state.fwModJustAddedId === uid) state.fwModJustAddedId = null; }, 480);
    render();
  };

  // Direct drag-and-drop SWAP of existing modules on the wall (touch + mouse) + tap to select
  let suppressClick = false;
  if (svg && wall) {
    const wLen = fwWallLenCm(wall);
    let dragUnit = null;

    const clearSwapMarks = () => {
      svg.querySelectorAll('.fw-mod-unit.is-swap-target').forEach((n) => n.classList.remove('is-swap-target'));
    };

    const startUnitDrag = (ev, clientX, clientY) => {
      const unitEl = ev.target?.closest?.('[data-mod-unit]');
      if (!unitEl) return false;
      const row = unitEl.dataset.modRow === 'upper' ? 'upper' : 'base';
      const id = unitEl.dataset.modUnit;
      const wm = fwEnsureWallMod(f, wall);
      const u = wm[row]?.find((x) => x.id === id);
      if (!u) return false;
      dragUnit = {
        el: unitEl,
        u,
        wm,
        row,
        startClientX: clientX,
        startClientY: clientY,
        startWallX: clientToWallX(clientX) ?? u.xCm,
        origX: Number(u.xCm) || 0,
        moved: false,
        dxCm: 0,
        swapTarget: null,
      };
      return true;
    };
    const moveUnitDrag = (ev, clientX) => {
      if (!dragUnit) return;
      const rawPx = Math.abs(clientX - dragUnit.startClientX);
      if (!dragUnit.moved && rawPx < 8) return;
      if (!dragUnit.moved) {
        dragUnit.moved = true;
        dragUnit.el.classList.add('is-dragging');
        if (dragUnit.el.parentNode) dragUnit.el.parentNode.appendChild(dragUnit.el);
      }
      if (ev.cancelable) ev.preventDefault();
      const curWallX = clientToWallX(clientX);
      if (curWallX == null) return;
      const uW = Math.round(Number(dragUnit.u.widthCm) || 60);
      const targetX = Math.max(0, Math.min(Math.max(0, wLen - uW), Math.round((dragUnit.origX + (curWallX - dragUnit.startWallX)) / 5) * 5));
      dragUnit.dxCm = targetX - dragUnit.origX;
      dragUnit.el.setAttribute('transform', `translate(${dragUnit.dxCm}, 0)`);

      // Detect swap target module in the same row using dragged center X
      const centerX = targetX + uW / 2;
      const list = dragUnit.wm[dragUnit.row] || [];
      const hit = list.find((other) => {
        if (other.id === dragUnit.u.id) return false;
        const ox0 = Number(other.xCm) || 0;
        const ox1 = ox0 + (Number(other.widthCm) || 60);
        return centerX >= ox0 && centerX <= ox1;
      }) || null;
      dragUnit.swapTarget = hit;
      clearSwapMarks();
      if (hit) {
        const hitEl = svg.querySelector(`[data-mod-row="${dragUnit.row}"][data-mod-unit="${CSS.escape(hit.id)}"]`);
        if (hitEl) hitEl.classList.add('is-swap-target');
      }
    };
    const endUnitDrag = () => {
      if (!dragUnit) return;
      const d = dragUnit;
      dragUnit = null;
      d.el.classList.remove('is-dragging');
      clearSwapMarks();
      if (d.moved) {
        fwModPushUndo(f);
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 60);
        const list = d.wm[d.row] || [];
        if (d.swapTarget && d.swapTarget.id !== d.u.id) {
          list.sort((a, b) => (Number(a.xCm) || 0) - (Number(b.xCm) || 0));
          const iA = list.findIndex((x) => x.id === d.u.id);
          const iB = list.findIndex((x) => x.id === d.swapTarget.id);
          if (iA !== -1 && iB !== -1) {
            const wA = Math.round(Number(list[iA].widthCm) || 60);
            const wB = Math.round(Number(list[iB].widthCm) || 60);
            if (wA === wB) {
              const tmpX = list[iA].xCm;
              list[iA].xCm = list[iB].xCm;
              list[iB].xCm = tmpX;
            } else {
              const iMin = Math.min(iA, iB);
              const iMax = Math.max(iA, iB);
              const startX = Math.round(Number(list[iMin].xCm) || 0);
              const swapped = list[iA];
              list[iA] = list[iB];
              list[iB] = swapped;
              let curX = startX;
              for (let k = iMin; k <= iMax; k++) {
                list[k].xCm = curX;
                curX += Math.round(Number(list[k].widthCm) || 60);
              }
            }
          }
          fwModResolveNoOverlap(list, wLen, d.u.id);
          state.fwModJustAddedId = d.u.id;
          const uid = d.u.id;
          setTimeout(() => { if (state.fwModJustAddedId === uid) state.fwModJustAddedId = null; }, 420);
        } else {
          d.u.xCm = Math.round(d.origX + d.dxCm);
          fwModResolveNoOverlap(list, wLen, d.u.id);
        }
        d.wm.customized = true;
        state.fwModSel = { wallId: wall.id, row: d.row, id: d.u.id };
        render();
      }
    };

    svg.addEventListener('mousedown', (ev) => {
      if (ev.button !== 0) return;
      if (startUnitDrag(ev, ev.clientX, ev.clientY)) {
        const onMM = (me) => moveUnitDrag(me, me.clientX);
        const onMU = () => {
          window.removeEventListener('mousemove', onMM);
          window.removeEventListener('mouseup', onMU);
          endUnitDrag();
        };
        window.addEventListener('mousemove', onMM);
        window.addEventListener('mouseup', onMU);
      }
    });
    svg.addEventListener('touchstart', (ev) => {
      if (ev.touches.length !== 1) return;
      startUnitDrag(ev, ev.touches[0].clientX, ev.touches[0].clientY);
    }, { passive: true });
    svg.addEventListener('touchmove', (ev) => {
      if (!dragUnit || !ev.touches.length) return;
      moveUnitDrag(ev, ev.touches[0].clientX);
    }, { passive: false });
    svg.addEventListener('touchend', endUnitDrag, { passive: true });
    svg.addEventListener('touchcancel', endUnitDrag, { passive: true });

    svg.addEventListener('click', (ev) => {
      if (suppressClick) return;
      const unitEl = ev.target?.closest?.('[data-mod-unit]');
      if (unitEl) {
        state.fwModSel = { wallId: wall.id, row: unitEl.dataset.modRow, id: unitEl.dataset.modUnit };
        render();
        return;
      }
      if (state.fwModSel) {
        state.fwModSel = null;
        render();
      }
    });

    // Desktop HTML5 drop fallback
    const drops = svg.querySelectorAll('[data-mod-drop]');
    drops.forEach((dz) => {
      dz.addEventListener('dragover', (ev) => {
        ev.preventDefault();
        dz.classList.add('is-over');
      });
      dz.addEventListener('dragleave', () => dz.classList.remove('is-over'));
      dz.addEventListener('drop', (ev) => {
        ev.preventDefault();
        dz.classList.remove('is-over');
        const itemId = ev.dataTransfer?.getData('text/plain') || '';
        applyDrop(itemId, dz.dataset.modDrop === 'upper' ? 'upper' : 'base', ev.clientX);
      });
    });
  }

  // Horizontal swipe on empty stage background to switch between walls
  if (stage && walls.length > 1) {
    let sx = 0, sy = 0, swiping = false;
    stage.addEventListener('touchstart', (ev) => {
      if (ev.touches.length !== 1) return;
      if (ev.target?.closest?.('[data-mod-unit]')) { swiping = false; return; }
      swiping = true;
      sx = ev.touches[0].clientX;
      sy = ev.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', (ev) => {
      if (!swiping || !ev.changedTouches.length) return;
      swiping = false;
      const dx = ev.changedTouches[0].clientX - sx;
      const dy = ev.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        const nextIdx = dx < 0 ? Math.min(walls.length - 1, wIdx + 1) : Math.max(0, wIdx - 1);
        if (nextIdx !== wIdx) {
          state.fwModWallIdx = nextIdx;
          state.fwModSel = null;
          render();
        }
      }
    }, { passive: true });
  }

  // Unified touch + mouse press-and-drag from ALL bottom pills onto the wall canvas
  const chipsWrap = document.getElementById('fwModChips');
  const bindChipDrags = () => {
    const scope = root.querySelector('.fw-mod-dock');
    if (!scope) return;
    scope.querySelectorAll('[data-mod-drag]').forEach((ch) => {
      if (ch.dataset.dragBound === '1') return;
      ch.dataset.dragBound = '1';
      ch.setAttribute('draggable', 'false');
      let holdTimer = null;
      let ghost = null;
      let dragging = false;
      let cancelledByScroll = false;
      let startX = 0, startY = 0;
      const itemId = ch.dataset.modDrag || '';
      const cleanup = () => {
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
        if (ghost) { ghost.remove(); ghost = null; }
        ch.classList.remove('is-dragging-pill');
        svg?.querySelectorAll('[data-mod-drop].is-over').forEach((d) => d.classList.remove('is-over'));
        dragging = false;
        cancelledByScroll = false;
      };
      const hitDropRow = (cx, cy) => {
        if (!svg) return null;
        const r = svg.getBoundingClientRect();
        if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return null;
        const relY = (cy - r.top) / Math.max(1, r.height);
        return relY < 0.54 ? 'upper' : 'base';
      };
      const beginGhost = (cx, cy, yOff) => {
        if (dragging || !wall) return;
        dragging = true;
        ch.classList.add('is-dragging-pill');
        try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
        ghost = document.createElement('div');
        ghost.className = 'fw-mod-drag-ghost';
        const thumbEl = ch.querySelector('.fw-pill-img');
        if (thumbEl) ghost.appendChild(thumbEl.cloneNode(true));
        const lblSpan = document.createElement('span');
        lblSpan.textContent = ch.querySelector('.fw-pp-label')?.textContent || 'Módulo';
        ghost.appendChild(lblSpan);
        ghost.style.left = `${cx}px`;
        ghost.style.top = `${cy - yOff}px`;
        document.body.appendChild(ghost);
        requestAnimationFrame(() => ghost?.classList.add('is-active'));
      };
      const updateGhost = (cx, cy, yOff) => {
        if (ghost) { ghost.style.left = `${cx}px`; ghost.style.top = `${cy - yOff}px`; }
        const rowHit = hitDropRow(cx, cy);
        svg?.querySelectorAll('[data-mod-drop]').forEach((d) => {
          d.classList.toggle('is-over', rowHit && d.dataset.modDrop === rowHit);
        });
      };

      // Suppress accidental click right after dragging
      let justDragged = false;
      ch.addEventListener('click', (ev) => {
        if (justDragged) { ev.preventDefault(); ev.stopPropagation(); justDragged = false; }
      }, true);

      // Touch drag (upward drag OR 110ms hold; sideways swipe scrolls pill bar)
      ch.addEventListener('touchstart', (ev) => {
        if (ev.touches.length !== 1 || !wall) return;
        startX = ev.touches[0].clientX;
        startY = ev.touches[0].clientY;
        cancelledByScroll = false;
        holdTimer = setTimeout(() => {
          if (!cancelledByScroll) beginGhost(startX, startY, 26);
        }, 110);
      }, { passive: true });
      ch.addEventListener('touchmove', (ev) => {
        if (!ev.touches.length) return;
        const cx = ev.touches[0].clientX;
        const cy = ev.touches[0].clientY;
        if (!dragging) {
          if (cancelledByScroll) return;
          const dx = cx - startX;
          const dy = cy - startY;
          if (dy < -8 && Math.abs(dy) >= Math.abs(dx) * 0.6) {
            if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
            beginGhost(cx, cy, 26);
          } else if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            cancelledByScroll = true;
            if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
            return;
          } else {
            return;
          }
        }
        if (ev.cancelable) ev.preventDefault();
        updateGhost(cx, cy, 26);
      }, { passive: false });
      ch.addEventListener('touchend', (ev) => {
        if (!dragging) { cleanup(); return; }
        if (ev.cancelable) ev.preventDefault();
        const t = ev.changedTouches[0];
        const rowHit = t ? hitDropRow(t.clientX, t.clientY) : null;
        justDragged = true;
        setTimeout(() => { justDragged = false; }, 120);
        cleanup();
        if (rowHit) applyDrop(itemId, rowHit, t.clientX);
      }, { passive: false });
      ch.addEventListener('touchcancel', cleanup);

      // Mouse drag support (instant drag onto canvas)
      ch.addEventListener('mousedown', (ev) => {
        if (ev.button !== 0 || !wall) return;
        startX = ev.clientX;
        startY = ev.clientY;
        const onMM = (me) => {
          const dist = Math.hypot(me.clientX - startX, me.clientY - startY);
          if (!dragging && dist > 6) beginGhost(me.clientX, me.clientY, 0);
          if (dragging) updateGhost(me.clientX, me.clientY, 0);
        };
        const onMU = (me) => {
          window.removeEventListener('mousemove', onMM);
          window.removeEventListener('mouseup', onMU);
          if (!dragging) { cleanup(); return; }
          const rowHit = hitDropRow(me.clientX, me.clientY);
          justDragged = true;
          setTimeout(() => { justDragged = false; }, 120);
          cleanup();
          if (rowHit) applyDrop(itemId, rowHit, me.clientX);
        };
        window.addEventListener('mousemove', onMM);
        window.addEventListener('mouseup', onMU);
      });
    });
  };
  bindChipDrags();

  const searchInp = document.getElementById('fwModSearchInp');
  if (searchInp && chipsWrap) {
    searchInp.addEventListener('input', () => {
      state.fwModSearch = searchInp.value;
      const list = fwModPaletteItems(f, state.fwModSearch);
      chipsWrap.innerHTML = list.map((it) => `<button type="button" class="fw-photo-pill fw-mod-ppill" draggable="true" data-mod-drag="${esc(it.id)}" data-act="fwModQuickAdd" data-item="${esc(it.id)}">
        ${fwPillThumbHTML(it.imgKey, it.label, it.customUrl, it.customColor)}
        <span class="fw-pp-label">${esc(it.label)}</span>
      </button>`).join('');
      bindChipDrags();
    });
  }

  const wInp = root.querySelector('[data-mod-input="width"]');
  if (wInp && wall) {
    wInp.addEventListener('change', () => {
      const wm = fwEnsureWallMod(f, wall);
      const row = wInp.dataset.row === 'upper' ? 'upper' : 'base';
      const u = wm[row].find((x) => x.id === wInp.dataset.id);
      if (u) {
        const wLen = fwWallLenCm(wall);
        const list = wm[row] || [];
        const otherSum = list.reduce((s, x) => s + (x.id === u.id ? 0 : Math.round(Number(x.widthCm) || 60)), 0);
        const maxW = Math.max(15, Math.min(180, wLen - otherSum));
        u.widthCm = Math.max(15, Math.min(maxW, Math.round(Number(wInp.value) || 60)));
        fwModResolveNoOverlap(list, wLen, u.id);
        wm.customized = true;
        render();
      }
    });
  }
}

function bindFw3dPullEdge() {
  const edge = document.getElementById('fw3dPullEdge');
  const wrap = document.getElementById('fw3dWrap');
  if (!edge || !wrap || edge.dataset.pullBound === '1') return;
  edge.dataset.pullBound = '1';

  let holdTimer = null;
  let active = false;
  let pulling = false;
  let startY = 0;
  let baseH = 0;
  let lastDy = 0;

  const activateGlow = () => {
    if (active) return;
    active = true;
    wrap.classList.add('is-pull-armed');
    try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
  };

  const resetVisual = (animateBack = true) => {
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    wrap.classList.remove('is-pull-armed', 'is-pulling');
    if (animateBack && baseH > 0) {
      wrap.style.transition = 'height .28s cubic-bezier(.22,1,.36,1)';
      wrap.style.height = `${baseH}px`;
      setTimeout(() => {
        wrap.style.transition = '';
        wrap.style.height = '';
        wrap.style.maxHeight = '';
      }, 300);
    } else {
      wrap.style.transition = '';
      wrap.style.height = '';
      wrap.style.maxHeight = '';
    }
    active = false;
    pulling = false;
    lastDy = 0;
  };

  const onStart = (clientY) => {
    startY = clientY;
    baseH = wrap.getBoundingClientRect().height || 180;
    lastDy = 0;
    holdTimer = setTimeout(activateGlow, 120);
  };

  const onMove = (ev, clientY) => {
    const dy = clientY - startY;
    if (dy > 6 && !active) {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      activateGlow();
    }
    if (!active) return;
    if (ev.cancelable) ev.preventDefault();
    if (dy > 0) {
      pulling = true;
      lastDy = dy;
      wrap.classList.add('is-pulling');
      const maxH = Math.max(baseH + 140, Math.round(window.innerHeight * 0.72));
      const nextH = Math.min(maxH, Math.round(baseH + dy * 1.15));
      wrap.style.transition = 'none';
      wrap.style.maxHeight = `${maxH}px`;
      wrap.style.height = `${nextH}px`;
    }
  };

  const onEnd = () => {
    const shouldExpand = pulling && lastDy >= 78;
    if (shouldExpand) {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      wrap.classList.remove('is-pull-armed', 'is-pulling');
      wrap.style.transition = '';
      wrap.style.height = '';
      wrap.style.maxHeight = '';
      active = false;
      pulling = false;
      lastDy = 0;
      state.fw3dFull = true;
      render();
    } else {
      resetVisual(pulling);
    }
  };

  // Touch support
  edge.addEventListener('touchstart', (ev) => {
    if (ev.touches.length !== 1) return;
    onStart(ev.touches[0].clientY);
  }, { passive: true });
  edge.addEventListener('touchmove', (ev) => {
    if (!ev.touches.length) return;
    onMove(ev, ev.touches[0].clientY);
  }, { passive: false });
  edge.addEventListener('touchend', onEnd, { passive: true });
  edge.addEventListener('touchcancel', () => resetVisual(true), { passive: true });

  // Mouse support
  edge.addEventListener('mousedown', (ev) => {
    if (ev.button !== 0) return;
    onStart(ev.clientY);
    const mm = (me) => onMove(me, me.clientY);
    const mu = () => {
      window.removeEventListener('mousemove', mm);
      window.removeEventListener('mouseup', mu);
      onEnd();
    };
    window.addEventListener('mousemove', mm);
    window.addEventListener('mouseup', mu);
  });
}

function bindFichaWizardInteractions() {
  bindFwModFullEvents();
  bindFw3dPullEdge();
  // Montar o pausar motor 3D persistente (sin recrear WebGL en cada render)
  if (window.Qbo3D) {
    const isWiz = route().screen === 'ficha-wizard' && !!state.fwDraft;
    const host = isWiz
      ? (state.fw3dFull ? document.getElementById('fw3dFullMount') : (state.fw3dOpen !== false ? document.getElementById('fw3dMount') : null))
      : null;
    if (host) {
      window.Qbo3D.mount(host, state.fwDraft, { theme: state.theme, fullscreen: !!state.fw3dFull });
    } else {
      window.Qbo3D.pause();
    }
  }

  const rail = document.getElementById('fwStepRail');
  const activePill = document.querySelector('.fw-rail-pill.active');
  const indicator = document.getElementById('fwRailIndicator');
  if (activePill && typeof activePill.scrollIntoView === 'function') {
    activePill.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  if (rail && activePill && indicator) {
    const nextLeft = activePill.offsetLeft;
    const nextWidth = activePill.offsetWidth;
    const prev = state.fwRailRect;
    if (prev && (prev.left !== nextLeft || prev.width !== nextWidth)) {
      indicator.style.transition = 'none';
      indicator.style.width = `${prev.width}px`;
      indicator.style.transform = `translate3d(${prev.left}px,0,0)`;
      indicator.offsetHeight; // force reflow
      indicator.style.transition = '';
    }
    requestAnimationFrame(() => {
      indicator.style.width = `${nextWidth}px`;
      indicator.style.transform = `translate3d(${nextLeft}px,0,0)`;
    });
    state.fwRailRect = { left: nextLeft, width: nextWidth };
  }

  // Vista previa instantánea al elegir foto de material
  const matPhotoEl = document.getElementById('matPhotoInput');
  if (matPhotoEl) {
    matPhotoEl.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const objUrl = URL.createObjectURL(file);
      const wrap = matPhotoEl.closest('.mat-photo-pick-row');
      if (wrap) {
        const old = wrap.querySelector('.mat-form-preview, .mat-form-swatch');
        const img = document.createElement('img');
        img.src = objUrl;
        img.className = 'mat-form-preview';
        img.alt = 'Vista previa';
        if (old) old.replaceWith(img);
        else wrap.prepend(img);
      }
    });
  }

  // Cinta métrica interactiva (arrastre horizontal suave)
  document.querySelectorAll('.fw-ruler').forEach((ruler) => {
    const scale = ruler.querySelector('.fw-ruler-scale');
    if (!scale) return;
    const path = ruler.dataset.path;
    const min = Number(ruler.dataset.min);
    const max = Number(ruler.dataset.max);
    const step = Number(ruler.dataset.step) || 0.5;
    const unit = ruler.dataset.unit || 'ml';
    const pxPerTick = Number(ruler.dataset.px) || 18;
    const stepsCount = Math.round((max - min) / step);
    const readout = ruler.closest('.fw-ruler-block')?.querySelector('.fw-ruler-val strong');

    const applyVisual = (idxFloat, snapVal) => {
      const clampedFloat = Math.max(0, Math.min(stepsCount, idxFloat));
      scale.style.transform = `translate3d(${-clampedFloat * pxPerTick}px,0,0)`;
      if (readout) readout.textContent = fwFormatMeter(snapVal, step);
      ruler.dataset.val = String(snapVal);
      ruler.setAttribute('aria-valuenow', String(snapVal));
    };

    const commitValue = (nextVal) => {
      if (!state.fwDraft || !path) return;
      const prev = Number(fwGetByPath(state.fwDraft, path));
      if (Math.abs(prev - nextVal) > 0.001) {
        fwSetByPath(state.fwDraft, path, nextVal);
        fwAfterSetValue(path, prev, nextVal);
        fwSyncLivePrice();
      }
    };

    let dragging = false;
    let startX = 0;
    let startIdx = 0;
    let lastSnapped = Number(ruler.dataset.val) || min;

    ruler.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      dragging = true;
      startX = e.clientX;
      lastSnapped = Number(ruler.dataset.val) || min;
      startIdx = (lastSnapped - min) / step;
      ruler.classList.add('is-dragging');
      try { ruler.setPointerCapture(e.pointerId); } catch (_) {}
    });

    ruler.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const rawIdx = startIdx - (dx / pxPerTick);
      const clampedIdx = Math.max(0, Math.min(stepsCount, rawIdx));
      const snappedIdx = Math.round(clampedIdx);
      const nextVal = fwRound1(min + snappedIdx * step);
      applyVisual(clampedIdx, nextVal);
      if (Math.abs(nextVal - lastSnapped) > 0.001) {
        lastSnapped = nextVal;
        commitValue(nextVal);
      }
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      ruler.classList.remove('is-dragging');
      try { if (e && e.pointerId != null) ruler.releasePointerCapture(e.pointerId); } catch (_) {}
      const snappedIdx = Math.max(0, Math.min(stepsCount, Math.round((lastSnapped - min) / step)));
      const nextVal = fwRound1(min + snappedIdx * step);
      applyVisual(snappedIdx, nextVal);
      commitValue(nextVal);
      // Si el usuario está editando un bloque modal con desglose detrás, sincronizar el modal/desglose
      if (state.fwEditBlock) render();
    };
    ruler.addEventListener('pointerup', endDrag);
    ruler.addEventListener('pointercancel', endDrag);

    ruler.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const delta = e.key === 'ArrowRight' ? step : -step;
      const cur = Number(ruler.dataset.val) || min;
      const nextVal = fwRound1(Math.max(min, Math.min(max, cur + delta)));
      const snappedIdx = Math.round((nextVal - min) / step);
      applyVisual(snappedIdx, nextVal);
      commitValue(nextVal);
    });
  });

  // Arrastrar bordes de píldoras modulares (estilo Figma, cada 5 cm, actualiza 3D y borde naranja en vivo)
  // Arrastrar bordes de píldoras modulares (estilo Figma, cada 5 cm, tooltip flotante, 3D y borde naranja en vivo)
  const ensureDragTip = () => {
    let tip = document.getElementById('fwModDragTip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'fwModDragTip';
      tip.className = 'fw-mod-drag-tip';
      document.body.appendChild(tip);
    }
    return tip;
  };
  document.querySelectorAll('.fw-mp-handle').forEach((handle) => {
    handle.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      if (!state.fwDraft?.modulos?.walls) return;
      e.preventDefault();
      e.stopPropagation();
      const side = handle.dataset.modHandle;
      const wallKey = handle.dataset.wall;
      const zone = handle.dataset.zone;
      const modId = handle.dataset.id;
      const wData = state.fwDraft.modulos.walls[wallKey];
      const list = wData?.[zone];
      if (!Array.isArray(list)) return;
      const item = list.find((x) => x.id === modId);
      if (!item) return;
      const meta = FW_MOD_TYPES[item.type] || FW_MOD_TYPES.base;
      const pillEl = handle.closest('.fw-elev-block');
      const composer = handle.closest('.fw-mod-composer');
      const cmEl = pillEl?.querySelector(`[data-mod-cm="${modId}"]`);
      const isTower = zone === 'leftTowers' || zone === 'rightTowers';
      const startX = e.clientX;
      const startW = Number(item.w) || meta.def;
      const pxPerCm = Math.max(0.7, Math.min(2.5, ((pillEl?.getBoundingClientRect().width) || 60) / Math.max(25, startW)));

      state.fwModSel = { wall: wallKey, zone, id: modId };
      pillEl?.classList.add('active');
      handle.classList.add('is-dragging');
      try { handle.setPointerCapture(e.pointerId); } catch (_) {}

      const tip = ensureDragTip();
      const updateTip = (cx, cy, wVal, isOver) => {
        tip.textContent = `${wVal} cm`;
        tip.style.left = `${cx}px`;
        tip.style.top = `${cy}px`;
        tip.classList.toggle('is-over', !!isOver);
      };

      const syncRowOverflowDOM = () => {
        if (!composer || isTower) return false;
        const targetCm = Number(zone === 'upper' ? composer.dataset.upperTarget : composer.dataset.baseTarget) || 0;
        const overIds = fwModOverflowIds(list, targetCm);
        composer.querySelectorAll(`.fw-elev-row[data-mod-row="${zone}"] .fw-elev-block`).forEach((el) => {
          el.classList.toggle('is-overflow', overIds.has(el.dataset.id));
        });
        const usedCm = list.reduce((s, m) => s + (Number(m.w) || 0), 0);
        const isOver = usedCm > targetCm + 1;
        const meterEl = document.getElementById(zone === 'upper' ? 'fwModUpperMeter' : 'fwModBaseMeter');
        if (meterEl) {
          meterEl.classList.toggle('is-over', isOver);
          const firstTxt = meterEl.firstChild;
          if (firstTxt && firstTxt.nodeType === 3) {
            firstTxt.textContent = `${(usedCm / 100).toFixed(2)}/${(targetCm / 100).toFixed(2)} m `;
          }
        }
        return isOver;
      };

      updateTip(e.clientX, e.clientY, startW, syncRowOverflowDOM());

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const deltaCm = Math.round((dx / pxPerCm) / 5) * 5;
        const signed = side === 'right' ? deltaCm : -deltaCm;
        const nextW = Math.max(meta.min || 30, Math.min(meta.max || 160, startW + signed));
        let isOver = false;
        if (nextW !== item.w) {
          item.w = nextW;
          if (!isTower && pillEl) pillEl.style.flex = `${nextW} 1 0`;
          if (cmEl) cmEl.textContent = String(nextW);
          if (state.fwModSel?.id === modId) {
            const dw = document.getElementById('fwModDockW');
            if (dw) dw.textContent = `${nextW} cm`;
          }
          isOver = syncRowOverflowDOM();
          fwSyncFromModulos(state.fwDraft);
          fwSyncLivePrice();
        } else {
          isOver = syncRowOverflowDOM();
        }
        updateTip(ev.clientX, ev.clientY, nextW, isOver);
      };

      const onUp = (ev) => {
        handle.classList.remove('is-dragging');
        tip.remove();
        try { if (ev && ev.pointerId != null) handle.releasePointerCapture(ev.pointerId); } catch (_) {}
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        render();
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  });

  // Drag & Drop de módulos (reordenar existentes) — nativo touch (passive:false) + mouse, solo al dejar pisado
  document.querySelectorAll('[data-mod-drag]').forEach((el) => {
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('dragstart', (e) => e.preventDefault());

    const beginSession = (inputKind, startX, startY, touchId) => {
      if (!state.fwDraft?.modulos?.walls) return;
      const mode = el.dataset.modDrag; // 'existing' | 'new'
      const wallKey = el.dataset.wall || state.fwModWall || 'fondo';
      const srcZone = el.dataset.zone || 'base';
      const modId = el.dataset.id || null;
      const existingItem = mode === 'existing'
        ? state.fwDraft.modulos.walls[wallKey]?.[srcZone]?.find((x) => x.id === modId)
        : null;
      const modType = el.dataset.type || existingItem?.type || 'base';
      const meta = FW_MOD_TYPES[modType] || FW_MOD_TYPES.base;
      const curW = existingItem?.w || meta.def;
      const isTower = !!meta.isTower;
      const compatZones = isTower ? ['leftTowers', 'rightTowers'] : (srcZone === 'upper' ? ['upper'] : ['base']);

      let dragging = false;
      let holdTimer = null;
      let ghost = null;
      let dropLine = null;
      let targetZone = null;
      let insertIdx = 0;
      let lastX = startX;
      let lastY = startY;

      const clearHighlights = () => {
        document.querySelectorAll('.is-drop-ready, .is-drop-active').forEach((n) => {
          n.classList.remove('is-drop-ready', 'is-drop-active');
        });
        if (dropLine) dropLine.style.display = 'none';
      };

      const startDrag = (cx, cy) => {
        if (dragging) return;
        dragging = true;
        window._fwModSuppressClick = true;
        document.body.classList.add('is-mod-dragging');
        if (navigator.vibrate) { try { navigator.vibrate(14); } catch (_) {} }
        if (mode === 'existing') el.classList.add('is-drag-src');
        ghost = document.createElement('div');
        ghost.className = 'fw-mod-ghost';
        ghost.innerHTML = `<span>${esc(meta.short)}</span><span class="fw-mg-cm">${Math.round(Number(curW) || 60)} cm</span>`;
        ghost.style.left = `${cx}px`;
        ghost.style.top = `${cy}px`;
        document.body.appendChild(ghost);

        dropLine = document.createElement('div');
        dropLine.className = 'fw-mod-drop-line';
        dropLine.style.display = 'none';
        document.body.appendChild(dropLine);

        compatZones.forEach((z) => {
          document.querySelectorAll(`[data-mod-drop="${z}"][data-wall="${wallKey}"]`).forEach((dz) => dz.classList.add('is-drop-ready'));
        });
        updateDropTarget(cx, cy);
      };

      const updateDropTarget = (cx, cy) => {
        if (ghost) {
          ghost.style.left = `${cx}px`;
          ghost.style.top = `${cy}px`;
        }
        targetZone = null;
        let bestDist = Infinity;
        let chosenEl = null;
        compatZones.forEach((z) => {
          const dz = document.querySelector(`[data-mod-drop="${z}"][data-wall="${wallKey}"]`);
          if (!dz) return;
          dz.classList.remove('is-drop-active');
          const r = dz.getBoundingClientRect();
          const pad = 38;
          if (cx >= r.left - pad && cx <= r.right + pad && cy >= r.top - pad && cy <= r.bottom + pad) {
            const dist = Math.hypot(
              cx - Math.max(r.left, Math.min(r.right, cx)),
              cy - Math.max(r.top, Math.min(r.bottom, cy))
            );
            if (dist < bestDist) {
              bestDist = dist;
              targetZone = z;
              chosenEl = dz;
            }
          }
        });
        if (chosenEl && dropLine) {
          chosenEl.classList.add('is-drop-active');
          const pills = Array.from(chosenEl.querySelectorAll('.fw-elev-block')).filter((p) => p.dataset.id !== modId);
          insertIdx = pills.length;
          const r = chosenEl.getBoundingClientRect();
          let lineX = r.left + 6;
          if (pills.length > 0) {
            lineX = pills[pills.length - 1].getBoundingClientRect().right + 3;
            for (let i = 0; i < pills.length; i++) {
              const pr = pills[i].getBoundingClientRect();
              if (cx < pr.left + pr.width / 2) {
                insertIdx = i;
                lineX = pr.left - 3;
                break;
              }
            }
          }
          dropLine.style.display = 'block';
          dropLine.style.left = `${lineX}px`;
          dropLine.style.top = `${r.top + 3}px`;
          dropLine.style.height = `${Math.max(36, r.height - 6)}px`;
        } else if (dropLine) {
          dropLine.style.display = 'none';
        }
      };

      const getCoords = (ev) => {
        if (inputKind === 'touch') {
          const list = ev.touches && ev.touches.length ? ev.touches : ev.changedTouches;
          if (!list) return null;
          for (let i = 0; i < list.length; i++) {
            if (list[i].identifier === touchId) return { x: list[i].clientX, y: list[i].clientY };
          }
          return null;
        }
        return { x: ev.clientX, y: ev.clientY };
      };

      const onMove = (ev) => {
        const pt = getCoords(ev);
        if (!pt) return;
        lastX = pt.x;
        lastY = pt.y;
        if (!dragging) {
          const dist = Math.hypot(pt.x - startX, pt.y - startY);
          if (mode === 'existing') {
            if (dist > 10) cleanup(false);
            return;
          }
          if (dist < 8) return;
          startDrag(pt.x, pt.y);
        }
        if (ev.cancelable) ev.preventDefault();
        updateDropTarget(pt.x, pt.y);
      };

      const onEnd = () => cleanup(true);
      const onCancel = () => cleanup(false);

      const cleanup = (commit) => {
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
        if (inputKind === 'touch') {
          window.removeEventListener('touchmove', onMove);
          window.removeEventListener('touchend', onEnd);
          window.removeEventListener('touchcancel', onCancel);
        } else {
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onEnd);
        }
        if (!dragging) return;
        document.body.classList.remove('is-mod-dragging');
        clearHighlights();
        el.classList.remove('is-drag-src');
        if (ghost) ghost.remove();
        if (dropLine) dropLine.remove();
        setTimeout(() => { window._fwModSuppressClick = false; }, 220);

        if (commit && targetZone) {
          const wd = state.fwDraft.modulos.walls[wallKey];
          if (mode === 'new') {
            const item = { id: fwModUid(), type: modType, w: meta.def };
            if (modType === 'torre_hornos') item.cajones = true;
            const dst = wd[targetZone];
            if (Array.isArray(dst)) {
              dst.splice(Math.max(0, Math.min(dst.length, insertIdx)), 0, item);
              state.fwModSel = { wall: wallKey, zone: targetZone, id: item.id };
            }
          } else {
            const srcArr = wd[srcZone];
            const dstArr = wd[targetZone];
            if (Array.isArray(srcArr) && Array.isArray(dstArr)) {
              const fromIdx = srcArr.findIndex((x) => x.id === modId);
              if (fromIdx >= 0) {
                const [moved] = srcArr.splice(fromIdx, 1);
                dstArr.splice(Math.max(0, Math.min(dstArr.length, insertIdx)), 0, moved);
                state.fwModSel = { wall: wallKey, zone: targetZone, id: moved.id };
              }
            }
          }
          fwSyncFromModulos(state.fwDraft);
          render();
        }
      };

      const HOLD_MS = 280;
      if (mode === 'existing') {
        holdTimer = setTimeout(() => {
          holdTimer = null;
          startDrag(lastX, lastY);
        }, HOLD_MS);
      }

      if (inputKind === 'touch') {
        window.addEventListener('touchmove', onMove, { passive: false });
        window.addEventListener('touchend', onEnd);
        window.addEventListener('touchcancel', onCancel);
      } else {
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onEnd);
      }
    };

    el.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      if (e.target.closest('.fw-mp-handle')) return;
      const t = e.touches[0];
      beginSession('touch', t.clientX, t.clientY, t.identifier);
    }, { passive: true });

    el.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('.fw-mp-handle')) return;
      beginSession('mouse', e.clientX, e.clientY, null);
    });
  });

  // Cuaderno interactivo de Layout (dibujo ortogonal de paredes, selección de muebles, refri y puntos agua/luz)
  const padSvg = document.getElementById('fwPadSvg');
  if (padSvg && state.fwDraft?.tipo === 'cocina') {
    const f = state.fwDraft;
    const rl = fwEnsureRoomLayout(f);

    const clientToSvg = (cx, cy) => {
      try {
        const ctm = padSvg.getScreenCTM();
        if (ctm) {
          const pt = padSvg.createSVGPoint();
          pt.x = cx; pt.y = cy;
          const out = pt.matrixTransform(ctm.inverse());
          return { x: out.x, y: out.y };
        }
      } catch (_) {}
      const r = padSvg.getBoundingClientRect();
      const [vx, vy, vw, vh] = (padSvg.dataset.vb || '0,0,460,320').split(',').map(Number);
      return {
        x: vx + ((cx - r.left) / Math.max(1, r.width)) * vw,
        y: vy + ((cy - r.top) / Math.max(1, r.height)) * vh,
      };
    };

    const snapCoord = (x, y) => {
      let best = null;
      let bestD = 30;
      (rl.walls || []).forEach((w) => {
        [{ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }].forEach((v) => {
          const d = Math.hypot(v.x - x, v.y - y);
          if (d < bestD) { bestD = d; best = { x: v.x, y: v.y }; }
        });
      });
      if (best) return best;
      return { x: Math.round(x / 20) * 20, y: Math.round(y / 20) * 20 };
    };

    const findNearestWall = (x, y, maxDist = 34) => {
      let best = null;
      let bestD = maxDist;
      (rl.walls || []).forEach((w) => {
        const dx = w.x2 - w.x1;
        const dy = w.y2 - w.y1;
        const l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((x - w.x1) * dx + (y - w.y1) * dy) / l2));
        const px = w.x1 + t * dx;
        const py = w.y1 + t * dy;
        const d = Math.hypot(x - px, y - py);
        if (d < bestD) {
          bestD = d;
          best = { wall: w, distCm: Math.round(t * Math.sqrt(l2)) };
        }
      });
      return best;
    };

    const prevG = document.getElementById('fwPadPreview');
    const prevLine = document.getElementById('fwPadPrevLine');
    const prevStart = document.getElementById('fwPadPrevStart');
    const prevEnd = document.getElementById('fwPadPrevEnd');
    const prevTag = document.getElementById('fwPadPrevTag');
    const prevTxt = document.getElementById('fwPadPrevTxt');

    let drawing = false;
    let startRaw = null;
    let startSnap = null;
    let curEnd = null;
    let activePointerId = null;

    const ptDefH = { agua: 60, luz: 115, gas: 60, desague: 50 };
    const isPtTool = (t) => t === 'agua' || t === 'luz' || t === 'gas' || t === 'desague';

    const toggleMultiItem = (item) => {
      if (!Array.isArray(state.fwLayMulti)) state.fwLayMulti = [];
      const k = fwLayItemKey(item);
      const idx = state.fwLayMulti.findIndex((it) => fwLayItemKey(it) === k);
      if (idx >= 0) state.fwLayMulti.splice(idx, 1);
      else state.fwLayMulti.push(item);
      render();
    };

    const handleTapAt = (svgPt, targetEl) => {
      const tool = state.fwLayTool || 'select';
      const multiMode = !!state.fwLayMultiMode;
      if (tool === 'island') {
        fwLayPushUndo(f);
        const ix = Math.round(svgPt.x / 20) * 20;
        const iy = Math.round(svgPt.y / 20) * 20;
        if (!rl.island) rl.island = { x: ix, y: iy, lengthCm: 180, depthCm: 80, rot: false };
        else { rl.island.x = ix; rl.island.y = iy; }
        state.fwLaySel = { kind: 'island' };
        state.fwLayTool = 'select';
        fwSyncFromRoomLayout(f);
        render();
        return;
      }
      const hitPt = targetEl?.closest?.('[data-pad-pt]');
      if (hitPt && tool === 'select') {
        const it = { kind: 'point', id: hitPt.dataset.padPt };
        if (multiMode) { toggleMultiItem(it); return; }
        state.fwLaySel = it;
        render();
        return;
      }
      const hitWin = targetEl?.closest?.('[data-pad-win]');
      if (hitWin && !isPtTool(tool)) {
        const it = { kind: 'window', id: hitWin.dataset.padWin };
        if (multiMode) { toggleMultiItem(it); return; }
        state.fwLaySel = it;
        render();
        return;
      }
      const hitDoor = targetEl?.closest?.('[data-pad-door]');
      if (hitDoor && !isPtTool(tool)) {
        const it = { kind: 'door', id: hitDoor.dataset.padDoor };
        if (multiMode) { toggleMultiItem(it); return; }
        state.fwLaySel = it;
        render();
        return;
      }
      const hitTower = targetEl?.closest?.('[data-pad-tower]');
      if (hitTower && !isPtTool(tool)) {
        const it = { kind: 'tower', id: hitTower.dataset.padTower };
        if (multiMode) { toggleMultiItem(it); return; }
        state.fwLaySel = it;
        render();
        return;
      }
      const hitGap = targetEl?.closest?.('[data-pad-gap]');
      if (hitGap && !isPtTool(tool)) {
        const it = { kind: 'gap', id: hitGap.dataset.padGap };
        if (multiMode) { toggleMultiItem(it); return; }
        state.fwLaySel = it;
        render();
        return;
      }
      const hitIsland = targetEl?.closest?.('[data-pad-island]');
      if (hitIsland && !isPtTool(tool)) {
        const it = { kind: 'island' };
        if (multiMode) { toggleMultiItem(it); return; }
        state.fwLaySel = it;
        render();
        return;
      }
      const hitFridge = targetEl?.closest?.('[data-pad-fridge]');
      if (hitFridge && !isPtTool(tool)) {
        if (tool === 'upper' && rl.fridge) {
          fwLayPushUndo(f);
          rl.fridge.overCabinet = !rl.fridge.overCabinet;
          state.fwLaySel = { kind: 'fridge' };
          fwSyncFromRoomLayout(f);
          render();
          return;
        }
        const it = { kind: 'fridge' };
        if (multiMode) { toggleMultiItem(it); return; }
        state.fwLaySel = it;
        render();
        return;
      }
      const near = findNearestWall(svgPt.x, svgPt.y, 44);
      if (!near) {
        let changed = false;
        if (tool !== 'select' && tool !== 'wall') { state.fwLayTool = 'select'; changed = true; }
        if (state.fwLaySel) { state.fwLaySel = null; changed = true; }
        if (changed) render();
        return;
      }
      const w = near.wall;
      const wLen = fwWallLenCm(w);

      if (multiMode && tool === 'select') {
        toggleMultiItem({ kind: 'wall', id: w.id });
        return;
      }

      if (tool === 'furn') {
        fwLayPushUndo(f);
        w.hasFurniture = !w.hasFurniture;
        if (w.hasFurniture) w.furnOrder = fwNextFurnOrder(rl.walls);
        else delete w.furnOrder;
        state.fwLaySel = { kind: 'wall', id: w.id };
        fwSyncFromRoomLayout(f);
        render();
      } else if (tool === 'upper') {
        fwLayPushUndo(f);
        const curUp = w.hasUpper !== undefined ? !!w.hasUpper : !!w.hasFurniture;
        w.hasUpper = !curUp;
        if (w.hasUpper) w.upperOrder = fwNextFurnOrder(rl.walls, 'upperOrder');
        else delete w.upperOrder;
        state.fwLaySel = { kind: 'wall', id: w.id };
        fwSyncFromRoomLayout(f);
        render();
      } else if (tool === 'window') {
        fwLayPushUndo(f);
        const ww = Math.min(120, Math.max(40, wLen));
        const off = Math.max(0, Math.min(Math.max(0, wLen - ww), Math.round((near.distCm - ww / 2) / 5) * 5));
        const win = { id: fwLayoutUid('win'), wallId: w.id, offsetCm: off, widthCm: ww, sillCm: 110, heightCm: 100 };
        if (!Array.isArray(rl.windows)) rl.windows = [];
        rl.windows.push(win);
        state.fwLaySel = { kind: 'window', id: win.id };
        state.fwLayDimOpen = true;
        render();
      } else if (tool === 'door') {
        fwLayPushUndo(f);
        const dw = Math.min(80, Math.max(60, wLen));
        const off = Math.max(0, Math.min(Math.max(0, wLen - dw), Math.round((near.distCm - dw / 2) / 5) * 5));
        const dr = { id: fwLayoutUid('dr'), wallId: w.id, offsetCm: off, widthCm: dw, heightCm: 210 };
        if (!Array.isArray(rl.doors)) rl.doors = [];
        rl.doors.push(dr);
        state.fwLaySel = { kind: 'door', id: dr.id };
        state.fwLayTool = 'select';
        render();
      } else if (tool === 'tower') {
        fwLayPushUndo(f);
        const tw = Math.min(63, Math.max(40, wLen));
        const off = Math.max(0, Math.min(Math.max(0, wLen - tw), Math.round((near.distCm - tw / 2) / 5) * 5));
        const tower = { id: fwLayoutUid('tw'), wallId: w.id, offsetCm: off, widthCm: tw };
        if (!Array.isArray(rl.towers)) rl.towers = [];
        rl.towers.push(tower);
        state.fwLaySel = { kind: 'tower', id: tower.id };
        fwSyncFromRoomLayout(f);
        render();
      } else if (tool === 'fridge') {
        fwLayPushUndo(f);
        const fw = (rl.fridge && Number(rl.fridge.widthCm)) || 80;
        const fH = (rl.fridge && Number(rl.fridge.heightCm)) || 180;
        const fD = (rl.fridge && Number(rl.fridge.depthCm)) || 70;
        const fOver = !!(rl.fridge && rl.fridge.overCabinet);
        const off = Math.max(0, Math.min(Math.max(0, wLen - fw), Math.round((near.distCm - fw / 2) / 5) * 5));
        rl.fridge = { wallId: w.id, offsetCm: off, widthCm: fw, heightCm: fH, depthCm: fD, overCabinet: fOver };
        state.fwLaySel = { kind: 'fridge' };
        state.fwLayDimOpen = true;
        fwSyncFromRoomLayout(f);
        render();
      } else if (tool === 'gap') {
        fwLayPushUndo(f);
        const gw = Math.min(60, wLen);
        const off = Math.max(0, Math.min(Math.max(0, wLen - gw), Math.round((near.distCm - gw / 2) / 5) * 5));
        const g = { id: fwLayoutUid('g'), wallId: w.id, offsetCm: off, widthCm: gw };
        if (!Array.isArray(rl.gaps)) rl.gaps = [];
        rl.gaps.push(g);
        state.fwLaySel = { kind: 'gap', id: g.id };
        fwSyncFromRoomLayout(f);
        render();
      } else if (isPtTool(tool)) {
        fwLayPushUndo(f);
        const fromEnd = near.distCm > wLen / 2;
        const rawDist = fromEnd ? (wLen - near.distCm) : near.distCm;
        const dist = Math.max(0, Math.min(wLen, Math.round(rawDist / 5) * 5));
        const pt = {
          id: fwLayoutUid('pt'),
          kind: tool,
          wallId: w.id,
          anchor: fromEnd ? 'end' : 'start',
          distCm: dist,
          heightCm: ptDefH[tool] || 60,
        };
        rl.points.push(pt);
        state.fwLaySel = { kind: 'point', id: pt.id };
        state.fwLayTool = 'select';
        render();
      } else {
        state.fwLaySel = { kind: 'wall', id: w.id };
        render();
      }
    };

    const moveG = document.getElementById('fwPadMovePreview');
    const moveLine = document.getElementById('fwPadMoveLine');
    const moveStart = document.getElementById('fwPadMoveStart');
    const moveEnd = document.getElementById('fwPadMoveEnd');
    const moveTag = document.getElementById('fwPadMoveTag');
    const moveTxt = document.getElementById('fwPadMoveTxt');
    let holdTimer = null;
    let holdWall = null;
    let holdIsland = false;
    let holdOriginClient = null;
    let holdOriginSvg = null;
    let holdTarget = null;
    let movingWall = null;
    let movingIsland = false;
    let moveOrig = null;
    let moveDelta = { dx: 0, dy: 0 };
    let moveGroupItems = null;
    let draggingPt = null;
    let draggingPtEl = null;
    let draggingPtMoved = false;
    let draggingItem = null;
    let panning = false;
    let panMoved = false;
    let panOriginClient = null;
    let panOriginCam = null;
    let pinchState = null;

    const ensureCam = () => {
      if (!state.fwLayCam) state.fwLayCam = fwLayDefaultCam();
      return state.fwLayCam;
    };
    const applyCamToSvg = () => {
      const c = ensureCam();
      padSvg.setAttribute('viewBox', `${c.x} ${c.y} ${c.w} ${c.h}`);
      padSvg.dataset.vb = `${c.x},${c.y},${c.w},${c.h}`;
    };

    const clearHold = () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    };

    const showMoveGhost = (w, dx, dy) => {
      if (!moveG || !moveLine || !moveStart || !moveEnd || !moveTag || !moveTxt) return;
      const nx1 = w.x1 + dx, ny1 = w.y1 + dy;
      const nx2 = w.x2 + dx, ny2 = w.y2 + dy;
      moveG.style.display = '';
      moveLine.setAttribute('x1', nx1);
      moveLine.setAttribute('y1', ny1);
      moveLine.setAttribute('x2', nx2);
      moveLine.setAttribute('y2', ny2);
      moveStart.setAttribute('cx', nx1);
      moveStart.setAttribute('cy', ny1);
      moveEnd.setAttribute('cx', nx2);
      moveEnd.setAttribute('cy', ny2);
      moveTag.setAttribute('transform', `translate(${(nx1 + nx2) / 2},${(ny1 + ny2) / 2 - 22})`);
      const dist = Math.round(Math.hypot(dx, dy));
      moveTxt.textContent = dist > 0 ? `Δ ${dist} cm` : 'Mover';
    };

    padSvg.addEventListener('contextmenu', (e) => e.preventDefault());

    let usingTouch = false;

    const startAt = (clientX, clientY, targetEl, ev) => {
      const tool = state.fwLayTool || 'select';
      const multiMode = !!state.fwLayMultiMode;
      const svgPt = clientToSvg(clientX, clientY);
      if (tool === 'select') {
        const hitPtEl = targetEl?.closest?.('[data-pad-pt]');
        if (hitPtEl && !multiMode) {
          const ptObj = (rl.points || []).find((x) => x.id === hitPtEl.dataset.padPt);
          if (ptObj) {
            ev.preventDefault();
            activePointerId = 1;
            draggingPt = ptObj;
            draggingPtEl = hitPtEl;
            draggingPtMoved = false;
            holdOriginClient = { x: clientX, y: clientY };
            state.fwLaySel = { kind: 'point', id: ptObj.id };
            return;
          }
        }
        const hitPt = hitPtEl;
        const hitWin = targetEl?.closest?.('[data-pad-win]');
        const hitTower = targetEl?.closest?.('[data-pad-tower]');
        const hitFridge = targetEl?.closest?.('[data-pad-fridge]');
        const hitGap = targetEl?.closest?.('[data-pad-gap]');
        const hitIsland = targetEl?.closest?.('[data-pad-island]');
        if (hitFridge && !multiMode && rl.fridge) {
          ev.preventDefault();
          activePointerId = 1;
          holdOriginClient = { x: clientX, y: clientY };
          draggingItem = {
            kind: 'fridge',
            obj: rl.fridge,
            el: hitFridge,
            origOff: Number(rl.fridge.offsetCm) || 0,
            startSvg: svgPt,
            moved: false,
          };
          state.fwLaySel = { kind: 'fridge' };
          return;
        }
        if (hitTower && !multiMode) {
          const twObj = (rl.towers || []).find((x) => x.id === hitTower.dataset.padTower);
          if (twObj) {
            ev.preventDefault();
            activePointerId = 1;
            holdOriginClient = { x: clientX, y: clientY };
            draggingItem = {
              kind: 'tower',
              obj: twObj,
              el: hitTower,
              origOff: Number(twObj.offsetCm) || 0,
              startSvg: svgPt,
              moved: false,
            };
            state.fwLaySel = { kind: 'tower', id: twObj.id };
            return;
          }
        }
        if (hitGap && !multiMode) {
          const gObj = (rl.gaps || []).find((x) => x.id === hitGap.dataset.padGap);
          if (gObj) {
            ev.preventDefault();
            activePointerId = 1;
            holdOriginClient = { x: clientX, y: clientY };
            draggingItem = {
              kind: 'gap',
              obj: gObj,
              el: hitGap,
              origOff: Number(gObj.offsetCm) || 0,
              startSvg: svgPt,
              moved: false,
            };
            state.fwLaySel = { kind: 'gap', id: gObj.id };
            return;
          }
        }
        if (hitIsland && !multiMode && rl.island) {
          ev.preventDefault();
          activePointerId = 1;
          holdOriginClient = { x: clientX, y: clientY };
          draggingItem = {
            kind: 'island',
            obj: rl.island,
            el: hitIsland,
            origX: Number(rl.island.x) || 150,
            origY: Number(rl.island.y) || 160,
            startSvg: svgPt,
            moved: false,
          };
          state.fwLaySel = { kind: 'island' };
          return;
        }
        if (hitPt || hitWin || hitTower || hitFridge || hitGap || hitIsland) {
          ev.preventDefault();
          handleTapAt(svgPt, targetEl);
          return;
        }
        const near = findNearestWall(svgPt.x, svgPt.y, 42);
        if (near) {
          ev.preventDefault();
          activePointerId = 1;
          holdWall = near.wall;
          holdIsland = false;
          holdOriginClient = { x: clientX, y: clientY };
          holdOriginSvg = svgPt;
          holdTarget = targetEl;
          clearHold();
          holdTimer = setTimeout(() => {
            holdTimer = null;
            if (!holdWall) return;
            movingWall = holdWall;
            moveOrig = { x1: movingWall.x1, y1: movingWall.y1, x2: movingWall.x2, y2: movingWall.y2 };
            moveDelta = { dx: 0, dy: 0 };
            const grp = fwLayFindGroupFor(rl, { kind: 'wall', id: movingWall.id });
            moveGroupItems = grp ? grp.items : null;
            state.fwLaySel = { kind: 'wall', id: movingWall.id };
            padSvg.classList.add('is-moving-wall');
            try { if (navigator.vibrate) navigator.vibrate(18); } catch (_) {}
            showMoveGhost(movingWall, 0, 0);
          }, 220);
          return;
        }
        // Fondo vacío en modo selección -> PAN de la cuadrícula
        ev.preventDefault();
        activePointerId = 1;
        panning = true;
        panMoved = false;
        panOriginClient = { x: clientX, y: clientY };
        panOriginCam = { ...ensureCam() };
        padSvg.classList.add('is-panning');
        return;
      }
      if (tool !== 'wall') {
        ev.preventDefault();
        handleTapAt(svgPt, targetEl);
        return;
      }
      ev.preventDefault();
      drawing = true;
      activePointerId = 1;
      startRaw = svgPt;
      startSnap = snapCoord(svgPt.x, svgPt.y);
      curEnd = { ...startSnap };
    };

    const moveAt = (clientX, clientY, ev) => {
      if (activePointerId == null) return;
      if (draggingPt) {
        const movePx = Math.hypot(clientX - holdOriginClient.x, clientY - holdOriginClient.y);
        if (!draggingPtMoved && movePx > 5) {
          draggingPtMoved = true;
          fwLayPushUndo(f);
        }
        if (!draggingPtMoved) return;
        ev.preventDefault();
        const pw = (rl.walls || []).find((x) => x.id === draggingPt.wallId);
        if (!pw) return;
        const svgPt = clientToSvg(clientX, clientY);
        const { tx, ty } = fwWallDir(pw);
        const { nx, ny } = fwWallNormal(pw);
        const len = fwWallLenCm(pw);
        const proj = Math.max(0, Math.min(len, (svgPt.x - pw.x1) * tx + (svgPt.y - pw.y1) * ty));
        const snappedAlong = Math.round(proj / 5) * 5;
        const fromEnd = draggingPt.anchor === 'end';
        draggingPt.distCm = Math.max(0, Math.min(len, fromEnd ? (len - snappedAlong) : snappedAlong));
        if (draggingPtEl) {
          const stackOff = Number(draggingPtEl.dataset.stackOff) || 18;
          const px = pw.x1 + tx * snappedAlong + nx * stackOff;
          const py = pw.y1 + ty * snappedAlong + ny * stackOff;
          draggingPtEl.setAttribute('transform', `translate(${px},${py})`);
        }
        return;
      }
      if (draggingItem) {
        const movePx = Math.hypot(clientX - holdOriginClient.x, clientY - holdOriginClient.y);
        if (!draggingItem.moved && movePx > 5) {
          draggingItem.moved = true;
          fwLayPushUndo(f);
        }
        if (!draggingItem.moved) return;
        ev.preventDefault();
        const svgPt = clientToSvg(clientX, clientY);
        if (draggingItem.kind === 'island') {
          const nx = Math.round((draggingItem.origX + (svgPt.x - draggingItem.startSvg.x)) / 10) * 10;
          const ny = Math.round((draggingItem.origY + (svgPt.y - draggingItem.startSvg.y)) / 10) * 10;
          const iw = draggingItem.obj.rot ? (Number(draggingItem.obj.depthCm) || 80) : (Number(draggingItem.obj.lengthCm) || 180);
          const ih = draggingItem.obj.rot ? (Number(draggingItem.obj.lengthCm) || 180) : (Number(draggingItem.obj.depthCm) || 80);
          const ix0 = nx - iw / 2, ix1 = nx + iw / 2, iy0 = ny - ih / 2, iy1 = ny + ih / 2;
          const hitsBox = (ax0, ay0, ax1, ay1) => ix0 < ax1 && ix1 > ax0 && iy0 < ay1 && iy1 > ay0;
          const wallRect = (w, off, wCm, dCm) => {
            const { tx, ty } = fwWallDir(w);
            const { nx: wnx, ny: wny } = fwWallNormal(w);
            const p0x = w.x1 + tx * off, p0y = w.y1 + ty * off;
            const p1x = p0x + tx * wCm, p1y = p0y + ty * wCm;
            const p2x = p1x + wnx * dCm, p2y = p1y + wny * dCm;
            const p3x = p0x + wnx * dCm, p3y = p0y + wny * dCm;
            return [Math.min(p0x, p1x, p2x, p3x), Math.min(p0y, p1y, p2y, p3y), Math.max(p0x, p1x, p2x, p3x), Math.max(p0y, p1y, p2y, p3y)];
          };
          let blocked = false;
          if (rl.fridge) {
            const fw = (rl.walls || []).find((w) => w.id === rl.fridge.wallId);
            if (fw && hitsBox(...wallRect(fw, Number(rl.fridge.offsetCm) || 0, Number(rl.fridge.widthCm) || 80, Number(rl.fridge.depthCm) || 70))) blocked = true;
          }
          if (!blocked) {
            for (const tw of (rl.towers || [])) {
              const w = (rl.walls || []).find((x) => x.id === tw.wallId);
              if (w && hitsBox(...wallRect(w, Number(tw.offsetCm) || 0, Number(tw.widthCm) || 60, 62))) { blocked = true; break; }
            }
          }
          if (!blocked) {
            for (const g of (rl.gaps || [])) {
              const w = (rl.walls || []).find((x) => x.id === g.wallId);
              if (w && hitsBox(...wallRect(w, Number(g.offsetCm) || 0, Number(g.widthCm) || 60, 60))) { blocked = true; break; }
            }
          }
          if (!blocked) {
            const dx = nx - draggingItem.origX;
            const dy = ny - draggingItem.origY;
            draggingItem.obj.x = nx;
            draggingItem.obj.y = ny;
            if (draggingItem.el) draggingItem.el.setAttribute('transform', `translate(${dx},${dy})`);
          }
        } else {
          const pw = (rl.walls || []).find((x) => x.id === draggingItem.obj.wallId);
          if (!pw) return;
          const { tx, ty } = fwWallDir(pw);
          const len = fwWallLenCm(pw);
          const wItem = draggingItem.kind === 'fridge'
            ? Math.max(55, Math.min(len, Number(draggingItem.obj.widthCm) || 80))
            : draggingItem.kind === 'gap'
              ? Math.max(20, Math.min(len, Number(draggingItem.obj.widthCm) || 60))
              : Math.max(45, Math.min(len, Number(draggingItem.obj.widthCm) || 60));
          const dProj = (svgPt.x - draggingItem.startSvg.x) * tx + (svgPt.y - draggingItem.startSvg.y) * ty;
          const maxOff = Math.max(0, len - wItem);
          const desired = Math.max(0, Math.min(maxOff, Math.round((draggingItem.origOff + dProj) / 5) * 5));
          const obs = [];
          const skipId = draggingItem.obj.id;
          if (rl.fridge && rl.fridge.wallId === pw.id && draggingItem.kind !== 'fridge') {
            const o = Number(rl.fridge.offsetCm) || 0;
            obs.push({ s0: o, s1: o + (Number(rl.fridge.widthCm) || 80) });
          }
          (rl.towers || []).forEach((tw) => {
            if (tw.wallId !== pw.id || (draggingItem.kind === 'tower' && tw.id === skipId)) return;
            const o = Number(tw.offsetCm) || 0;
            obs.push({ s0: o, s1: o + (Number(tw.widthCm) || 60) });
          });
          (rl.gaps || []).forEach((g) => {
            if (g.wallId !== pw.id || (draggingItem.kind === 'gap' && g.id === skipId)) return;
            const o = Number(g.offsetCm) || 0;
            obs.push({ s0: o, s1: o + (Number(g.widthCm) || 60) });
          });
          const fits = (c) => c >= 0 && c <= maxOff && !obs.some((o) => c < o.s1 && c + wItem > o.s0);
          let newOff = fits(desired) ? desired : null;
          if (newOff == null) {
            let bestDist = Infinity;
            obs.forEach((o) => {
              [o.s0 - wItem, o.s1].forEach((c) => {
                if (fits(c)) {
                  const dist = Math.abs(c - desired);
                  if (dist < bestDist) { bestDist = dist; newOff = c; }
                }
              });
            });
          }
          if (newOff == null) newOff = Number(draggingItem.obj.offsetCm) || 0;
          draggingItem.obj.offsetCm = newOff;
          const deltaAlong = newOff - draggingItem.origOff;
          if (draggingItem.el) draggingItem.el.setAttribute('transform', `translate(${tx * deltaAlong},${ty * deltaAlong})`);
        }
        return;
      }
      if (panning && panOriginCam && panOriginClient) {
        ev.preventDefault();
        const rawMove = Math.hypot(clientX - panOriginClient.x, clientY - panOriginClient.y);
        if (rawMove > 6) panMoved = true;
        const r = padSvg.getBoundingClientRect();
        const scale = Math.max(panOriginCam.w / Math.max(1, r.width), panOriginCam.h / Math.max(1, r.height));
        const dx = (clientX - panOriginClient.x) * scale;
        const dy = (clientY - panOriginClient.y) * scale;
        state.fwLayCam = {
          x: panOriginCam.x - dx,
          y: panOriginCam.y - dy,
          w: panOriginCam.w,
          h: panOriginCam.h,
        };
        applyCamToSvg();
        return;
      }
      if (holdTimer && holdOriginClient) {
        if (Math.hypot(clientX - holdOriginClient.x, clientY - holdOriginClient.y) > 16) {
          clearHold();
        }
      }
      if (movingWall || movingIsland) {
        ev.preventDefault();
        const pt = clientToSvg(clientX, clientY);
        const rawDx = pt.x - holdOriginSvg.x;
        const rawDy = pt.y - holdOriginSvg.y;
        moveDelta = {
          dx: Math.round(rawDx / 20) * 20,
          dy: Math.round(rawDy / 20) * 20,
        };
        if (movingWall) {
          showMoveGhost({ x1: moveOrig.x1, y1: moveOrig.y1, x2: moveOrig.x2, y2: moveOrig.y2 }, moveDelta.dx, moveDelta.dy);
        } else if (movingIsland && rl.island) {
          const half = (rl.island.rot ? (Number(rl.island.depthCm) || 80) : (Number(rl.island.lengthCm) || 180)) / 2;
          showMoveGhost({ x1: moveOrig.x - half, y1: moveOrig.y, x2: moveOrig.x + half, y2: moveOrig.y }, moveDelta.dx, moveDelta.dy);
        }
        return;
      }
      if (!drawing) return;
      ev.preventDefault();
      const pt = clientToSvg(clientX, clientY);
      const dx = pt.x - startSnap.x;
      const dy = pt.y - startSnap.y;
      if (Math.hypot(dx, dy) < 18) {
        curEnd = { ...startSnap };
        if (prevG) prevG.style.display = 'none';
        return;
      }
      let ex = startSnap.x;
      let ey = startSnap.y;
      if (Math.abs(dx) >= Math.abs(dy)) {
        const snapped = snapCoord(pt.x, startSnap.y);
        ex = snapped.x;
        ey = startSnap.y;
      } else {
        const snapped = snapCoord(startSnap.x, pt.y);
        ex = startSnap.x;
        ey = snapped.y;
      }
      curEnd = { x: ex, y: ey };
      const len = Math.round(Math.hypot(ex - startSnap.x, ey - startSnap.y));
      if (prevG && prevLine && prevStart && prevEnd && prevTag && prevTxt) {
        prevG.style.display = '';
        prevLine.setAttribute('x1', startSnap.x);
        prevLine.setAttribute('y1', startSnap.y);
        prevLine.setAttribute('x2', ex);
        prevLine.setAttribute('y2', ey);
        prevStart.setAttribute('cx', startSnap.x);
        prevStart.setAttribute('cy', startSnap.y);
        prevEnd.setAttribute('cx', ex);
        prevEnd.setAttribute('cy', ey);
        const mx = (startSnap.x + ex) / 2;
        const my = (startSnap.y + ey) / 2 - 22;
        prevTag.setAttribute('transform', `translate(${mx},${my})`);
        prevTxt.textContent = `${len} cm`;
      }
    };

    const applyMoveDelta = (dx, dy) => {
      if (dx === 0 && dy === 0) return;
      fwLayPushUndo(f);
      if (moveGroupItems && moveGroupItems.length > 1) {
        const moved = new Set();
        moveGroupItems.forEach((it) => {
          const k = fwLayItemKey(it);
          if (moved.has(k)) return;
          moved.add(k);
          if (it.kind === 'wall') {
            const w = (rl.walls || []).find((x) => x.id === it.id);
            if (w) { w.x1 += dx; w.y1 += dy; w.x2 += dx; w.y2 += dy; }
          } else if (it.kind === 'island' && rl.island) {
            rl.island.x += dx; rl.island.y += dy;
          }
        });
      } else if (movingIsland && rl.island) {
        rl.island.x = moveOrig.x + dx;
        rl.island.y = moveOrig.y + dy;
      } else if (movingWall) {
        movingWall.x1 = moveOrig.x1 + dx;
        movingWall.y1 = moveOrig.y1 + dy;
        movingWall.x2 = moveOrig.x2 + dx;
        movingWall.y2 = moveOrig.y2 + dy;
      }
      fwSyncFromRoomLayout(f);
    };

    const endAt = (targetEl) => {
      if (activePointerId == null && !drawing && !movingWall && !movingIsland && !holdTimer && !panning && !draggingPt && !draggingItem) return;
      if (draggingItem) {
        const wasMoved = draggingItem.moved;
        draggingItem = null;
        holdOriginClient = null;
        activePointerId = null;
        if (wasMoved) fwSyncFromRoomLayout(f);
        render();
        return;
      }
      if (draggingPt) {
        draggingPt = null;
        draggingPtEl = null;
        draggingPtMoved = false;
        holdOriginClient = null;
        activePointerId = null;
        render();
        return;
      }
      if (panning) {
        const wasTap = !panMoved;
        panning = false;
        panMoved = false;
        panOriginClient = null;
        panOriginCam = null;
        activePointerId = null;
        padSvg.classList.remove('is-panning');
        if (wasTap && state.fwLaySel) {
          state.fwLaySel = null;
          render();
        }
        return;
      }
      if (holdTimer) {
        clearHold();
        const tapSvg = holdOriginSvg;
        const tapTarget = holdTarget;
        holdWall = null;
        holdIsland = false;
        holdOriginClient = null;
        holdOriginSvg = null;
        holdTarget = null;
        activePointerId = null;
        if (tapSvg) handleTapAt(tapSvg, tapTarget);
        return;
      }
      if (movingIsland || movingWall) {
        const d = moveDelta;
        applyMoveDelta(d.dx, d.dy);
        movingIsland = false;
        movingWall = null;
        holdIsland = false;
        holdWall = null;
        moveGroupItems = null;
        holdOriginClient = null;
        holdOriginSvg = null;
        holdTarget = null;
        padSvg.classList.remove('is-moving-wall');
        if (moveG) moveG.style.display = 'none';
        activePointerId = null;
        render();
        return;
      }
      if (!drawing) {
        activePointerId = null;
        return;
      }
      drawing = false;
      if (prevG) prevG.style.display = 'none';
      const len = curEnd && startSnap ? Math.round(Math.hypot(curEnd.x - startSnap.x, curEnd.y - startSnap.y)) : 0;
      if (len >= 40) {
        fwLayPushUndo(f);
        const idx = (rl.walls || []).length + 1;
        const newW = {
          id: fwLayoutUid('w'),
          label: `Pared ${idx}`,
          x1: startSnap.x,
          y1: startSnap.y,
          x2: curEnd.x,
          y2: curEnd.y,
          hasFurniture: false,
          hasUpper: false,
          side: 1,
        };
        newW.side = fwInferWallSide(rl.walls, newW);
        rl.walls.push(newW);
        state.fwLaySel = { kind: 'wall', id: newW.id };
        // MODO PAREDES CONTINUO: permanece en 'wall' para dibujar varias seguidas
        fwSyncFromRoomLayout(f);
        render();
      } else if (startRaw) {
        handleTapAt(startRaw, targetEl);
      }
      activePointerId = null;
    };

    padSvg.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        usingTouch = true;
        clearHold();
        panning = false;
        drawing = false;
        draggingPt = null;
        const [t0, t1] = [e.touches[0], e.touches[1]];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
        pinchState = { dist, cam: { ...ensureCam() } };
        return;
      }
      if (e.touches.length !== 1) return;
      usingTouch = true;
      const t0 = e.touches[0];
      startAt(t0.clientX, t0.clientY, e.target, e);
    }, { passive: false });
    padSvg.addEventListener('touchmove', (e) => {
      if (!usingTouch) return;
      if (e.touches.length === 2 && pinchState) {
        e.preventDefault();
        const [t0, t1] = [e.touches[0], e.touches[1]];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
        const factor = Math.max(0.35, Math.min(3.5, pinchState.dist / dist));
        const nw = Math.max(180, Math.min(1800, pinchState.cam.w * factor));
        const nh = nw * (pinchState.cam.h / pinchState.cam.w);
        const cx = pinchState.cam.x + pinchState.cam.w / 2;
        const cy = pinchState.cam.y + pinchState.cam.h / 2;
        state.fwLayCam = { x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh };
        applyCamToSvg();
        return;
      }
      if (!e.touches.length) return;
      const t0 = e.touches[0];
      moveAt(t0.clientX, t0.clientY, e);
    }, { passive: false });
    padSvg.addEventListener('touchend', (e) => {
      if (!usingTouch) return;
      if (pinchState && e.touches.length < 2) {
        pinchState = null;
        return;
      }
      endAt(e.target);
      setTimeout(() => { usingTouch = false; }, 350);
    }, { passive: false });
    padSvg.addEventListener('touchcancel', () => {
      if (!usingTouch) return;
      pinchState = null;
      endAt(null);
      usingTouch = false;
    });

    padSvg.addEventListener('mousedown', (e) => {
      if (usingTouch || e.button !== 0) return;
      startAt(e.clientX, e.clientY, e.target, e);
    });
    padSvg.addEventListener('mousemove', (e) => {
      if (usingTouch) return;
      moveAt(e.clientX, e.clientY, e);
    });
    padSvg.addEventListener('mouseup', (e) => {
      if (usingTouch) return;
      endAt(e.target);
    });
    padSvg.addEventListener('mouseleave', () => {
      if (usingTouch || activePointerId == null) return;
      endAt(null);
    });
    padSvg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const c = ensureCam();
      const factor = e.deltaY > 0 ? 1.1 : 0.9;
      const nw = Math.max(180, Math.min(1800, c.w * factor));
      const nh = nw * (c.h / c.w);
      const cx = c.x + c.w / 2;
      const cy = c.y + c.h / 2;
      state.fwLayCam = { x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh };
      applyCamToSvg();
    }, { passive: false });
  }

  // Carrusel deslizable de herramientas (Ambiente ↔ Módulos, 2 filas cada uno)
  const toolDeck = document.getElementById('fwPadToolDeck');
  if (toolDeck) {
    const syncTabs = (pg) => {
      const p = pg === 1 ? 1 : 0;
      state.fwLayToolPage = p;
      toolDeck.dataset.page = String(p);
      document.querySelectorAll('.fw-pad-tool-tab').forEach((b) => {
        const on = Number(b.dataset.page) === p;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      document.querySelectorAll('.fw-pad-tool-dot').forEach((d, idx) => {
        d.classList.toggle('active', idx === p);
      });
    };
    const initPage = (state.fwLayToolPage || 0) === 1 ? 1 : 0;
    if (initPage === 1) {
      requestAnimationFrame(() => {
        toolDeck.scrollLeft = toolDeck.clientWidth;
      });
    }
    let rafId = 0;
    toolDeck.addEventListener('scroll', () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const w = toolDeck.clientWidth || 1;
        const pg = Math.round(toolDeck.scrollLeft / w) >= 1 ? 1 : 0;
        if (pg !== (state.fwLayToolPage || 0)) syncTabs(pg);
      });
    }, { passive: true });
  }

  // Slider de ancho para espacio libre (Libre)
  document.querySelectorAll('[data-lay-range="gapW"]').forEach((rng) => {
    rng.addEventListener('input', (e) => {
      const val = Math.round(Number(e.target.value) || 60);
      const lbl = document.getElementById('fwGapVal');
      if (lbl) lbl.textContent = `${val} cm`;
      const f = state.fwDraft;
      const g = f?.roomLayout?.gaps?.find((x) => x.id === rng.dataset.id);
      if (g) {
        const gw = f.roomLayout.walls.find((x) => x.id === g.wallId);
        const wLen = gw ? fwWallLenCm(gw) : 300;
        g.widthCm = Math.max(20, Math.min(wLen, val));
        g.offsetCm = Math.max(0, Math.min(Math.max(0, wLen - g.widthCm), Number(g.offsetCm) || 0));
      }
    });
    rng.addEventListener('change', (e) => {
      const f = state.fwDraft;
      const g = f?.roomLayout?.gaps?.find((x) => x.id === rng.dataset.id);
      if (g) {
        const gw = f.roomLayout.walls.find((x) => x.id === g.wallId);
        const wLen = gw ? fwWallLenCm(gw) : 300;
        fwLayPushUndo(f);
        g.widthCm = Math.max(20, Math.min(wLen, Math.round(Number(e.target.value) || 60)));
        g.offsetCm = Math.max(0, Math.min(Math.max(0, wLen - g.widthCm), Number(g.offsetCm) || 0));
        fwSyncFromRoomLayout(f);
        render();
      }
    });
  });

  // Slider de altura para muebles base (por defecto 90 cm)
  document.querySelectorAll('[data-lay-range="baseH"]').forEach((rng) => {
    rng.addEventListener('input', (e) => {
      const val = Math.max(75, Math.min(105, Math.round(Number(e.target.value) || 90)));
      const lbl1 = document.getElementById('fwBaseHVal');
      if (lbl1) lbl1.textContent = `${val} cm`;
      const lbl2 = document.getElementById('fwBaseHValStep');
      if (lbl2) lbl2.textContent = `${val} cm`;
      if (state.fwDraft?.base) state.fwDraft.base.alturaCm = val;
    });
    rng.addEventListener('change', (e) => {
      const val = Math.max(75, Math.min(105, Math.round(Number(e.target.value) || 90)));
      if (state.fwDraft?.base) {
        state.fwDraft.base.alturaCm = val;
        render();
      }
    });
  });

  // Slider de altura sobre el piso para muebles aéreos (por defecto 150 cm)
  document.querySelectorAll('[data-lay-range="upperH"]').forEach((rng) => {
    rng.addEventListener('input', (e) => {
      const val = Math.max(110, Math.min(190, Math.round(Number(e.target.value) || 150)));
      const lbl1 = document.getElementById('fwUpperHVal');
      if (lbl1) lbl1.textContent = `${val} cm`;
      const lbl2 = document.getElementById('fwUpperHValStep');
      if (lbl2) lbl2.textContent = `${val} cm`;
      if (state.fwDraft?.aereos) state.fwDraft.aereos.alturaPisoCm = val;
    });
    rng.addEventListener('change', (e) => {
      const val = Math.max(110, Math.min(190, Math.round(Number(e.target.value) || 150)));
      if (state.fwDraft?.aereos) {
        state.fwDraft.aereos.alturaPisoCm = val;
        render();
      }
    });
  });

  // Inputs numéricos del inspector del cuaderno de Layout (medida pared, refri, espacio libre, isla, agua/luz/gas)
  document.querySelectorAll('[data-lay-input]').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (!rl) return;
      const kind = inp.dataset.layInput;
      const id = inp.dataset.id;
      const val = Math.round(Number(e.target.value) || 0);
      let changed = false;
      if (kind === 'ceilingH' && rl) {
        rl.ceilingCm = Math.max(180, Math.min(400, val || 240));
        changed = true;
      } else if (kind === 'baseH' && f.base) {
        f.base.alturaCm = Math.max(75, Math.min(105, val || 90));
        changed = true;
      } else if (kind === 'baseD' && f.base) {
        f.base.fondoCm = Math.max(35, Math.min(90, val || 60));
        changed = true;
      } else if (kind === 'upperH' && f.aereos) {
        f.aereos.alturaPisoCm = Math.max(110, Math.min(190, val || 150));
        changed = true;
      } else if (kind === 'gapW') {
        const g = (rl.gaps || []).find((x) => x.id === id);
        if (g) {
          fwLayPushUndo(f);
          const gw = rl.walls.find((x) => x.id === g.wallId);
          const wLen = gw ? fwWallLenCm(gw) : 300;
          g.widthCm = Math.max(20, Math.min(wLen, val || 60));
          g.offsetCm = Math.max(0, Math.min(Math.max(0, wLen - g.widthCm), Number(g.offsetCm) || 0));
          fwSyncFromRoomLayout(f);
          changed = true;
        }
      } else if (kind === 'towerW') {
        const tw = (rl.towers || []).find((x) => x.id === id);
        if (tw) {
          fwLayPushUndo(f);
          const twWall = rl.walls.find((x) => x.id === tw.wallId);
          const wLen = twWall ? fwWallLenCm(twWall) : 300;
          tw.widthCm = Math.max(40, Math.min(Math.min(120, wLen), val || 63));
          tw.offsetCm = Math.max(0, Math.min(Math.max(0, wLen - tw.widthCm), Number(tw.offsetCm) || 0));
          fwSyncFromRoomLayout(f);
          changed = true;
        }
      } else if (kind === 'wallLen') {
        fwLayPushUndo(f);
        fwResizeLayoutWall(f, id, val);
        changed = true;
      } else if (kind === 'winOff') {
        const win = (rl.windows || []).find((x) => x.id === id);
        if (win) {
          fwLayPushUndo(f);
          const ww = rl.walls.find((x) => x.id === win.wallId);
          const wLen = ww ? fwWallLenCm(ww) : 300;
          const maxOff = Math.max(0, wLen - (Number(win.widthCm) || 120));
          win.offsetCm = Math.max(0, Math.min(maxOff, val));
          changed = true;
        }
      } else if (kind === 'towerOff') {
        const tw = (rl.towers || []).find((x) => x.id === id);
        if (tw) {
          fwLayPushUndo(f);
          const twWall = rl.walls.find((x) => x.id === tw.wallId);
          const wLen = twWall ? fwWallLenCm(twWall) : 300;
          const maxOff = Math.max(0, wLen - (Number(tw.widthCm) || 60));
          tw.offsetCm = Math.max(0, Math.min(maxOff, val));
          fwSyncFromRoomLayout(f);
          changed = true;
        }
      } else if (kind === 'winW' || kind === 'winH' || kind === 'winSill') {
        const win = (rl.windows || []).find((x) => x.id === id);
        if (win) {
          fwLayPushUndo(f);
          const ww = rl.walls.find((x) => x.id === win.wallId);
          const wLen = ww ? fwWallLenCm(ww) : 300;
          if (kind === 'winW') {
            win.widthCm = Math.max(40, Math.min(wLen, val));
            win.offsetCm = Math.max(0, Math.min(wLen - win.widthCm, Number(win.offsetCm) || 0));
          } else if (kind === 'winH') {
            win.heightCm = Math.max(30, Math.min(230, val));
          } else {
            win.sillCm = Math.max(10, Math.min(210, val));
          }
          changed = true;
        }
      } else if ((kind === 'fridgeW' || kind === 'fridgeH' || kind === 'fridgeD') && rl.fridge) {
        fwLayPushUndo(f);
        const fw = rl.walls.find((x) => x.id === rl.fridge.wallId);
        const wLen = fw ? fwWallLenCm(fw) : 300;
        if (kind === 'fridgeW') {
          rl.fridge.widthCm = Math.max(55, Math.min(wLen, val));
          rl.fridge.offsetCm = Math.max(0, Math.min(wLen - rl.fridge.widthCm, Number(rl.fridge.offsetCm) || 0));
        } else if (kind === 'fridgeH') {
          rl.fridge.heightCm = Math.max(120, Math.min(230, val));
        } else {
          rl.fridge.depthCm = Math.max(50, Math.min(95, val));
        }
        fwSyncFromRoomLayout(f);
        changed = true;
      } else if (kind === 'fridgeOff' && rl.fridge) {
        fwLayPushUndo(f);
        const fw = rl.walls.find((x) => x.id === rl.fridge.wallId);
        const wLen = fw ? fwWallLenCm(fw) : 300;
        const maxOff = Math.max(0, wLen - (Number(rl.fridge.widthCm) || 80));
        rl.fridge.offsetCm = Math.max(0, Math.min(maxOff, val));
        fwSyncFromRoomLayout(f);
        changed = true;
      } else if (kind === 'gapOff') {
        const g = (rl.gaps || []).find((x) => x.id === id);
        if (g) {
          fwLayPushUndo(f);
          const gw = rl.walls.find((x) => x.id === g.wallId);
          const wLen = gw ? fwWallLenCm(gw) : 300;
          const maxOff = Math.max(0, wLen - (Number(g.widthCm) || 60));
          g.offsetCm = Math.max(0, Math.min(maxOff, val));
          fwSyncFromRoomLayout(f);
          changed = true;
        }
      } else if (kind === 'islandLen' && rl.island) {
        fwLayPushUndo(f);
        rl.island.lengthCm = Math.max(80, Math.min(420, val));
        fwSyncFromRoomLayout(f);
        changed = true;
      } else if (kind === 'ptDist' || kind === 'ptHeight') {
        const pt = (rl.points || []).find((x) => x.id === id);
        if (!pt) return;
        fwLayPushUndo(f);
        if (kind === 'ptDist') {
          const pw = rl.walls.find((x) => x.id === pt.wallId);
          const maxD = pw ? fwWallLenCm(pw) : 900;
          pt.distCm = Math.max(0, Math.min(maxD, val));
        } else {
          pt.heightCm = Math.max(10, Math.min(240, val));
        }
        changed = true;
      }
      if (changed) setTimeout(() => render(), 0);
    });
  });

  // Deslizar izquierda/derecha entre pantallas del wizard (excluye cinta métrica, compositor modular, cuaderno layout e inputs)
  const stage = document.getElementById('fwStage');
  if (stage && state.fwDraft) {
    let sx = 0, sy = 0, active = false;
    stage.addEventListener('touchstart', (e) => {
      if (e.target.closest('input, textarea, select, .fw-step-rail, .fw-ruler, .fw-mod-composer, .fw-pad-wrap')) { active = false; return; }
      const t = e.touches[0];
      sx = t.clientX; sy = t.clientY; active = true;
    }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      if (!active || state.fwBreakdownOpen || state.fwEditBlock || state.fwMatPicker) return;
      active = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        const steps = fichaWizardSteps(state.fwDraft);
        if (dx < 0 && state.fwStep < steps.length - 1) {
          state.fwStepDir = 'next';
          state.fwStep++;
          render();
        } else if (dx > 0 && state.fwStep > 0) {
          state.fwStepDir = 'prev';
          state.fwStep--;
          render();
        }
      }
    }, { passive: true });
  }

  // Arrastrar barra de precio hacia abajo para desplegar desglose
  const bar = document.getElementById('fwPriceBar');
  if (bar) {
    let py = 0, dragging = false;
    bar.addEventListener('touchstart', (e) => { py = e.touches[0].clientY; dragging = true; }, { passive: true });
    bar.addEventListener('touchend', (e) => {
      if (!dragging) return;
      dragging = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dy = t.clientY - py;
      if (dy > 24 && !state.fwBreakdownOpen) {
        state.fwBreakdownOpen = true;
        render();
      } else if (dy < -24 && state.fwBreakdownOpen) {
        state.fwBreakdownOpen = false;
        render();
      }
    }, { passive: true });
  }

  // Arrastrar desglose hacia arriba para cerrarlo
  const drawer = document.getElementById('fwBreakdownDrawer');
  if (drawer) {
    let py = 0, dragging = false;
    drawer.addEventListener('touchstart', (e) => {
      if (e.target.closest('.fw-bd-scroll') && e.target.closest('.fw-bd-scroll').scrollTop > 0) return;
      py = e.touches[0].clientY; dragging = true;
    }, { passive: true });
    drawer.addEventListener('touchend', (e) => {
      if (!dragging) return;
      dragging = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (t && t.clientY - py < -36) {
        state.fwBreakdownOpen = false;
        render();
      }
    }, { passive: true });
  }

  // Buscador del catálogo visual (modal)
  const fwSearch = document.getElementById('fwMatSearch');
  if (fwSearch) {
    fwSearch.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      document.querySelectorAll('#fwMatGrid .mat-pick-row, #fwMatGrid .mat-card').forEach((card) => {
        card.style.display = !q || (card.dataset.name || '').includes(q) ? '' : 'none';
      });
    });
  }
  // Buscador en Ajustes -> Catálogo de materiales
  const catSearch = document.getElementById('matCatalogSearch');
  if (catSearch) {
    catSearch.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      document.querySelectorAll('#matCatalogGrid .mat-card').forEach((card) => {
        card.style.display = !q || (card.dataset.name || '').includes(q) ? '' : 'none';
      });
    });
  }
  // Deslizar izquierda/derecha entre categorías en Catálogo de materiales
  const matScroll = document.getElementById('matCatalogScroll');
  if (matScroll) {
    let sx = 0, sy = 0, active = false;
    matScroll.addEventListener('touchstart', (e) => {
      if (e.target.closest('input, textarea, select')) { active = false; return; }
      const t = e.touches[0];
      sx = t.clientX; sy = t.clientY; active = true;
    }, { passive: true });
    matScroll.addEventListener('touchend', (e) => {
      if (!active) return;
      active = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        const tabs = ['melaminas', 'cubiertas', 'accesorios'];
        const cur = tabs.indexOf(state.matTab);
        const i = cur >= 0 ? cur : 0;
        if (dx < 0 && i < tabs.length - 1) { state.matTab = tabs[i + 1]; render(); }
        else if (dx > 0 && i > 0) { state.matTab = tabs[i - 1]; render(); }
      }
    }, { passive: true });
  }
}

/* ---------- Despachador de acciones fw* y mat* ---------- */
async function handleFichaWizardAct(act, el, id) {
  if (act.startsWith('matTab:')) {
    const t = act.slice(7);
    state.matTab = (t === 'cubiertas' || t === 'accesorios') ? t : 'melaminas';
    render();
    return true;
  }
  switch (act) {
    case 'openMaterials':
      ensureMaterialPhotosSigned().then(() => { if (route().screen === 'materials') render(); }).catch(() => {});
      go('materials');
      return true;
    case 'openTariffs':
      go('tariffs');
      return true;
    case 'saveTariffs':
      await saveTariffForm();
      return true;
    case 'resetTariffs':
      await resetTariffDefaults();
      return true;
    case 'matNew':
      state.matTarget = { catKey: (state.matTab === 'cubiertas' || state.matTab === 'accesorios') ? state.matTab : 'melaminas', id: null };
      state.matDraftPhoto = null;
      state.createDraft = {};
      state.sheet = 'material-form';
      render();
      return true;
    case 'matNewQuick':
      state.matTarget = { catKey: el.dataset.cat || 'melaminas', id: null };
      state.matDraftPhoto = null;
      state.createDraft = {};
      state.sheet = 'material-form';
      render();
      return true;
    case 'matEdit':
      state.matTarget = { catKey: el.dataset.cat || state.matTab, id };
      state.matDraftPhoto = null;
      state.createDraft = {};
      state.sheet = 'material-form';
      render();
      return true;
    case 'matDeleteAsk': {
      const catKey = el.dataset.cat || state.matTab;
      const m = (MATERIALS_CATALOG[catKey] || []).find((x) => x.id === id);
      openDelete('material', { id, catKey, name: m ? m.name : 'Material' });
      return true;
    }
    case 'matSave':
      await saveMaterialForm();
      return true;
    case 'matBulkUpload':
      document.getElementById('matBulkInput')?.click();
      return true;

    case 'fwNewStart': {
      const pid = el.dataset.kid || route().kid || currentProjectId();
      const proj = findProject(pid);
      if (!proj) return true;
      ensureMaterialPhotosSigned().catch(() => {});
      state.fwPid = proj.id;
      state.fwDraft = createDefaultFicha('cocina', proj);
      state.fwStep = 0;
      state.fwStepDir = '';
      state.fwBreakdownOpen = false;
      state.fwEditBlock = null;
      state.fwMatPicker = null;
      state.fwModAddRow = null;
      state.fwLaySel = null;
      state.fwLayTool = 'select';
      state.fwLayFull = false;
      state.fwLayCam = null;
      state.fwLayUndo = [];
      state.fwLayMulti = [];
      state.fwLayMultiMode = false;
      go('ficha-wizard', { kid: proj.id, id: state.fwDraft.id });
      return true;
    }
    case 'fwOpenEdit': {
      const pid = el.dataset.kid || route().kid || currentProjectId();
      const list = FICHAS_BY_PROJECT[pid] || [];
      const found = list.find((x) => x.id === id);
      if (!found) return true;
      ensureMaterialPhotosSigned().catch(() => {});
      state.fwPid = pid;
      state.fwDraft = cloneFicha(found);
      state.fwStep = 0;
      state.fwStepDir = '';
      state.fwBreakdownOpen = false;
      state.fwEditBlock = null;
      state.fwMatPicker = null;
      state.fwModAddRow = null;
      state.fwLaySel = null;
      state.fwLayTool = 'select';
      state.fwLayFull = false;
      state.fwLayCam = null;
      state.fwLayUndo = [];
      state.fwLayMulti = [];
      state.fwLayMultiMode = false;
      go('ficha-wizard', { kid: pid, id: found.id });
      return true;
    }
    case 'fwOpenDoc': {
      const pid = el.dataset.kid || route().kid || currentProjectId();
      ensureMaterialPhotosSigned().catch(() => {});
      state.fichaDocTarget = { pid, fid: id };
      go('ficha-doc', { kid: pid, id });
      return true;
    }
    case 'fwDeleteAsk': {
      const pid = el.dataset.kid || route().kid || currentProjectId();
      const f = (FICHAS_BY_PROJECT[pid] || []).find((x) => x.id === id);
      openDelete('ficha', { id, pid, name: f ? f.nombre : 'Ficha técnica' });
      return true;
    }
    case 'fwDuplicateFicha': {
      const pid = el.dataset.kid || route().kid || currentProjectId();
      const list = (FICHAS_BY_PROJECT[pid] || []).slice();
      const src = list.find((x) => x.id === id);
      if (!src) return true;
      const copy = cloneFicha(src);
      copy.id = newId();
      copy.nombre = `${src.nombre || FW_TIPO_LABEL[src.tipo] || 'Ficha'} (copia)`;
      copy.linkedQuoteId = null;
      copy.updatedAt = new Date().toISOString();
      list.unshift(copy);
      try {
        await saveProjectFichas(pid, list);
        render();
        toast('Ficha duplicada');
      } catch (e) {
        toastErr(e.message || 'No se pudo duplicar la ficha');
      }
      return true;
    }
    case 'fwCreateQuote': {
      const pid = el.dataset.kid || route().kid || currentProjectId();
      await fwCreateOrUpdateQuote(pid, id);
      return true;
    }

    case 'fwPrevOrExit':
      if (state.fwStep > 0) { state.fwStepDir = 'prev'; state.fwStep--; render(); }
      else {
        state.fwDraft = null; state.fw3dFull = false; state.fwBreakdownOpen = false; state.fwEditBlock = null; state.fwMatPicker = null; state.fwModAddRow = null; state.fwLaySel = null; state.fwLayTool = 'select'; state.fwLayFull = false;
        if (window.Qbo3D) window.Qbo3D.pause();
        back();
      }
      return true;
    case 'fwClose':
      state.fwDraft = null; state.fw3dFull = false; state.fwBreakdownOpen = false; state.fwEditBlock = null; state.fwMatPicker = null; state.fwModAddRow = null; state.fwLaySel = null; state.fwLayTool = 'select'; state.fwLayFull = false;
      if (window.Qbo3D) window.Qbo3D.pause();
      back();
      return true;
    case 'fw3dToggle':
      state.fw3dOpen = state.fw3dOpen === false ? true : false;
      render();
      return true;
    case 'fw3dOpenFull':
      state.fw3dFull = true;
      render();
      return true;
    case 'fw3dCloseFull':
      state.fw3dFull = false;
      render();
      return true;
    case 'fw3dView':
      if (window.Qbo3D) window.Qbo3D.setView(el.dataset.view || 'iso');
      return true;
    case 'fwNextStep': {
      const steps = fichaWizardSteps(state.fwDraft);
      if (state.fwStep < steps.length - 1) { state.fwStepDir = 'next'; state.fwStep++; render(); }
      return true;
    }
    case 'fwJumpStep': {
      const s = parseInt(el.dataset.step, 10);
      if (!isNaN(s)) {
        state.fwStepDir = s > state.fwStep ? 'next' : (s < state.fwStep ? 'prev' : '');
        state.fwStep = s;
        state.fwBreakdownOpen = false;
        render();
      }
      return true;
    }
    case 'fwJumpFromBlock': {
      const s = parseInt(el.dataset.step, 10);
      state.fwEditBlock = null;
      state.fwBreakdownOpen = false;
      if (!isNaN(s)) {
        state.fwStepDir = s > state.fwStep ? 'next' : (s < state.fwStep ? 'prev' : '');
        state.fwStep = s;
      }
      render();
      return true;
    }
    case 'fwToggleBreakdown':
      state.fwBreakdownOpen = !state.fwBreakdownOpen;
      render();
      return true;
    case 'fwCloseBreakdown':
      state.fwBreakdownOpen = false;
      render();
      return true;
    case 'fwEditBlock':
      state.fwEditBlock = el.dataset.block || null;
      render();
      return true;
    case 'fwCloseEditBlock':
      state.fwEditBlock = null;
      render();
      return true;
    case 'fwApplyOverride': {
      const bKey = el.dataset.block;
      const raw = document.getElementById('fwOvInput')?.value;
      if (bKey && state.fwDraft) {
        const clean = String(raw || '').replace(/[^0-9]/g, '');
        if (!state.fwDraft.priceOverrides) state.fwDraft.priceOverrides = {};
        if (clean === '') delete state.fwDraft.priceOverrides[bKey];
        else state.fwDraft.priceOverrides[bKey] = parseInt(clean, 10);
        render();
        toast('Precio ajustado');
      }
      return true;
    }
    case 'fwResetOverride': {
      const bKey = el.dataset.block;
      if (bKey && state.fwDraft?.priceOverrides) {
        delete state.fwDraft.priceOverrides[bKey];
        render();
        toast('Precio restablecido');
      }
      return true;
    }
    case 'fwRemoveBlockItem': {
      const path = el.dataset.path;
      const kind = el.dataset.kind;
      if (state.fwDraft && path) {
        fwSetByPath(state.fwDraft, path, kind === 'qty' ? 0 : false);
        state.fwEditBlock = null;
        render();
        toast('Ítem quitado');
      }
      return true;
    }

    case 'fwSet': {
      const path = el.dataset.path;
      const rawVal = el.dataset.val;
      if (!state.fwDraft || !path) return true;
      if (path === '__switchTipo') {
        const keepId = state.fwDraft.id;
        const keepQuote = state.fwDraft.linkedQuoteId;
        const proj = findProject(state.fwPid);
        const fresh = createDefaultFicha(rawVal, proj);
        fresh.id = keepId;
        fresh.linkedQuoteId = keepQuote;
        state.fwDraft = fresh;
        state.fwStep = 0;
        render();
        return true;
      }
      const numVal = Number(rawVal);
      const val = (rawVal !== '' && !isNaN(numVal) && /^-?\d+(\.\d+)?$/.test(rawVal) && !['torre.ancho', 'cubierta.regrueso'].includes(path))
        ? numVal
        : rawVal;
      const prev = fwGetByPath(state.fwDraft, path);
      fwSetByPath(state.fwDraft, path, val);
      fwAfterSetValue(path, prev, val);
      // Sincronizar cubierta ml con base ml al mover base.ml si estaban iguales
      if (path === 'cubierta.matId' && state.fwDraft.tipo === 'cocina' && state.fwDraft.cubierta) {
        state.fwDraft.cubierta.enabled = true;
      }
      render();
      return true;
    }
    case 'fwToggle': {
      const path = el.dataset.path;
      if (!state.fwDraft || !path) return true;
      const cur = !!fwGetByPath(state.fwDraft, path);
      fwSetByPath(state.fwDraft, path, !cur);
      fwAfterSetValue(path, cur, !cur);
      if (state.fwEditBlock && !computeFichaEstimate(state.fwDraft).items.some((x) => x.key === state.fwEditBlock)) {
        state.fwEditBlock = null;
      }
      render();
      return true;
    }
    case 'fwToggleQty': {
      const path = el.dataset.path;
      if (!state.fwDraft || !path) return true;
      const cur = Number(fwGetByPath(state.fwDraft, path)) || 0;
      const next = cur > 0 ? 0 : 1;
      fwSetByPath(state.fwDraft, path, next);
      fwAfterSetValue(path, cur, next);
      if (state.fwEditBlock && !computeFichaEstimate(state.fwDraft).items.some((x) => x.key === state.fwEditBlock)) {
        state.fwEditBlock = null;
      }
      render();
      return true;
    }
    case 'fwStepVal': {
      const path = el.dataset.path;
      if (!state.fwDraft || !path) return true;
      const cur = Number(fwGetByPath(state.fwDraft, path)) || 0;
      const delta = Number(el.dataset.delta) || 0;
      const min = Number(el.dataset.min);
      const max = Number(el.dataset.max);
      let next = cur + delta;
      if (Number.isFinite(min)) next = Math.max(min, next);
      if (Number.isFinite(max)) next = Math.min(max, next);
      next = Math.abs(delta) < 1 ? fwRound1(next) : Math.round(next);
      fwSetByPath(state.fwDraft, path, next);
      fwAfterSetValue(path, cur, next);
      if (state.fwEditBlock && !computeFichaEstimate(state.fwDraft).items.some((x) => x.key === state.fwEditBlock)) {
        state.fwEditBlock = null;
      }
      render();
      return true;
    }

    case 'fwOpenMat':
      ensureMaterialPhotosSigned().then(() => { if (state.fwMatPicker) render(); }).catch(() => {});
      state.fwMatPicker = { catKey: el.dataset.cat || 'melaminas', path: el.dataset.path || 'base.puertasMat' };
      render();
      return true;
    case 'fwCloseMat':
      state.fwMatPicker = null;
      render();
      return true;
    case 'fwPickMat':
      if (state.fwDraft && state.fwMatPicker) {
        fwSetByPath(state.fwDraft, state.fwMatPicker.path, id);
        state.fwMatPicker = null;
        render();
      }
      return true;

    case 'fwModWall':
      state.fwModWall = el.dataset.wall || 'fondo';
      state.fwModSel = null;
      state.fwModAddRow = null;
      render();
      return true;
    case 'fwModSelect':
      if (window._fwModSuppressClick) return true;
      state.fwModSel = { wall: el.dataset.wall || state.fwModWall || 'fondo', zone: el.dataset.zone || 'base', id: el.dataset.id };
      state.fwModAddRow = null;
      render();
      return true;
    case 'fwModToggleAdd': {
      const row = el.dataset.row || 'base';
      state.fwModAddRow = state.fwModAddRow === row ? null : row;
      render();
      return true;
    }
    case 'fwModCloseAdd':
      state.fwModAddRow = null;
      render();
      return true;
    case 'fwModToggleType': {
      const sel = state.fwModSel;
      if (!sel || !state.fwDraft?.modulos?.walls) return true;
      const list = state.fwDraft.modulos.walls[sel.wall]?.[sel.zone];
      const item = Array.isArray(list) ? list.find((x) => x.id === sel.id) : null;
      if (!item) return true;
      const cycle = {
        base: 'cajonero',
        cajonero: 'base',
        hueco_base: 'base',
        aereo: 'hueco',
        hueco: 'aereo',
        torre_hornos: 'torre_despensero',
        torre_despensero: 'torre_hornos',
      };
      item.type = cycle[item.type] || 'base';
      if (item.type === 'torre_hornos' && item.cajones === undefined) item.cajones = true;
      fwSyncFromModulos(state.fwDraft);
      render();
      return true;
    }
    case 'fwModStamp': {
      const sel = state.fwModSel;
      const stamp = el.dataset.stamp;
      const f = state.fwDraft;
      if (!sel || !f?.modulos?.walls || (stamp !== 'lavaplatos' && stamp !== 'encimera')) return true;
      if (sel.zone !== 'base') return true;
      const list = f.modulos.walls[sel.wall]?.[sel.zone];
      const item = Array.isArray(list) ? list.find((x) => x.id === sel.id) : null;
      if (!item || item.type === 'hueco_base') return true;
      if (item.top === stamp) {
        delete item.top;
      } else {
        const stamped = [];
        fwCocinaActiveWalls(f).forEach((aw) => {
          (f.modulos.walls[aw.key]?.base || []).forEach((m) => {
            if (m.top === stamp) stamped.push(m);
          });
        });
        const limit = Math.max(1, Number(f.accesorios?.[stamp]) || 1);
        if (stamped.length >= limit) {
          delete stamped[0].top;
        }
        item.top = stamp;
      }
      fwSyncFromModulos(f);
      render();
      return true;
    }
    case 'fwModAdd': {
      if (window._fwModSuppressClick) return true;
      if (!state.fwDraft || state.fwDraft.tipo !== 'cocina') return true;
      fwEnsureModulos(state.fwDraft);
      const wk = el.dataset.wall || state.fwModWall || 'fondo';
      const zone = el.dataset.zone || 'base';
      const type = el.dataset.type || 'base';
      const meta = FW_MOD_TYPES[type] || FW_MOD_TYPES.base;
      const wd = state.fwDraft.modulos.walls[wk];
      if (!wd || !Array.isArray(wd[zone])) return true;
      const item = { id: fwModUid(), type, w: meta.def };
      if (type === 'torre_hornos') item.cajones = true;
      wd[zone].push(item);
      state.fwModSel = { wall: wk, zone, id: item.id };
      state.fwModAddRow = null;
      fwSyncFromModulos(state.fwDraft);
      render();
      return true;
    }
    case 'fwModRemoveId': {
      if (!state.fwDraft?.modulos?.walls) return true;
      const wk = el.dataset.wall || state.fwModWall || 'fondo';
      const zone = el.dataset.zone || 'base';
      const mid = el.dataset.id;
      const list = state.fwDraft.modulos.walls[wk]?.[zone];
      if (!Array.isArray(list)) return true;
      const idx = list.findIndex((x) => x.id === mid);
      if (idx >= 0) {
        list.splice(idx, 1);
        const fallback = list[Math.max(0, idx - 1)];
        state.fwModSel = fallback ? { wall: wk, zone, id: fallback.id } : null;
        fwSyncFromModulos(state.fwDraft);
        render();
      }
      return true;
    }
    case 'fwModResize': {
      const sel = state.fwModSel;
      if (!sel || !state.fwDraft?.modulos?.walls) return true;
      const list = state.fwDraft.modulos.walls[sel.wall]?.[sel.zone];
      const item = Array.isArray(list) ? list.find((x) => x.id === sel.id) : null;
      if (!item) return true;
      const meta = FW_MOD_TYPES[item.type] || FW_MOD_TYPES.base;
      const delta = Number(el.dataset.delta) || 0;
      item.w = Math.max(meta.min || 30, Math.min(meta.max || 160, (Number(item.w) || meta.def) + delta));
      fwSyncFromModulos(state.fwDraft);
      render();
      return true;
    }
    case 'fwModMove': {
      const sel = state.fwModSel;
      if (!sel || !state.fwDraft?.modulos?.walls) return true;
      const list = state.fwDraft.modulos.walls[sel.wall]?.[sel.zone];
      if (!Array.isArray(list)) return true;
      const idx = list.findIndex((x) => x.id === sel.id);
      const dir = Number(el.dataset.dir) || 0;
      const nextIdx = idx + dir;
      if (idx >= 0 && nextIdx >= 0 && nextIdx < list.length) {
        [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
        render();
      }
      return true;
    }
    case 'fwModSwapTower': {
      const sel = state.fwModSel;
      if (!sel || !state.fwDraft?.modulos?.walls) return true;
      const wd = state.fwDraft.modulos.walls[sel.wall];
      const list = wd?.[sel.zone];
      if (!Array.isArray(list)) return true;
      const idx = list.findIndex((x) => x.id === sel.id);
      if (idx < 0) return true;
      const [item] = list.splice(idx, 1);
      const nextZone = sel.zone === 'leftTowers' ? 'rightTowers' : 'leftTowers';
      wd[nextZone].push(item);
      state.fwModSel = { wall: sel.wall, zone: nextZone, id: item.id };
      fwSyncFromModulos(state.fwDraft);
      render();
      return true;
    }
    case 'fwModRemove': {
      const sel = state.fwModSel;
      if (!sel || !state.fwDraft?.modulos?.walls) return true;
      const list = state.fwDraft.modulos.walls[sel.wall]?.[sel.zone];
      if (!Array.isArray(list)) return true;
      if (sel.zone === 'base' && list.length <= 1) return true;
      const idx = list.findIndex((x) => x.id === sel.id);
      if (idx >= 0) {
        list.splice(idx, 1);
        const fallback = list[Math.max(0, idx - 1)];
        state.fwModSel = fallback ? { wall: sel.wall, zone: sel.zone, id: fallback.id } : null;
        fwSyncFromModulos(state.fwDraft);
        render();
      }
      return true;
    }
    case 'fwModAdoptTarget': {
      const f = state.fwDraft;
      if (!f?.modulos?.walls) return true;
      const row = el.dataset.row;
      const active = fwCocinaActiveWalls(f);
      if (row === 'upper' && f.aereos) {
        const totUpperCm = active.reduce((s, aw) => s + (f.modulos.walls[aw.key]?.upper || []).reduce((a, m) => a + (Number(m.w) || 0), 0), 0);
        f.aereos.ml = Math.max(0.5, fwRound1(totUpperCm / 100));
        toast(`Aéreos ajustados a ${f.aereos.ml} ml`);
      } else if (state.fwModWall === 'isla' && f.isla) {
        const islaCm = (f.modulos.walls.isla?.base || []).reduce((a, m) => a + (Number(m.w) || 0), 0);
        f.isla.ml = Math.max(1.0, fwRound1(islaCm / 100));
        toast(`Isla ajustada a ${f.isla.ml} ml`);
      } else if (f.base) {
        const prevBase = Number(f.base.ml) || 0;
        const totBaseCm = active.filter((aw) => aw.key !== 'isla').reduce((s, aw) => s + (f.modulos.walls[aw.key]?.base || []).reduce((a, m) => a + (Number(m.w) || 0), 0), 0);
        f.base.ml = Math.max(0.5, fwRound1(totBaseCm / 100));
        fwAfterSetValue('base.ml', prevBase, f.base.ml);
        toast(`Base ajustada a ${f.base.ml} ml`);
      }
      render();
      return true;
    }
    case 'fwModReset':
      if (state.fwDraft && state.fwDraft.tipo === 'cocina') {
        fwEnsureModulos(state.fwDraft, true);
        state.fwModSel = null;
        state.fwModAddRow = null;
        fwSyncFromModulos(state.fwDraft);
        render();
        toast('Módulos restablecidos');
      }
      return true;

    case 'fwLayOpenFull':
      state.fwLayFull = true;
      state.fwLayTool = 'select';
      if (!state.fwLayCam) state.fwLayCam = fwLayDefaultCam();
      render();
      return true;
    case 'fwLayCloseFull':
      state.fwLayFull = false;
      state.fwLayTool = 'select';
      state.fwLayMultiMode = false;
      state.fwLayMulti = [];
      render();
      return true;
    case 'fwLayNextMod':
      state.fwLayFull = false;
      state.fwLayTool = 'select';
      state.fwLayMultiMode = false;
      state.fwLayMulti = [];
      state.fwModFull = true;
      state.fwModWallIdx = 0;
      state.fwModSel = null;
      render();
      return true;
    case 'fwModOpenFull':
      state.fwModFull = true;
      state.fwModWallIdx = Math.max(0, Number(state.fwModWallIdx) || 0);
      state.fwModSel = null;
      render();
      return true;
    case 'fwModCloseFull':
      state.fwModFull = false;
      state.fwModSel = null;
      render();
      return true;
    case 'fwModBackToLay':
      state.fwModFull = false;
      state.fwModSel = null;
      state.fwLayFull = true;
      state.fwLayTool = 'select';
      render();
      return true;
    case 'fwModWallIdx':
      state.fwModWallIdx = Math.max(0, Number(el.dataset.idx) || 0);
      state.fwModSel = null;
      render();
      return true;
    case 'fwModUndo': {
      const f = state.fwDraft;
      if (f && Array.isArray(state.fwModUndo) && state.fwModUndo.length) {
        f.wallMod = state.fwModUndo.pop();
        state.fwModSel = null;
        render();
      }
      return true;
    }
    case 'fwModDockTab':
      state.fwModDockTab = el.dataset.tab || 'add';
      render();
      return true;
    case 'fwModSetType': {
      const f = state.fwDraft;
      const walls = fwModFurnitureWalls(f);
      const wIdx = Math.max(0, Math.min(Math.max(0, walls.length - 1), Number(state.fwModWallIdx) || 0));
      const wall = walls[wIdx];
      const wm = wall ? fwEnsureWallMod(f, wall) : null;
      const row = el.dataset.row === 'upper' ? 'upper' : 'base';
      const u = wm?.[row]?.find((x) => x.id === el.dataset.id);
      if (u) {
        fwModPushUndo(f);
        u.type = el.dataset.type || u.type;
        if (u.type === 'libre') u.top = null;
        wm.customized = true;
        render();
      }
      return true;
    }
    case 'fwModAddDrawer': {
      const f = state.fwDraft;
      const walls = fwModFurnitureWalls(f);
      const wIdx = Math.max(0, Math.min(Math.max(0, walls.length - 1), Number(state.fwModWallIdx) || 0));
      const wall = walls[wIdx];
      const wm = wall ? fwEnsureWallMod(f, wall) : null;
      const u = wm?.base?.find((x) => x.id === el.dataset.id);
      if (u && u.type !== 'libre' && u.type !== 'horno') {
        fwModPushUndo(f);
        const cur = Math.max(0, Number(u.drawers) || 0);
        u.drawers = cur >= 4 ? 0 : cur + 1;
        wm.customized = true;
        render();
      }
      return true;
    }
    case 'fwModToggleTop': {
      const f = state.fwDraft;
      const walls = fwModFurnitureWalls(f);
      const wIdx = Math.max(0, Math.min(Math.max(0, walls.length - 1), Number(state.fwModWallIdx) || 0));
      const wall = walls[wIdx];
      const wm = wall ? fwEnsureWallMod(f, wall) : null;
      const u = wm?.base?.find((x) => x.id === el.dataset.id);
      if (u) {
        fwModPushUndo(f);
        const topKey = el.dataset.top || '';
        u.top = u.top === topKey ? null : topKey;
        wm.customized = true;
        render();
      }
      return true;
    }
    case 'fwModMoveUnit': {
      const f = state.fwDraft;
      const walls = fwModFurnitureWalls(f);
      const wIdx = Math.max(0, Math.min(Math.max(0, walls.length - 1), Number(state.fwModWallIdx) || 0));
      const wall = walls[wIdx];
      const wm = wall ? fwEnsureWallMod(f, wall) : null;
      const row = el.dataset.row === 'upper' ? 'upper' : 'base';
      const u = wm?.[row]?.find((x) => x.id === el.dataset.id);
      if (u && wall) {
        fwModPushUndo(f);
        const wLen = fwWallLenCm(wall);
        const delta = Number(el.dataset.delta) || 0;
        u.xCm = Math.max(0, Math.min(Math.max(0, wLen - (Number(u.widthCm) || 60)), Math.round((Number(u.xCm) || 0) + delta)));
        fwModResolveNoOverlap(wm[row], wLen, u.id);
        wm.customized = true;
        render();
      }
      return true;
    }
    case 'fwModWidthStep': {
      const f = state.fwDraft;
      const walls = fwModFurnitureWalls(f);
      const wIdx = Math.max(0, Math.min(Math.max(0, walls.length - 1), Number(state.fwModWallIdx) || 0));
      const wall = walls[wIdx];
      const wm = wall ? fwEnsureWallMod(f, wall) : null;
      const row = el.dataset.row === 'upper' ? 'upper' : 'base';
      const u = wm?.[row]?.find((x) => x.id === el.dataset.id);
      if (u && wall) {
        fwModPushUndo(f);
        const wLen = fwWallLenCm(wall);
        const list = wm[row] || [];
        const otherSum = list.reduce((s, x) => s + (x.id === u.id ? 0 : Math.round(Number(x.widthCm) || 60)), 0);
        const maxW = Math.max(15, Math.min(180, wLen - otherSum));
        const dir = Number(el.dataset.delta) || 0;
        const nextW = fwModStepStdWidth(u.widthCm, dir);
        u.widthCm = Math.max(15, Math.min(maxW, nextW));
        fwModResolveNoOverlap(list, wLen, u.id);
        wm.customized = true;
        render();
      }
      return true;
    }
    case 'fwModDelUnit': {
      const f = state.fwDraft;
      const walls = fwModFurnitureWalls(f);
      const wIdx = Math.max(0, Math.min(Math.max(0, walls.length - 1), Number(state.fwModWallIdx) || 0));
      const wall = walls[wIdx];
      const wm = wall ? fwEnsureWallMod(f, wall) : null;
      const row = el.dataset.row === 'upper' ? 'upper' : 'base';
      if (wm && Array.isArray(wm[row])) {
        fwModPushUndo(f);
        wm[row] = wm[row].filter((x) => x.id !== el.dataset.id);
        wm.customized = true;
        state.fwModSel = null;
        render();
      }
      return true;
    }
    case 'fwModQuickAdd': {
      const f = state.fwDraft;
      const itemId = String(el.dataset.item || '');
      const walls = fwModFurnitureWalls(f);
      const wIdx = Math.max(0, Math.min(Math.max(0, walls.length - 1), Number(state.fwModWallIdx) || 0));
      const wall = walls[wIdx];
      if (itemId.startsWith('acc:')) {
        const key = itemId.slice(4);
        if (!f.accesorios) f.accesorios = {};
        f.accesorios[key] = (Number(f.accesorios[key]) || 0) + 1;
        toast('Accesorio añadido');
        render();
        return true;
      }
      if (!wall) return true;
      fwModPushUndo(f);
      if (itemId === 'drawer:cajon') {
        const target = fwModAddDrawerToWall(f, wall, null);
        if (target) state.fwModSel = { wallId: wall.id, row: 'base', id: target.id };
        render();
        return true;
      }
      if (itemId.startsWith('top:')) {
        const topKey = itemId.slice(4);
        const target = fwModStampTopOnWall(f, wall, topKey, null);
        if (target) state.fwModSel = { wallId: wall.id, row: 'base', id: target.id };
        render();
        return true;
      }
      const [rowRaw, typeKey] = itemId.split(':');
      const row = rowRaw === 'upper' ? 'upper' : 'base';
      const newUnit = fwModAddUnitToWall(f, wall, row, typeKey, null);
      state.fwModSel = { wallId: wall.id, row, id: newUnit.id };
      render();
      return true;
    }
    case 'fwModToggleCub': {
      const f = state.fwDraft;
      if (!f.cubierta) f.cubierta = { enabled: true, regrueso: 'ninguno', salpicadero: 'sanitario' };
      f.cubierta.enabled = f.cubierta.enabled === false;
      render();
      return true;
    }
    case 'fwModCubRegrueso': {
      const f = state.fwDraft;
      if (!f.cubierta) f.cubierta = { enabled: true };
      f.cubierta.regrueso = el.dataset.val === '4cm' ? '4cm' : 'ninguno';
      render();
      return true;
    }
    case 'fwModCubSalp': {
      const f = state.fwDraft;
      if (!f.cubierta) f.cubierta = { enabled: true };
      f.cubierta.salpicadero = el.dataset.val === 'sanitario' ? 'sanitario' : 'ninguno';
      render();
      return true;
    }
    case 'fwLayDelDoor': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl && Array.isArray(rl.doors)) {
        fwLayPushUndo(f);
        rl.doors = rl.doors.filter((x) => x.id !== el.dataset.id);
        state.fwLaySel = null;
        render();
      }
      return true;
    }
    case 'fwLayDoorStep': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const dr = rl?.doors?.find((x) => x.id === el.dataset.id);
      if (dr) {
        const field = el.dataset.field;
        const delta = Number(el.dataset.delta) || 0;
        const dw = rl.walls.find((x) => x.id === dr.wallId);
        const wLen = dw ? fwWallLenCm(dw) : 300;
        fwLayPushUndo(f);
        if (field === 'widthCm') {
          dr.widthCm = Math.max(60, Math.min(Math.min(180, wLen), Math.round((Number(dr.widthCm) || 80) + delta)));
          dr.offsetCm = Math.max(0, Math.min(Math.max(0, wLen - dr.widthCm), Number(dr.offsetCm) || 0));
        } else if (field === 'heightCm') {
          dr.heightCm = Math.max(180, Math.min(260, Math.round((Number(dr.heightCm) || 210) + delta)));
        } else if (field === 'offsetCm') {
          const curW = Math.round(Number(dr.widthCm) || 80);
          dr.offsetCm = Math.max(0, Math.min(Math.max(0, wLen - curW), Math.round((Number(dr.offsetCm) || 0) + delta)));
        }
        render();
      }
      return true;
    }
    case 'fwLayUndo': {
      const f = state.fwDraft;
      if (fwLayPopUndo(f)) {
        const w0 = f.roomLayout?.walls?.[0];
        state.fwLaySel = w0 ? { kind: 'wall', id: w0.id } : (f.roomLayout?.island ? { kind: 'island' } : null);
        render();
      }
      return true;
    }
    case 'fwLayToggleMulti':
      state.fwLayMultiMode = !state.fwLayMultiMode;
      state.fwLayMulti = [];
      if (state.fwLayMultiMode) state.fwLayTool = 'select';
      render();
      return true;
    case 'fwLayMultiClear':
      state.fwLayMulti = [];
      render();
      return true;
    case 'fwLayMultiDelete': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const list = Array.isArray(state.fwLayMulti) ? state.fwLayMulti : [];
      if (rl && list.length) {
        fwLayPushUndo(f);
        const delWalls = new Set(list.filter((x) => x.kind === 'wall').map((x) => x.id));
        const delPts = new Set(list.filter((x) => x.kind === 'point').map((x) => x.id));
        const delWins = new Set(list.filter((x) => x.kind === 'window').map((x) => x.id));
        const delTowers = new Set(list.filter((x) => x.kind === 'tower').map((x) => x.id));
        const delGaps = new Set(list.filter((x) => x.kind === 'gap').map((x) => x.id));
        const delFridge = list.some((x) => x.kind === 'fridge');
        const delIsland = list.some((x) => x.kind === 'island');
        const delKeys = new Set(list.map((x) => fwLayItemKey(x)));
        if (delWalls.size) {
          rl.walls = (rl.walls || []).filter((w) => !delWalls.has(w.id));
        }
        rl.points = (rl.points || []).filter((p) => !delPts.has(p.id) && !delWalls.has(p.wallId));
        rl.windows = (rl.windows || []).filter((w) => !delWins.has(w.id) && !delWalls.has(w.wallId));
        rl.towers = (rl.towers || []).filter((t) => !delTowers.has(t.id) && !delWalls.has(t.wallId));
        rl.gaps = (rl.gaps || []).filter((g) => !delGaps.has(g.id) && !delWalls.has(g.wallId));
        if (delFridge || (rl.fridge && delWalls.has(rl.fridge.wallId))) rl.fridge = null;
        if (delIsland) rl.island = null;
        rl.groups = (rl.groups || []).map((g) => ({
          ...g,
          items: (g.items || []).filter((it) => !delKeys.has(fwLayItemKey(it)) && !(it.kind !== 'island' && delWalls.has(it.id))),
        })).filter((g) => g.items.length >= 2);
        state.fwLayMulti = [];
        state.fwLayMultiMode = false;
        state.fwLaySel = null;
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayGroup': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const items = Array.isArray(state.fwLayMulti) ? state.fwLayMulti.slice() : [];
      if (rl && items.length >= 2) {
        fwLayPushUndo(f);
        if (!Array.isArray(rl.groups)) rl.groups = [];
        rl.groups.push({ id: fwLayoutUid('grp'), label: `Grupo ${rl.groups.length + 1}`, items });
        state.fwLaySel = items[0];
        state.fwLayMultiMode = false;
        state.fwLayMulti = [];
        render();
        toast('Grupo creado');
      }
      return true;
    }
    case 'fwLayUngroup': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl?.groups) {
        fwLayPushUndo(f);
        rl.groups = rl.groups.filter((g) => g.id !== el.dataset.id);
        render();
        toast('Grupo deshecho');
      }
      return true;
    }
    case 'fwLayToolTab': {
      const pg = Number(el.dataset.page) === 1 ? 1 : 0;
      state.fwLayToolPage = pg;
      const deck = document.getElementById('fwPadToolDeck');
      if (deck) {
        deck.dataset.page = String(pg);
        deck.scrollTo({ left: pg * deck.clientWidth, behavior: 'smooth' });
        document.querySelectorAll('.fw-pad-tool-tab').forEach((b) => {
          const on = Number(b.dataset.page) === pg;
          b.classList.toggle('active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        document.querySelectorAll('.fw-pad-tool-dot').forEach((d, idx) => {
          d.classList.toggle('active', idx === pg);
        });
      }
      return true;
    }
    case 'fwLayBaseHStep': {
      const f = state.fwDraft;
      if (f?.base) {
        const delta = Number(el.dataset.delta) || 0;
        f.base.alturaCm = Math.max(75, Math.min(105, Math.round((Number(f.base.alturaCm) || 90) + delta)));
        render();
      }
      return true;
    }
    case 'fwLayBaseDStep': {
      const f = state.fwDraft;
      if (f?.base) {
        const delta = Number(el.dataset.delta) || 0;
        f.base.fondoCm = Math.max(35, Math.min(90, Math.round((Number(f.base.fondoCm) || 60) + delta)));
        render();
      }
      return true;
    }
    case 'fwLayToggleCeil': {
      state.fwLayCeilOpen = !state.fwLayCeilOpen;
      render();
      return true;
    }
    case 'fwLayCeilingSet': {
      const f = state.fwDraft;
      if (f?.roomLayout) {
        const val = Math.round(Number(el.dataset.val) || 240);
        f.roomLayout.ceilingCm = Math.max(180, Math.min(400, val));
        render();
      }
      return true;
    }
    case 'fwLayCeilingStep': {
      const f = state.fwDraft;
      if (f?.roomLayout) {
        const delta = Number(el.dataset.delta) || 0;
        f.roomLayout.ceilingCm = Math.max(180, Math.min(400, Math.round((Number(f.roomLayout.ceilingCm) || 240) + delta)));
        render();
      }
      return true;
    }
    case 'fwLayUpperAlTecho': {
      const f = state.fwDraft;
      if (f?.aereos) {
        f.aereos.alTecho = !f.aereos.alTecho;
        render();
      }
      return true;
    }
    case 'fwLayPtMount': {
      const f = state.fwDraft;
      const pt = f?.roomLayout?.points?.find((x) => x.id === el.dataset.id);
      if (pt) {
        fwLayPushUndo(f);
        pt.mount = el.dataset.val === 'floor' ? 'floor' : 'wall';
        if (pt.mount === 'floor') pt.heightCm = 0;
        else if (!pt.heightCm) pt.heightCm = pt.kind === 'desague' ? 50 : 60;
        render();
      }
      return true;
    }
    case 'fwLayUpperHStep': {
      const f = state.fwDraft;
      if (f?.aereos) {
        const delta = Number(el.dataset.delta) || 0;
        f.aereos.alturaPisoCm = Math.max(110, Math.min(190, Math.round((Number(f.aereos.alturaPisoCm) || 150) + delta)));
        render();
      }
      return true;
    }
    case 'fwLayGapWStep': {
      const f = state.fwDraft;
      const g = f?.roomLayout?.gaps?.find((x) => x.id === el.dataset.id);
      if (g) {
        fwLayPushUndo(f);
        const gw = f.roomLayout.walls.find((x) => x.id === g.wallId);
        const wLen = gw ? fwWallLenCm(gw) : 300;
        const delta = Number(el.dataset.delta) || 0;
        g.widthCm = Math.max(20, Math.min(wLen, Math.round((Number(g.widthCm) || 60) + delta)));
        g.offsetCm = Math.max(0, Math.min(Math.max(0, wLen - g.widthCm), Number(g.offsetCm) || 0));
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayWallDone': {
      state.fwLayTool = 'select';
      render();
      return true;
    }
    case 'fwLayTool': {
      const next = el.dataset.tool || 'select';
      state.fwLayTool = state.fwLayTool === next ? 'select' : next;
      if (state.fwLayTool !== 'select') {
        state.fwLayMultiMode = false;
        state.fwLayMulti = [];
      }
      render();
      return true;
    }
    case 'fwLayToggleFurn': {
      const f = state.fwDraft;
      const w = f?.roomLayout?.walls?.find((x) => x.id === el.dataset.id);
      if (w) {
        fwLayPushUndo(f);
        w.hasFurniture = !w.hasFurniture;
        if (w.hasFurniture) w.furnOrder = fwNextFurnOrder(f.roomLayout.walls);
        else delete w.furnOrder;
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayToggleUpper': {
      const f = state.fwDraft;
      const w = f?.roomLayout?.walls?.find((x) => x.id === el.dataset.id);
      if (w) {
        fwLayPushUndo(f);
        const curUp = w.hasUpper !== undefined ? !!w.hasUpper : !!w.hasFurniture;
        w.hasUpper = !curUp;
        if (w.hasUpper) w.upperOrder = fwNextFurnOrder(f.roomLayout.walls, 'upperOrder');
        else delete w.upperOrder;
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayFlipSide': {
      const f = state.fwDraft;
      const w = f?.roomLayout?.walls?.find((x) => x.id === el.dataset.id);
      if (w) {
        fwLayPushUndo(f);
        w.side = w.side === -1 ? 1 : -1;
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayWallStep': {
      const f = state.fwDraft;
      const w = f?.roomLayout?.walls?.find((x) => x.id === el.dataset.id);
      if (w) {
        fwLayPushUndo(f);
        const delta = Number(el.dataset.delta) || 0;
        fwResizeLayoutWall(f, w.id, fwWallLenCm(w) + delta);
        render();
      }
      return true;
    }
    case 'fwLayDelWall': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (!rl?.walls || !rl.walls.length) return true;
      const wid = el.dataset.id;
      const idx = rl.walls.findIndex((x) => x.id === wid);
      if (idx >= 0) {
        fwLayPushUndo(f);
        rl.walls.splice(idx, 1);
        if (rl.fridge && rl.fridge.wallId === wid) rl.fridge = null;
        rl.gaps = (rl.gaps || []).filter((g) => g.wallId !== wid);
        rl.windows = (rl.windows || []).filter((win) => win.wallId !== wid);
        rl.towers = (rl.towers || []).filter((tw) => tw.wallId !== wid);
        rl.points = (rl.points || []).filter((pt) => pt.wallId !== wid);
        rl.groups = (rl.groups || []).map((g) => ({ ...g, items: (g.items || []).filter((it) => !(it.kind === 'wall' && it.id === wid)) })).filter((g) => g.items.length >= 2);
        if (f.modulos?.walls && f.modulos.walls[wid]) delete f.modulos.walls[wid];
        state.fwLaySel = rl.walls[0] ? { kind: 'wall', id: rl.walls[0].id } : (rl.island ? { kind: 'island' } : null);
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayWinW': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const win = rl?.windows?.find((x) => x.id === el.dataset.id);
      if (win) {
        fwLayPushUndo(f);
        const wVal = Math.max(40, Math.min(280, Number(el.dataset.val) || 120));
        win.widthCm = wVal;
        const ww = rl.walls.find((x) => x.id === win.wallId);
        if (ww) win.offsetCm = Math.max(0, Math.min(Math.max(0, fwWallLenCm(ww) - wVal), Number(win.offsetCm) || 0));
        render();
      }
      return true;
    }
    case 'fwLayWinOffStep': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const win = rl?.windows?.find((x) => x.id === el.dataset.id);
      if (win) {
        fwLayPushUndo(f);
        const ww = rl.walls.find((x) => x.id === win.wallId);
        const wLen = ww ? fwWallLenCm(ww) : 300;
        const maxOff = Math.max(0, wLen - (Number(win.widthCm) || 120));
        win.offsetCm = Math.max(0, Math.min(maxOff, (Number(win.offsetCm) || 0) + (Number(el.dataset.delta) || 0)));
        render();
      }
      return true;
    }
    case 'fwLayDimToggle': {
      state.fwLayDimOpen = !state.fwLayDimOpen;
      render();
      return true;
    }
    case 'fwLayFridgeOver': {
      const f = state.fwDraft;
      if (f?.roomLayout?.fridge) {
        fwLayPushUndo(f);
        f.roomLayout.fridge.overCabinet = !f.roomLayout.fridge.overCabinet;
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayWinWStep':
    case 'fwLayWinHStep':
    case 'fwLayWinSillStep': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const win = rl?.windows?.find((x) => x.id === el.dataset.id);
      if (win) {
        fwLayPushUndo(f);
        const delta = Number(el.dataset.delta) || 0;
        const ww = rl.walls.find((x) => x.id === win.wallId);
        const wLen = ww ? fwWallLenCm(ww) : 300;
        if (act === 'fwLayWinWStep') {
          win.widthCm = Math.max(40, Math.min(wLen, (Number(win.widthCm) || 120) + delta));
          win.offsetCm = Math.max(0, Math.min(wLen - win.widthCm, Number(win.offsetCm) || 0));
        } else if (act === 'fwLayWinHStep') {
          win.heightCm = Math.max(30, Math.min(230, (Number(win.heightCm) || 100) + delta));
        } else {
          win.sillCm = Math.max(10, Math.min(210, (Number(win.sillCm) ?? 110) + delta));
        }
        render();
      }
      return true;
    }
    case 'fwLayFridgeWStep':
    case 'fwLayFridgeHStep':
    case 'fwLayFridgeDStep': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl?.fridge) {
        fwLayPushUndo(f);
        const delta = Number(el.dataset.delta) || 0;
        const fw = rl.walls.find((x) => x.id === rl.fridge.wallId);
        const wLen = fw ? fwWallLenCm(fw) : 300;
        if (act === 'fwLayFridgeWStep') {
          rl.fridge.widthCm = Math.max(55, Math.min(wLen, (Number(rl.fridge.widthCm) || 80) + delta));
          rl.fridge.offsetCm = Math.max(0, Math.min(wLen - rl.fridge.widthCm, Number(rl.fridge.offsetCm) || 0));
        } else if (act === 'fwLayFridgeHStep') {
          rl.fridge.heightCm = Math.max(120, Math.min(230, (Number(rl.fridge.heightCm) || 180) + delta));
        } else {
          rl.fridge.depthCm = Math.max(50, Math.min(95, (Number(rl.fridge.depthCm) || 70) + delta));
        }
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayDelWin': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl?.windows) {
        fwLayPushUndo(f);
        rl.windows = rl.windows.filter((win) => win.id !== el.dataset.id);
        state.fwLaySel = rl.walls[0] ? { kind: 'wall', id: rl.walls[0].id } : (rl.island ? { kind: 'island' } : null);
        render();
      }
      return true;
    }
    case 'fwLayTowerWStep': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const tw = rl?.towers?.find((x) => x.id === el.dataset.id);
      if (tw) {
        fwLayPushUndo(f);
        const twWall = rl.walls.find((x) => x.id === tw.wallId);
        const wLen = twWall ? fwWallLenCm(twWall) : 300;
        const delta = Number(el.dataset.delta) || 0;
        tw.widthCm = Math.max(40, Math.min(Math.min(120, wLen), Math.round((Number(tw.widthCm) || 63) + delta)));
        tw.offsetCm = Math.max(0, Math.min(Math.max(0, wLen - tw.widthCm), Number(tw.offsetCm) || 0));
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayTowerW': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const tw = rl?.towers?.find((x) => x.id === el.dataset.id);
      if (tw) {
        fwLayPushUndo(f);
        const wVal = Math.max(45, Math.min(100, Number(el.dataset.val) || 60));
        tw.widthCm = wVal;
        const tWall = rl.walls.find((x) => x.id === tw.wallId);
        if (tWall) tw.offsetCm = Math.max(0, Math.min(Math.max(0, fwWallLenCm(tWall) - wVal), Number(tw.offsetCm) || 0));
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayTowerOffStep': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const tw = rl?.towers?.find((x) => x.id === el.dataset.id);
      if (tw) {
        fwLayPushUndo(f);
        const tWall = rl.walls.find((x) => x.id === tw.wallId);
        const wLen = tWall ? fwWallLenCm(tWall) : 300;
        const maxOff = Math.max(0, wLen - (Number(tw.widthCm) || 60));
        tw.offsetCm = Math.max(0, Math.min(maxOff, (Number(tw.offsetCm) || 0) + (Number(el.dataset.delta) || 0)));
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayDelTower': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl?.towers) {
        fwLayPushUndo(f);
        rl.towers = rl.towers.filter((tw) => tw.id !== el.dataset.id);
        state.fwLaySel = rl.walls[0] ? { kind: 'wall', id: rl.walls[0].id } : (rl.island ? { kind: 'island' } : null);
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayGapW': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const g = rl?.gaps?.find((x) => x.id === el.dataset.id);
      if (g) {
        const wVal = Math.max(20, Math.min(200, Number(el.dataset.val) || 60));
        g.widthCm = wVal;
        const gw = rl.walls.find((x) => x.id === g.wallId);
        if (gw) {
          g.offsetCm = Math.max(0, Math.min(Math.max(0, fwWallLenCm(gw) - wVal), Number(g.offsetCm) || 0));
        }
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayGapOffStep': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const g = rl?.gaps?.find((x) => x.id === el.dataset.id);
      if (g) {
        const gw = rl.walls.find((x) => x.id === g.wallId);
        const wLen = gw ? fwWallLenCm(gw) : 300;
        const maxOff = Math.max(0, wLen - (Number(g.widthCm) || 60));
        g.offsetCm = Math.max(0, Math.min(maxOff, (Number(g.offsetCm) || 0) + (Number(el.dataset.delta) || 0)));
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayDelGap': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl?.gaps) {
        rl.gaps = rl.gaps.filter((g) => g.id !== el.dataset.id);
        state.fwLaySel = rl.walls[0] ? { kind: 'wall', id: rl.walls[0].id } : (rl.island ? { kind: 'island' } : null);
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayIslandLenStep': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl?.island) {
        rl.island.lengthCm = Math.max(80, Math.min(420, (Number(rl.island.lengthCm) || 180) + (Number(el.dataset.delta) || 0)));
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayIslandDepth': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl?.island) {
        rl.island.depthCm = Math.max(50, Math.min(120, Number(el.dataset.val) || 80));
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayIslandRot': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl?.island) {
        rl.island.rot = !rl.island.rot;
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayDelIsland': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl) {
        rl.island = null;
        state.fwLaySel = rl.walls[0] ? { kind: 'wall', id: rl.walls[0].id } : null;
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayFridgeW': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl?.fridge) {
        const wVal = Math.max(55, Math.min(120, Number(el.dataset.val) || 80));
        rl.fridge.widthCm = wVal;
        const fw = rl.walls.find((x) => x.id === rl.fridge.wallId);
        if (fw) {
          const maxOff = Math.max(0, fwWallLenCm(fw) - wVal);
          rl.fridge.offsetCm = Math.max(0, Math.min(maxOff, Number(rl.fridge.offsetCm) || 0));
        }
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayFridgeOffStep': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl?.fridge) {
        const fw = rl.walls.find((x) => x.id === rl.fridge.wallId);
        const wLen = fw ? fwWallLenCm(fw) : 300;
        const maxOff = Math.max(0, wLen - (Number(rl.fridge.widthCm) || 80));
        rl.fridge.offsetCm = Math.max(0, Math.min(maxOff, (Number(rl.fridge.offsetCm) || 0) + (Number(el.dataset.delta) || 0)));
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayDelFridge': {
      const f = state.fwDraft;
      if (f?.roomLayout) {
        f.roomLayout.fridge = null;
        const w0 = f.roomLayout.walls?.[0];
        state.fwLaySel = w0 ? { kind: 'wall', id: w0.id } : null;
        fwSyncFromRoomLayout(f);
        render();
      }
      return true;
    }
    case 'fwLayPtAnchor': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      const pt = rl?.points?.find((x) => x.id === el.dataset.id);
      if (pt) {
        const nextAnchor = el.dataset.val === 'end' ? 'end' : 'start';
        const curAnchor = pt.anchor === 'end' ? 'end' : 'start';
        if (nextAnchor !== curAnchor) {
          const pw = rl.walls.find((x) => x.id === pt.wallId);
          const wLen = pw ? fwWallLenCm(pw) : 300;
          pt.distCm = Math.max(0, Math.min(wLen, Math.round(wLen - (Number(pt.distCm) ?? 0))));
          pt.anchor = nextAnchor;
          render();
        }
      }
      return true;
    }
    case 'fwLayDelPt': {
      const f = state.fwDraft;
      const rl = f?.roomLayout;
      if (rl?.points) {
        rl.points = rl.points.filter((pt) => pt.id !== el.dataset.id);
        const w0 = rl.walls?.[0];
        state.fwLaySel = w0 ? { kind: 'wall', id: w0.id } : null;
        render();
      }
      return true;
    }

    case 'fwSaveOnly': {
      try {
        await fwPersistCurrentFicha({ createQuote: false });
        const pid = state.fwPid;
        state.fwDraft = null; state.fw3dFull = false; state.fwBreakdownOpen = false; state.fwEditBlock = null; state.fwMatPicker = null;
        if (window.Qbo3D) window.Qbo3D.pause();
        if (pid) { back(); } else { render(); }
        toast('Ficha técnica guardada');
      } catch (e) {
        toastErr(e.message);
      }
      return true;
    }
    case 'fwSaveAndQuote': {
      try {
        const saved = await fwPersistCurrentFicha({ createQuote: true });
        const pid = state.fwPid;
        state.fwDraft = null; state.fw3dFull = false; state.fwBreakdownOpen = false; state.fwEditBlock = null; state.fwMatPicker = null;
        if (window.Qbo3D) window.Qbo3D.pause();
        state.fichaDocTarget = { pid, fid: saved.id };
        if (route().screen === 'ficha-wizard') state.stack.pop();
        go('ficha-doc', { kid: pid, id: saved.id });
        toast('Ficha guardada y cotización creada en Comercial');
      } catch (e) {
        toastErr(e.message);
      }
      return true;
    }
    case 'fwSaveAndPdf': {
      try {
        const saved = await fwPersistCurrentFicha({ createQuote: false });
        const pid = state.fwPid;
        state.fwDraft = null; state.fw3dFull = false; state.fwBreakdownOpen = false; state.fwEditBlock = null; state.fwMatPicker = null;
        if (window.Qbo3D) window.Qbo3D.pause();
        state.fichaDocTarget = { pid, fid: saved.id };
        if (route().screen === 'ficha-wizard') state.stack.pop();
        go('ficha-doc', { kid: pid, id: saved.id });
        toast('Ficha técnica guardada');
      } catch (e) {
        toastErr(e.message);
      }
      return true;
    }
  }
  return false;
}
