/* Qbo Modular CRM — Motor 3D interactivo en vivo (Three.js ESM lazy-loaded)
   Soporta Cocina (Línea, L, U, Paralela), Clóset y Vanitorio con patrones a escala real,
   paredes fijas de estudio, iluminación cálida, LEDs en vivo, órbita táctil 360° y
   doble toque para abrir/cerrar puertas y cajones. */

(function () {
  let THREE = null;
  let threePromise = null;

  let renderer = null;
  let canvas = null;
  let scene = null;
  let camera = null;
  let rootGroup = null;
  let roomGroup = null;
  let studioGroup = null;
  let keyLight = null;
  let hemiLight = null;
  let fillLight = null;
  let rafId = null;
  let active = false;
  let needsRender = true;
  let resizeObs = null;
  let currentHost = null;
  let lastSig = '';
  let lastTipo = '';
  let lastLayout = '';
  let lastRoomKey = '';
  let hasFramedOnce = false;
  let currentTheme = 'light';
  let webglFailed = false;

  // Animación de puertas y cajones (doble toque)
  let doorsOpen = false;
  let openProgress = 0;
  let animParts = [];

  const texCache = new Map();
  let texLoader = null;

  // Parámetros compactos para muros de estudio (crecen de derecha a izquierda junto al mueble)
  const ROOM = {
    COCINA_WALL_H: 2.60,
    VAN_WALL_H: 2.15,
    WALL_T: 0.08,
    WALL_PAD: 0,
  };

  // Estado orbital suave (vista desde frente-izquierda hacia esquina trasera derecha)
  const orbit = {
    theta: 0.58,
    phi: 1.06,
    radius: 5.4,
    targetTheta: 0.58,
    targetPhi: 1.06,
    targetRadius: 5.4,
    lookAt: { x: 0.10, y: 1.02, z: -0.35 },
    targetLookAt: { x: 0.10, y: 1.02, z: -0.35 },
    minRadius: 1.8,
    maxRadius: 16.0,
    userMoved: false,
  };

  function loadThree() {
    if (THREE) return Promise.resolve(THREE);
    if (!threePromise) {
      threePromise = import('./vendor/three.module.min.js?v=99').then((mod) => {
        THREE = mod;
        return THREE;
      });
    }
    return threePromise;
  }

  function hexToInt(hex, fallback = 0xd8d5ce) {
    if (!hex || typeof hex !== 'string') return fallback;
    const clean = hex.trim().replace('#', '');
    const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
    return Number.isFinite(n) ? n : fallback;
  }

  function intToRgb(n) {
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function clampByte(v) {
    return Math.max(0, Math.min(255, Math.round(v)));
  }

  function hashSeed(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function setupPatternTex(tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(1, 1);
    if (renderer) tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1);
    return tex;
  }

  function getTexture(url) {
    if (!url || !THREE) return null;
    if (texCache.has(url)) return texCache.get(url);
    if (!texLoader) {
      texLoader = new THREE.TextureLoader();
      texLoader.setCrossOrigin('anonymous');
    }
    const tex = texLoader.load(
      url,
      (loaded) => {
        const img = loaded && loaded.image;
        const iw = img && (img.naturalWidth || img.width);
        const ih = img && (img.naturalHeight || img.height);
        if (iw > 0 && ih > 0) {
          // Densidad isotrópica: preserva la proporción natural sin estirar fotos rectangulares
          const norm = Math.sqrt(iw * ih);
          loaded.repeat.set(norm / iw, norm / ih);
          loaded.needsUpdate = true;
        }
        needsRender = true;
      },
      undefined,
      () => { /* fallback silencioso al color base */ }
    );
    setupPatternTex(tex);
    texCache.set(url, tex);
    return tex;
  }

  function getProceduralPatternTexture(catKey, info) {
    if (!THREE || !info) return null;
    const name = String(info.name || '');
    const isWood = /roble|nogal|fresno|madera|cedro|olmo|encina|teca|finger/i.test(name);
    const isStone = catKey === 'cubiertas' && /cuarzo|calacatta|granito|silestone|dekton|marmol|mármol|hormig/i.test(name);
    if (!isWood && !isStone) return null;

    const key = `proc:${catKey}:${info.id || ''}:${info.color || ''}`;
    if (texCache.has(key)) return texCache.get(key);

    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    const baseInt = hexToInt(info.color, isStone ? 0xf2f1ee : 0xc29b6e);
    const [br, bg, bb] = intToRgb(baseInt);
    const rng = mulberry32(hashSeed(key + '|' + name));

    ctx.fillStyle = `rgb(${br},${bg},${bb})`;
    ctx.fillRect(0, 0, size, size);

    if (isWood) {
      // Veta de madera sutil vertical (se replica sin costuras con MirroredRepeatWrapping)
      for (let x = 0; x < size; x++) {
        const wave = Math.sin((x / size) * Math.PI * 10) * 4 + Math.sin((x / size) * Math.PI * 22 + 1.1) * 2.5;
        const delta = wave + (rng() - 0.5) * 5;
        ctx.fillStyle = `rgba(${delta > 0 ? 255 : 30},${delta > 0 ? 245 : 18},${delta > 0 ? 230 : 10},${Math.min(0.11, Math.abs(delta) * 0.011)})`;
        ctx.fillRect(x, 0, 1, size);
      }
      const fibers = 34;
      for (let i = 0; i < fibers; i++) {
        const fx = rng() * size;
        const fw = 0.8 + rng() * 2.2;
        const dark = rng() > 0.35;
        ctx.strokeStyle = dark
          ? `rgba(${clampByte(br * 0.55)},${clampByte(bg * 0.5)},${clampByte(bb * 0.45)},${0.09 + rng() * 0.14})`
          : `rgba(${clampByte(br + 34)},${clampByte(bg + 28)},${clampByte(bb + 20)},${0.06 + rng() * 0.08})`;
        ctx.lineWidth = fw;
        ctx.beginPath();
        const drift = (rng() - 0.5) * 14;
        const phase = rng() * Math.PI * 2;
        for (let y = 0; y <= size; y += 8) {
          const px = fx + Math.sin((y / size) * Math.PI * 2 + phase) * drift;
          if (y === 0) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.stroke();
      }
    } else {
      const isVeined = /calacatta|marmol|mármol|silestone/i.test(name);
      const isSpeckled = /granito|dekton|hormig/i.test(name);
      const lum = (br * 0.299 + bg * 0.587 + bb * 0.114);
      if (isVeined) {
        // Vetas minerales suaves tipo Calacatta / Silestone
        for (let v = 0; v < 7; v++) {
          const startY = rng() * size;
          const phase = rng() * Math.PI * 2;
          const amp = 14 + rng() * 28;
          ctx.strokeStyle = lum > 120
            ? `rgba(${clampByte(br - 46)},${clampByte(bg - 48)},${clampByte(bb - 44)},${0.11 + rng() * 0.14})`
            : `rgba(${clampByte(br + 48)},${clampByte(bg + 48)},${clampByte(bb + 50)},${0.12 + rng() * 0.12})`;
          ctx.lineWidth = 0.9 + rng() * 2.4;
          ctx.beginPath();
          for (let x = 0; x <= size; x += 6) {
            const y = startY + Math.sin((x / size) * Math.PI * 2 + phase) * amp + (x * 0.24) % size;
            if (x === 0) ctx.moveTo(x, y % size);
            else {
              const py = (startY + Math.sin(((x - 6) / size) * Math.PI * 2 + phase) * amp + ((x - 6) * 0.24) % size) % size;
              if (Math.abs((y % size) - py) > 40) ctx.moveTo(x, y % size);
              else ctx.lineTo(x, y % size);
            }
          }
          ctx.stroke();
        }
      }
      // Micro-grano de cuarzo / granito / porcelánico
      const dots = isSpeckled ? 900 : 280;
      for (let i = 0; i < dots; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const r = isSpeckled ? (0.6 + rng() * 1.9) : (0.5 + rng() * 1.0);
        const lighter = rng() > 0.48;
        const shift = isSpeckled ? 38 : 16;
        ctx.fillStyle = `rgba(${clampByte(br + (lighter ? shift : -shift))},${clampByte(bg + (lighter ? shift : -shift))},${clampByte(bb + (lighter ? shift : -shift))},${isSpeckled ? (0.20 + rng() * 0.22) : (0.10 + rng() * 0.10)})`;
        ctx.fillRect(x, y, r, r);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    setupPatternTex(tex);
    tex.needsUpdate = true;
    texCache.set(key, tex);
    return tex;
  }

  function resolveCatalogMat(catKey, matId, opts = {}) {
    const info = typeof fwMaterialById === 'function'
      ? fwMaterialById(catKey, matId)
      : { color: '#E8E6E1', url: null };
    const isStone = catKey === 'cubiertas';
    const baseHex = hexToInt(info?.color, isStone ? 0xf2f1ee : 0xebe9e4);
    const matOpts = {
      color: baseHex,
      roughness: opts.roughness ?? (isStone ? 0.30 : 0.62),
      metalness: opts.metalness ?? (isStone ? 0.06 : 0.03),
    };
    const tex = info?.url ? getTexture(info.url) : getProceduralPatternTexture(catKey, info);
    if (tex) {
      matOpts.map = tex;
      matOpts.color = 0xffffff;
    }
    return new THREE.MeshStandardMaterial(matOpts);
  }

  function makeSimpleMat(color, roughness = 0.6, metalness = 0.05, extra = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  }

  // Escala UVs en metros reales (tile = tamaño del patrón en m) para que las texturas nunca se estiren
  function applyBoxWorldUVs(geom, w, h, d, tile = 0.65, ox = 0, oy = 0) {
    const uv = geom.attributes && geom.attributes.uv;
    if (!uv || uv.count < 24) return;
    const dims = [
      [d, h], // +X
      [d, h], // -X
      [w, d], // +Y
      [w, d], // -Y
      [w, h], // +Z
      [w, h], // -Z
    ];
    for (let f = 0; f < 6; f++) {
      const su = Math.max(0.01, dims[f][0]) / tile;
      const sv = Math.max(0.01, dims[f][1]) / tile;
      for (let v = 0; v < 4; v++) {
        const idx = f * 4 + v;
        uv.setXY(idx, uv.getX(idx) * su + ox, uv.getY(idx) * sv + oy);
      }
    }
    uv.needsUpdate = true;
  }

  function addBox(parent, w, h, d, x, y, z, mat, cast = true, receive = true, tile = 0.65) {
    if (w <= 0.001 || h <= 0.001 || d <= 0.001) return null;
    const geom = new THREE.BoxGeometry(w, h, d);
    // Desfase determinístico sutil para que puertas/cajones contiguos no repitan el mismo parche
    const ox = ((x * 0.73 + z * 0.41) % 1 + 1) % 1;
    const oy = ((y * 0.59 + x * 0.23) % 1 + 1) % 1;
    applyBoxWorldUVs(geom, w, h, d, tile, ox, oy);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  }

  function addCyl(parent, rt, rb, h, x, y, z, mat, segs = 20) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Casco hueco real (laterales, piso, techo/travesaños, fondo, repisa y divisiones opcionales)
  function addHollowCarcass(parent, w, h, d, cx, cy, cz, mat, panelT = 0.016, opts = {}) {
    const innerW = w - panelT * 2;
    const innerH = h - panelT * 2;
    // Laterales izquierdo y derecho
    addBox(parent, panelT, h, d, cx - w / 2 + panelT / 2, cy, cz, mat);
    addBox(parent, panelT, h, d, cx + w / 2 - panelT / 2, cy, cz, mat);
    // Piso y techo (o amarres superiores en muebles base)
    addBox(parent, innerW, panelT, d, cx, cy - h / 2 + panelT / 2, cz, mat);
    if (opts.openTop) {
      addBox(parent, innerW, panelT, 0.08, cx, cy + h / 2 - panelT / 2, cz + d / 2 - 0.04, mat);
      addBox(parent, innerW, panelT, 0.08, cx, cy + h / 2 - panelT / 2, cz - d / 2 + 0.04, mat);
    } else {
      addBox(parent, innerW, panelT, d, cx, cy + h / 2 - panelT / 2, cz, mat);
    }
    // Fondo interior
    addBox(parent, innerW, innerH, 0.012, cx, cy, cz - d / 2 + 0.006, mat, false, true);
    // Repisas interiores (evita atravesar módulos de cajones)
    const shelves = Math.max(0, Number(opts.shelves) || 0);
    if (shelves > 0) {
      const bayBounds = Array.isArray(opts.bayBounds) ? opts.bayBounds : null;
      const skipSet = new Set(Array.isArray(opts.skipShelfBays) ? opts.skipShelfBays : []);
      if (bayBounds && bayBounds.length) {
        bayBounds.forEach(([b0, b1], bi) => {
          if (skipSet.has(bi)) return;
          const bw = Math.max(0.05, b1 - b0 - panelT);
          const bx = (b0 + b1) / 2;
          for (let s = 1; s <= shelves; s++) {
            const sy = cy - h / 2 + (h / (shelves + 1)) * s;
            addBox(parent, bw, panelT * 0.9, d - 0.04, bx, sy, cz - 0.012, mat, false, true);
          }
        });
      } else {
        for (let s = 1; s <= shelves; s++) {
          const sy = cy - h / 2 + (h / (shelves + 1)) * s;
          addBox(parent, innerW - 0.004, panelT * 0.9, d - 0.04, cx, sy, cz - 0.012, mat, false, true);
        }
      }
    }
    // Divisiones verticales
    const dividers = Array.isArray(opts.dividers) ? opts.dividers : [];
    dividers.forEach((dx) => {
      addBox(parent, panelT, innerH, d - 0.02, dx, cy, cz - 0.006, mat, false, true);
    });
  }

  function addHandleOnDoor(parent, fw, fh, frontZ, handleSpec, side) {
    if (!handleSpec || !handleSpec.apertura) return;
    if (handleSpec.apertura === 'tirador') {
      if (handleSpec.horizontal) {
        const hw = Math.min(0.16, fw * 0.36);
        addBox(parent, hw, 0.011, 0.018, 0, fh * 0.22, frontZ + 0.009, handleSpec.handleMat, false, false);
      } else {
        const dir = side === 'right' ? 1 : -1;
        const hx = handleSpec.xLocal !== undefined ? handleSpec.xLocal : dir * (fw / 2 - 0.045);
        const hy = handleSpec.yLocal !== undefined ? handleSpec.yLocal : (fh * 0.28);
        addBox(parent, 0.011, handleSpec.length || 0.14, 0.018, hx, hy, frontZ + 0.009, handleSpec.handleMat, false, false);
      }
    } else if (handleSpec.apertura === 'unero') {
      const hy = handleSpec.uneroBottom ? (-fh / 2 + 0.008) : (fh / 2 - 0.008);
      addBox(parent, Math.max(0.08, fw - 0.02), 0.009, 0.006, 0, hy, frontZ + 0.002, handleSpec.seamMat, false, false);
    }
  }

  // Puerta abatible articulada en bisagra izquierda o derecha (siempre abre hacia +Z)
  function addHingedDoor(parent, fw, fh, doorT, cx, cy, frontZ, hingeSide, openMag, doorMat, handleSpec, delay = 0) {
    const pivot = new THREE.Group();
    const isLeft = hingeSide === 'left';
    pivot.position.set(isLeft ? cx - fw / 2 : cx + fw / 2, cy, frontZ);
    const localCenter = isLeft ? fw / 2 : -fw / 2;

    addBox(pivot, fw, fh, doorT, localCenter, 0, -doorT / 2, doorMat);
    if (handleSpec) {
      const hGroup = new THREE.Group();
      hGroup.position.set(localCenter, 0, 0);
      addHandleOnDoor(hGroup, fw, fh, 0, handleSpec, isLeft ? 'right' : 'left');
      pivot.add(hGroup);
    }
    parent.add(pivot);
    animParts.push({
      type: 'hinge',
      obj: pivot,
      base: 0,
      target: isLeft ? -openMag : openMag,
      delay,
    });
    return pivot;
  }

  // Cajón deslizable con frente + caja interior hueca de 4 lados
  function addDrawerBox(parent, fw, fh, doorT, boxD, cx, cy, frontZ, doorMat, boxMat, handleSpec, openDist = 0.28, delay = 0) {
    const dg = new THREE.Group();
    dg.position.set(cx, cy, frontZ);
    addBox(dg, fw, fh, doorT, 0, 0, -doorT / 2, doorMat);
    if (handleSpec) {
      addHandleOnDoor(dg, fw, fh, 0, { ...handleSpec, horizontal: true }, 'center');
    }
    // Caja interior del cajón (se ve al abrir)
    const sideT = 0.013;
    const innerW = Math.max(0.08, fw - 0.036);
    const sideH = Math.max(0.06, fh - 0.044);
    const boxY = -fh / 2 + sideH / 2 + 0.016;
    const boxZ = -doorT - boxD / 2;
    addBox(dg, sideT, sideH, boxD, -innerW / 2 + sideT / 2, boxY, boxZ, boxMat, false, true);
    addBox(dg, sideT, sideH, boxD, innerW / 2 - sideT / 2, boxY, boxZ, boxMat, false, true);
    addBox(dg, innerW - sideT * 2, sideH, sideT, 0, boxY, -doorT - boxD + sideT / 2, boxMat, false, true);
    addBox(dg, innerW - sideT * 2, 0.010, boxD - sideT, 0, boxY - sideH / 2 + 0.005, boxZ + sideT / 2, boxMat, false, true);

    parent.add(dg);
    animParts.push({
      type: 'drawerZ',
      obj: dg,
      base: frontZ,
      target: frontZ + openDist,
      delay,
    });
    return dg;
  }

  function easeOutCubic(x) {
    const c = Math.max(0, Math.min(1, x));
    return 1 - Math.pow(1 - c, 3);
  }

  function applyOpenProgress(t) {
    const globalT = Math.max(0, Math.min(1, t));
    for (let i = 0; i < animParts.length; i++) {
      const p = animParts[i];
      if (!p.obj) continue;
      const d = p.delay || 0;
      const local = d > 0 ? Math.max(0, Math.min(1, (globalT - d) / Math.max(0.15, 1 - d))) : globalT;
      const e = easeOutCubic(local);
      const val = p.base + (p.target - p.base) * e;
      if (p.type === 'hinge') p.obj.rotation.y = val;
      else if (p.type === 'drawerZ') p.obj.position.z = val;
      else if (p.type === 'slideX') p.obj.position.x = val;
    }
  }

  function disposeGroup(group) {
    if (!group) return;
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          // No disponer texturas cacheadas en texCache
          m.dispose();
        });
      }
    });
    while (group.children.length) group.remove(group.children[0]);
  }

  function zocaloMaterial(zocaloType, structMat) {
    if (zocaloType === 'aluminio') return makeSimpleMat(0xb8bcc2, 0.34, 0.72);
    if (zocaloType === 'pvc') return makeSimpleMat(0x2a2b2f, 0.48, 0.08);
    return structMat;
  }

  // Tramo recto de módulos base + cubierta + salpicadero (+X = largo, +Z = frente, z ∈ [-0.30, +0.30])
  function buildKitchenBaseRun(length, cfg, mats, opts = {}) {
    const g = new THREE.Group();
    const L = Math.max(0.5, length);
    const D = Math.max(0.35, Math.min(0.90, (Number(cfg.base?.fondoCm) || 60) / 100));
    const zocH = 0.10;
    const baseTotalH = Math.max(0.75, Math.min(1.05, (Number(cfg.base?.alturaCm) || 90) / 100));
    const bodyH = Math.max(0.55, baseTotalH - zocH - 0.04);
    const baseY = zocH + bodyH / 2;
    const doorT = cfg.grosor === 15 ? 0.016 : 0.019;
    const panelT = 0.016;
    const boxD = D - doorT;
    const boxCenterZ = -doorT / 2;

    const cornerL = Math.max(0, Math.min(L - 0.35, Number(opts.cornerLeft) || 0));
    const cornerR = Math.max(0, Math.min(L - cornerL - 0.35, Number(opts.cornerRight) || 0));
    const openStart = -L / 2 + cornerL;
    const openEnd = L / 2 - cornerR;
    const openW = Math.max(0.35, openEnd - openStart);
    const openCenter = (openStart + openEnd) / 2;

    // Zócalo retraído
    addBox(g, L - 0.008, zocH, D - 0.07, 0, zocH / 2, -0.025, mats.zocalo, true, true);

    // Esquinas ciegas cerradas (tras tramos perpendiculares en L o U)
    if (cornerL > 0.01) {
      addBox(g, cornerL, bodyH, boxD, -L / 2 + cornerL / 2, baseY, boxCenterZ, mats.baseStruct);
    }
    if (cornerR > 0.01) {
      addBox(g, cornerR, bodyH, boxD, L / 2 - cornerR / 2, baseY, boxCenterZ, mats.baseStruct);
    }

    const gap = 0.006;
    const golaH = cfg.apertura === 'gola' ? 0.028 : 0;
    const customMods = Array.isArray(opts.modules) && opts.modules.length > 0 ? opts.modules : null;
    const bays = [];
    if (customMods) {
      const getW = (m) => Math.max(0.20, (Number(m.widthCm ?? m.w) || 60) / 100);
      const rawSum = customMods.reduce((s, m) => s + getW(m), 0);
      const scaleW = rawSum > 0.01 ? (openW / rawSum) : 1;
      let curX = openStart;
      customMods.forEach((m) => {
        const bw = Math.max(0.20, getW(m) * scaleW);
        const top = m.top || (m.type === 'lavaplatos' ? 'lavaplatos' : (m.type === 'encimera' ? 'encimera' : null));
        const drawers = Math.min(4, Math.max(0, Number(m.drawers) || (m.type === 'cajonero' || m.type === 'cajonera' ? 3 : 0)));
        bays.push({ x0: curX, x1: curX + bw, cx: curX + bw / 2, w: bw, type: m.type || 'base', top, drawers, doorSide: m.doorSide || null });
        curX += bw;
      });
    } else {
      const modCount = Math.max(1, Math.round(openW / 0.56));
      const modW = openW / modCount;
      const drawerIdx = modCount >= 2
        ? (opts.drawerSide === 'left' ? 0 : modCount - 1)
        : -1;
      for (let i = 0; i < modCount; i++) {
        const b0 = openStart + modW * i;
        bays.push({ x0: b0, x1: b0 + modW, cx: b0 + modW / 2, w: modW, type: i === drawerIdx ? 'cajonero' : 'base', top: null, drawers: i === drawerIdx ? 3 : 0 });
      }
    }

    const dividers = [];
    const bayBounds = [];
    const skipShelfBays = [];
    bays.forEach((b, i) => {
      bayBounds.push([b.x0, b.x1]);
      if (i > 0) dividers.push(b.x0);
      if (b.drawers >= 3 || b.type === 'cajonero' || b.type === 'hueco_base' || b.type === 'libre' || b.type === 'horno') skipShelfBays.push(i);
    });
    addHollowCarcass(g, openW, bodyH, boxD, openCenter, baseY, boxCenterZ, mats.baseStruct, panelT, {
      openTop: true,
      shelves: 1,
      dividers,
      bayBounds,
      skipShelfBays,
    });

    // Panel trasero acabado (en península de U o tramo paralelo)
    if (opts.finishedBack) {
      addBox(g, L, bodyH, 0.018, 0, baseY, -D / 2 - 0.009, mats.baseDoor);
    }

    if (golaH) {
      addBox(g, openW - 0.004, golaH, 0.022, openCenter, zocH + bodyH - golaH / 2, D / 2 - 0.014, mats.metalDark, false, true);
    }

    const frontZ = D / 2 + 0.001;
    const handleBase = { apertura: cfg.apertura, handleMat: mats.handle, seamMat: mats.seam };
    const sinkBays = [];
    const cookBays = [];

    bays.forEach((b, i) => {
      if (b.top === 'lavaplatos') sinkBays.push(b);
      if (b.top === 'encimera') cookBays.push(b);
      if (b.type === 'hueco_base' || b.type === 'libre') return;
      const mx = b.cx;
      const fw = Math.max(0.18, b.w - gap);
      const drawers = Math.min(4, Math.max(0, Number(b.drawers) || 0));
      if (b.type === 'horno') {
        const ovenH = Math.max(0.45, bodyH - golaH - 0.08);
        const ovenY = zocH + ovenH / 2 + 0.05;
        addBox(g, fw - 0.01, ovenH, 0.022, mx, ovenY, frontZ + 0.004, mats.metalDark, true, true);
        addBox(g, Math.max(0.18, fw - 0.10), Math.max(0.24, ovenH - 0.18), 0.012, mx, ovenY - 0.02, frontZ + 0.014, mats.steelDark, false, false);
        addBox(g, Math.max(0.18, fw - 0.14), 0.016, 0.026, mx, ovenY + ovenH / 2 - 0.09, frontZ + 0.022, mats.handle, false, false);
      } else if (drawers >= 3) {
        const availH = bodyH - golaH - gap * (drawers - 1);
        const stepH = availH / drawers;
        for (let di = 0; di < drawers; di++) {
          const cy = zocH + di * (stepH + gap) + stepH / 2;
          const dist = Math.max(0.18, 0.35 - di * 0.05);
          addDrawerBox(g, fw, stepH - 0.003, doorT, 0.42, mx, cy, frontZ, mats.baseDoor, mats.baseStruct, handleBase, dist, di * 0.03);
        }
      } else if (drawers > 0) {
        // 1 or 2 individual top drawers + hinged door(s) below
        const availH = bodyH - golaH - 0.004;
        const drH = Math.min(0.19, availH * 0.25);
        const topAreaH = drawers * drH + (drawers - 1) * gap;
        for (let di = 0; di < drawers; di++) {
          const cy = zocH + availH - drH / 2 - di * (drH + gap);
          const dist = 0.22 + di * 0.05;
          addDrawerBox(g, fw, drH - 0.003, doorT, 0.42, mx, cy, frontZ, mats.baseDoor, mats.baseStruct, handleBase, dist, di * 0.03);
        }
        const dh = Math.max(0.24, availH - topAreaH - gap);
        const dy = zocH + dh / 2;
        if (b.w >= 0.55) {
          const halfW = (b.w - gap * 2) / 2;
          addHingedDoor(g, halfW, dh, doorT, b.x0 + gap / 2 + halfW / 2, dy, frontZ, 'left', 1.24, mats.baseDoor,
            { ...handleBase, length: 0.14, yLocal: dh / 2 - 0.10 }, (i % 3) * 0.025);
          addHingedDoor(g, halfW, dh, doorT, b.x1 - gap / 2 - halfW / 2, dy, frontZ, 'right', 1.24, mats.baseDoor,
            { ...handleBase, length: 0.14, yLocal: dh / 2 - 0.10 }, (i % 3) * 0.025 + 0.02);
        } else {
          const hingeSide = b.doorSide === 'left' ? 'right' : (b.doorSide === 'right' ? 'left' : (i % 2 === 0 ? 'left' : 'right'));
          addHingedDoor(g, fw, dh, doorT, mx, dy, frontZ, hingeSide, 1.28, mats.baseDoor,
            { ...handleBase, length: 0.14, yLocal: dh / 2 - 0.10 }, (i % 3) * 0.025);
        }
      } else {
        const dh = bodyH - golaH - 0.004;
        const dy = zocH + dh / 2;
        if (customMods && b.w >= 0.55) {
          const halfW = (b.w - gap * 2) / 2;
          addHingedDoor(g, halfW, dh, doorT, b.x0 + gap / 2 + halfW / 2, dy, frontZ, 'left', 1.24, mats.baseDoor,
            { ...handleBase, length: 0.14, yLocal: dh / 2 - 0.12 }, (i % 3) * 0.025);
          addHingedDoor(g, halfW, dh, doorT, b.x1 - gap / 2 - halfW / 2, dy, frontZ, 'right', 1.24, mats.baseDoor,
            { ...handleBase, length: 0.14, yLocal: dh / 2 - 0.12 }, (i % 3) * 0.025 + 0.02);
        } else {
          let hingeSide = b.doorSide === 'left' ? 'right' : (b.doorSide === 'right' ? 'left' : (i % 2 === 0 ? 'left' : 'right'));
          if (!b.doorSide && (cornerL > 0 || opts.cornerAdjLeft) && i === 0) hingeSide = 'right';
          if (!b.doorSide && (cornerR > 0 || opts.cornerAdjRight) && i === bays.length - 1) hingeSide = 'left';
          addHingedDoor(
            g, fw, dh, doorT, mx, dy, frontZ, hingeSide, 1.28, mats.baseDoor,
            { ...handleBase, length: 0.14, yLocal: dh / 2 - 0.12 },
            (i % 3) * 0.025
          );
        }
      }
    });

    // Cubierta + salpicadero
    const topBaseY = zocH + bodyH;
    let topSurfaceY = topBaseY;
    if (cfg.cubierta?.enabled) {
      const regMap = { ninguno: 0.022, '4cm': 0.04, '6cm': 0.06 };
      const topT = regMap[cfg.cubierta.regrueso] || 0.022;
      const topD = D + 0.022;
      const tLeft = opts.trimLeft || 0;
      const tRight = opts.trimRight || 0;
      const cW = Math.max(0.1, L - tLeft - tRight);
      const cX = (tLeft - tRight) / 2;
      addBox(g, cW, topT, topD, cX, topBaseY + topT / 2, 0.011, mats.counter, true, true, 0.85);
      topSurfaceY = topBaseY + topT;

      if (!opts.noSplash) {
        const sp = cfg.cubierta.salpicadero || 'sanitario';
        const extL = opts.splashExtendLeft || 0;
        const extR = opts.splashExtendRight || 0;
        const spW = L + extL + extR;
        const spX = (extR - extL) / 2;
        if (sp === 'sanitario') {
          addBox(g, spW, 0.095, 0.018, spX, topSurfaceY + 0.0475, -D / 2 + 0.009, mats.counter, false, true, 0.85);
        } else if (sp === 'completo') {
          addBox(g, spW, 0.62, 0.016, spX, topSurfaceY + 0.31, -D / 2 + 0.008, mats.counter, false, true, 0.85);
        }
      }
    }

    const placeSinkAt = (sx, maxW = 0.54, forceFaucet = false) => {
      const sw = Math.min(0.56, Math.max(0.32, maxW - 0.08));
      addBox(g, sw, 0.018, 0.42, sx, topSurfaceY + 0.009, -0.02, mats.steel, false, true);
      addBox(g, sw - 0.06, 0.020, 0.35, sx, topSurfaceY + 0.011, -0.02, mats.steelDark, false, false);
      if (forceFaucet || opts.showFaucet !== false) {
        addCyl(g, 0.015, 0.017, 0.26, sx, topSurfaceY + 0.13, -0.23, mats.handle, 14);
        addBox(g, 0.020, 0.020, 0.15, sx, topSurfaceY + 0.26, -0.165, mats.handle, true, false);
        addCyl(g, 0.012, 0.012, 0.055, sx, topSurfaceY + 0.23, -0.095, mats.handle, 12);
      }
    };
    const placeCooktopAt = (cx, maxW = 0.60) => {
      const cw = Math.min(0.60, Math.max(0.42, maxW - 0.08));
      addBox(g, cw, 0.012, 0.48, cx, topSurfaceY + 0.008, 0.0, mats.glassDark, false, true);
      const ringMat = makeSimpleMat(0x52555e, 0.4, 0.3);
      [[-0.14, -0.10, 0.085], [0.14, -0.10, 0.070], [-0.14, 0.10, 0.068], [0.14, 0.10, 0.092]].forEach(([rx, rz, rad]) => {
        const ring = new THREE.Mesh(new THREE.RingGeometry(rad * 0.76, rad, 22), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(cx + rx * (cw / 0.60), topSurfaceY + 0.015, rz);
        g.add(ring);
      });
    };

    if (customMods) {
      sinkBays.forEach((b) => placeSinkAt(b.cx, b.w, true));
      cookBays.forEach((b) => placeCooktopAt(b.cx, b.w));
    } else {
      if (opts.showSink && openW >= 0.80) {
        placeSinkAt(openStart + openW * (opts.showCooktop ? 0.28 : 0.45), 0.54);
      }
      if (opts.showCooktop && openW >= 0.80) {
        placeCooktopAt(openStart + openW * (opts.showSink ? 0.72 : 0.55), Math.min(0.60, openW * 0.48));
      }
    }

    return g;
  }

  // Tramo de muebles aéreos (+X = largo, +Z = frente, local z ∈ [-0.175, +0.175])
  function buildKitchenUpperRun(length, cfg, mats, opts = {}) {
    const g = new THREE.Group();
    const L = Math.max(0.35, length);
    const D = 0.35;
    const wallH = Math.max(1.8, Math.min(4.0, (Number(cfg.roomLayout?.ceilingCm) || 260) / 100));
    const baseBottom = Math.max(1.0, Math.min(wallH - 0.30, (Number(cfg.aereos?.alturaPisoCm) || 150) / 100));
    const H = cfg.aereos?.alTecho ? Math.max(0.28, wallH - baseBottom) : 0.72;
    const doorT = 0.018;
    const panelT = 0.016;
    const boxD = D - doorT;
    const boxCenterZ = -doorT / 2;

    const cornerL = Math.max(0, Math.min(L - 0.25, Number(opts.cornerLeft) || 0));
    const cornerR = Math.max(0, Math.min(L - cornerL - 0.25, Number(opts.cornerRight) || 0));
    const openStart = -L / 2 + cornerL;
    const openEnd = L / 2 - cornerR;
    const openW = Math.max(0.25, openEnd - openStart);
    const openCenter = (openStart + openEnd) / 2;

    if (cornerL > 0.01) {
      addBox(g, cornerL, H, boxD, -L / 2 + cornerL / 2, baseBottom + H / 2, boxCenterZ, mats.upperStruct);
    }
    if (cornerR > 0.01) {
      addBox(g, cornerR, H, boxD, L / 2 - cornerR / 2, baseBottom + H / 2, boxCenterZ, mats.upperStruct);
    }

    const gap = 0.006;
    const frontZ = D / 2 + 0.001;
    const handleBase = { apertura: cfg.apertura, handleMat: mats.handle, seamMat: mats.seam, uneroBottom: true };
    const customMods = Array.isArray(opts.modules) && opts.modules.length > 0 ? opts.modules : null;

    if (customMods) {
      const getW = (m) => Math.max(0.20, (Number(m.widthCm ?? m.w) || 60) / 100);
      const rawSum = customMods.reduce((s, m) => s + getW(m), 0);
      const scaleW = rawSum > 0.01 ? (openW / rawSum) : 1;
      let curX = openStart;
      customMods.forEach((m, i) => {
        const mw = Math.max(0.20, getW(m) * scaleW);
        const mx = curX + mw / 2;
        if (m.type === 'campana') {
          const ductW = Math.min(0.26, mw * 0.42);
          const hoodH = 0.14;
          addBox(g, Math.max(0.28, mw - 0.02), hoodH, D - 0.02, mx, baseBottom + hoodH / 2, 0.0, mats.steel, true, true);
          addBox(g, ductW, Math.max(0.22, H - hoodH), 0.22, mx, baseBottom + hoodH + Math.max(0.22, H - hoodH) / 2, -0.05, mats.steel, true, true);
        } else if (m.type === 'vitrina') {
          addHollowCarcass(g, mw - 0.002, H, boxD, mx, baseBottom + H / 2, boxCenterZ, mats.upperStruct, panelT, {
            shelves: cfg.aereos?.alTecho ? 2 : 1,
          });
          const glassMat = new THREE.MeshStandardMaterial({ color: 0xe6eff4, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.35 });
          addBox(g, Math.max(0.18, mw - 0.06), Math.max(0.20, H - 0.06), 0.008, mx, baseBottom + H / 2, frontZ, glassMat, false, false);
        } else if (m.type !== 'hueco' && m.type !== 'libre') {
          addHollowCarcass(g, mw - 0.002, H, boxD, mx, baseBottom + H / 2, boxCenterZ, mats.upperStruct, panelT, {
            shelves: cfg.aereos?.alTecho ? 2 : 1,
          });
          if (m.type === 'microondas') {
            addBox(g, Math.max(0.22, mw - 0.06), 0.30, 0.02, mx, baseBottom + 0.18, frontZ, mats.metalDark, true, false);
            addBox(g, Math.max(0.16, mw - 0.16), 0.20, 0.012, mx - 0.02, baseBottom + 0.18, frontZ + 0.01, mats.steelDark, false, false);
          } else {
            const addUpperDoors = (cx, fw, hingeSide, delay) => {
              if (cfg.aereos?.alTecho) {
                const lowerH = 0.70;
                const altilloH = Math.max(0.16, H - lowerH - gap);
                addHingedDoor(g, fw, lowerH, doorT, cx, baseBottom + lowerH / 2, frontZ, hingeSide, 1.24, mats.upperDoor,
                  { ...handleBase, length: 0.12, yLocal: -lowerH / 2 + 0.10 }, delay);
                addHingedDoor(g, fw, altilloH, doorT, cx, baseBottom + lowerH + gap + altilloH / 2, frontZ, hingeSide, 1.15, mats.upperDoor,
                  null, delay + 0.04);
              } else {
                addHingedDoor(g, fw, H - 0.004, doorT, cx, baseBottom + H / 2, frontZ, hingeSide, 1.24, mats.upperDoor,
                  { ...handleBase, length: 0.12, yLocal: -H / 2 + 0.10 }, delay);
              }
            };
            if (mw >= 0.55) {
              const halfW = (mw - gap * 2) / 2;
              addUpperDoors(curX + gap / 2 + halfW / 2, halfW, 'left', (i % 3) * 0.025);
              addUpperDoors(curX + mw - gap / 2 - halfW / 2, halfW, 'right', (i % 3) * 0.025 + 0.02);
            } else {
              let hingeSide = i % 2 === 0 ? 'left' : 'right';
              if ((cornerL > 0 || opts.cornerAdjLeft) && i === 0) hingeSide = 'right';
              if ((cornerR > 0 || opts.cornerAdjRight) && i === customMods.length - 1) hingeSide = 'left';
              addUpperDoors(mx, Math.max(0.18, mw - gap), hingeSide, (i % 3) * 0.025);
            }
          }
          if (cfg.led?.aereos) {
            addBox(g, Math.max(0.12, mw - 0.06), 0.012, 0.022, mx, baseBottom - 0.006, -0.04, mats.ledGlow, false, false);
          }
        }
        curX += mw;
      });
      if (cfg.led?.aereos && customMods.some((m) => m.type !== 'hueco')) {
        const pt = new THREE.PointLight(0xffdfb0, 0.72, 2.6, 1.6);
        pt.position.set(0, baseBottom - 0.08, 0.08);
        g.add(pt);
      }
      return g;
    }

    const modCount = Math.max(1, Math.round(openW / 0.56));
    const modW = openW / modCount;
    const dividers = [];
    for (let i = 1; i < modCount; i++) dividers.push(openStart + modW * i);
    addHollowCarcass(g, openW, H, boxD, openCenter, baseBottom + H / 2, boxCenterZ, mats.upperStruct, panelT, {
      shelves: cfg.aereos?.alTecho ? 2 : 1,
      dividers,
    });

    for (let i = 0; i < modCount; i++) {
      const mx = openStart + modW * (i + 0.5);
      const fw = Math.max(0.18, modW - gap);
      let hingeSide = i % 2 === 0 ? 'left' : 'right';
      if ((cornerL > 0 || opts.cornerAdjLeft) && i === 0) hingeSide = 'right';
      if ((cornerR > 0 || opts.cornerAdjRight) && i === modCount - 1) hingeSide = 'left';
      const delay = (i % 3) * 0.025;

      if (cfg.aereos?.alTecho) {
        const lowerH = 0.70;
        const altilloH = Math.max(0.16, H - lowerH - gap);
        addHingedDoor(g, fw, lowerH, doorT, mx, baseBottom + lowerH / 2, frontZ, hingeSide, 1.24, mats.upperDoor,
          { ...handleBase, length: 0.12, yLocal: -lowerH / 2 + 0.10 }, delay);
        addHingedDoor(g, fw, altilloH, doorT, mx, baseBottom + lowerH + gap + altilloH / 2, frontZ, hingeSide, 1.15, mats.upperDoor,
          null, delay + 0.04);
      } else {
        addHingedDoor(g, fw, H - 0.004, doorT, mx, baseBottom + H / 2, frontZ, hingeSide, 1.24, mats.upperDoor,
          { ...handleBase, length: 0.12, yLocal: -H / 2 + 0.10 }, delay);
      }
    }

    // Iluminación LED bajo aéreos
    if (cfg.led?.aereos) {
      addBox(g, L - 0.06, 0.012, 0.022, 0, baseBottom - 0.006, -0.04, mats.ledGlow, false, false);
      const pt = new THREE.PointLight(0xffdfb0, 0.72, 2.6, 1.6);
      pt.position.set(0, baseBottom - 0.08, 0.08);
      g.add(pt);
    }
    return g;
  }

  function wallMaterial() {
    return makeSimpleMat(currentTheme === 'dark' ? 0x26272b : 0xf4f3ef, 0.94, 0.0);
  }

  // Muros compactos a ras del mueble (sin volados): en lineal solo muro de fondo
  function buildSnugCocinaWalls({ rightX, backZ, leftMostX, rightLen, leftLen = 0 }) {
    disposeGroup(roomGroup);
    const wallMat = wallMaterial();
    const t = ROOM.WALL_T;
    const pad = ROOM.WALL_PAD;
    const h = ROOM.COCINA_WALL_H;
    const backWallRight = rightLen > 0 ? (rightX + t) : (rightX + pad);
    const backWallLeft = leftLen > 0 ? (leftMostX - t) : leftMostX;
    const backW = Math.max(1.2, backWallRight - backWallLeft);
    addBox(roomGroup, backW, h, t, (backWallLeft + backWallRight) / 2, h / 2, backZ - t / 2, wallMat, false, true);

    if (rightLen > 0) {
      const rightD = 0.60 + rightLen + pad + t;
      addBox(roomGroup, t, h, rightD, rightX + t / 2, h / 2, backZ - t + rightD / 2, wallMat, false, true);
    } else if (leftLen > 0) {
      const leftD = 0.60 + leftLen + pad + t;
      addBox(roomGroup, t, h, leftD, leftMostX - t / 2, h / 2, backZ - t + leftD / 2, wallMat, false, true);
    }
  }

  function buildSnugBackWall({ rightX, backZ, width, height, depth = 0.60 }) {
    disposeGroup(roomGroup);
    const wallMat = wallMaterial();
    const t = ROOM.WALL_T;
    const backWallRight = rightX;
    const backWallLeft = rightX - width - t;
    const wallW = Math.max(1.0, backWallRight - backWallLeft);
    addBox(roomGroup, wallW, height, t, (backWallLeft + backWallRight) / 2, height / 2, backZ - t / 2, wallMat, false, true);

    const sideD = depth + t;
    addBox(roomGroup, t, height, sideD, rightX - width - t / 2, height / 2, backZ - t + sideD / 2, wallMat, false, true);
  }

  function buildCocina(f) {
    const group = new THREE.Group();
    const b = f.base || {};
    const a = f.aereos || {};
    const c = f.cubierta || {};
    const tor = f.torre || {};
    const isl = f.isla || {};
    const acc = f.accesorios || {};

    const baseStruct = resolveCatalogMat('melaminas', b.estructuraMat);
    const baseDoor = resolveCatalogMat('melaminas', b.puertasMat);
    const upperStruct = resolveCatalogMat('melaminas', a.estructuraMat || b.estructuraMat);
    const upperDoor = resolveCatalogMat('melaminas', a.puertasMat || b.puertasMat);
    const counter = resolveCatalogMat('cubiertas', c.matId);

    const mats = {
      baseStruct,
      baseDoor,
      upperStruct,
      upperDoor,
      counter,
      zocalo: zocaloMaterial(f.zocalo || 'pvc', baseStruct),
      handle: makeSimpleMat(0x232428, 0.35, 0.75),
      metalDark: makeSimpleMat(0x3a3c42, 0.35, 0.7),
      seam: makeSimpleMat(0x1f2024, 0.85, 0.05),
      steel: makeSimpleMat(0xcbd0d6, 0.25, 0.86),
      steelDark: makeSimpleMat(0x899099, 0.32, 0.75),
      glassDark: makeSimpleMat(0x181a1f, 0.12, 0.35),
      ledGlow: new THREE.MeshStandardMaterial({ color: 0xfff0d4, emissive: 0xffd28a, emissiveIntensity: 2.4, roughness: 0.2 }),
    };

    const totalBase = Math.max(0.5, Math.min(20.0, Number(b.ml) || 3.0));
    const totalUpper = a.enabled ? Math.max(0.5, Math.min(20.0, Number(a.ml) || 2.5)) : 0;
    const layout = f.layout || 'L';
    const showSink = (Number(acc.lavaplatos) || 0) > 0;
    const showFaucet = (Number(acc.griferia) || 0) > 0 || showSink;
    const showCooktop = (Number(acc.encimera) || 0) > 0;

    const modWalls = (f.wallMod && typeof f.wallMod === 'object' && Object.keys(f.wallMod).length)
      ? f.wallMod
      : (f.modulos && f.modulos.walls ? f.modulos.walls : null);
    const sumModM = (arr) => (Array.isArray(arr) ? arr.reduce((s, m) => s + Math.max(0.25, (Number(m.w) || 60) / 100), 0) : 0);

    // Modo Cuaderno de Layout (paredes ortogonales dibujadas por el usuario + refri + espacios libres + puntos + isla)
    if (f.roomLayout && Array.isArray(f.roomLayout.walls)) {
      disposeGroup(roomGroup);
      const rl = f.roomLayout;
      const walls = rl.walls;
      const wallMat = wallMaterial();
      const t = ROOM.WALL_T;
      const h = Math.max(1.8, Math.min(4.0, (Number(rl.ceilingCm) || 260) / 100));
      const aguaMat = makeSimpleMat(0x2563eb, 0.35, 0.2);
      const luzMat = makeSimpleMat(0xf59e0b, 0.35, 0.2);
      const gasMat = makeSimpleMat(0x16a34a, 0.35, 0.2);
      const desagueMat = makeSimpleMat(0x0891b2, 0.35, 0.25);
      const winGlassMat = new THREE.MeshStandardMaterial({ color: 0xbfe0f5, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.65 });
      const plateMat = makeSimpleMat(0xf8f8f6, 0.5, 0.05);

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      walls.forEach((w) => {
        minX = Math.min(minX, Number(w.x1) || 0, Number(w.x2) || 0);
        maxX = Math.max(maxX, Number(w.x1) || 0, Number(w.x2) || 0);
        minY = Math.min(minY, Number(w.y1) || 0, Number(w.y2) || 0);
        maxY = Math.max(maxY, Number(w.y1) || 0, Number(w.y2) || 0);
      });
      if (rl.island) {
        const iw = rl.island.rot ? (Number(rl.island.depthCm) || 80) : (Number(rl.island.lengthCm) || 180);
        const ih = rl.island.rot ? (Number(rl.island.lengthCm) || 180) : (Number(rl.island.depthCm) || 80);
        minX = Math.min(minX, (Number(rl.island.x) || 0) - iw / 2);
        maxX = Math.max(maxX, (Number(rl.island.x) || 0) + iw / 2);
        minY = Math.min(minY, (Number(rl.island.y) || 0) - ih / 2);
        maxY = Math.max(maxY, (Number(rl.island.y) || 0) + ih / 2);
      }
      const cx = Number.isFinite(minX) ? (minX + maxX) / 2 : 0;
      const cy = Number.isFinite(minY) ? (minY + maxY) / 2 : 0;
      const nearCm = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by) < 12;

      const splitByObstacles = (s0, s1, obstacles, minSeg) => {
        let segs = [{ s0, s1 }];
        obstacles.forEach((ob) => {
          const next = [];
          segs.forEach((seg) => {
            if (ob.s1 <= seg.s0 + 0.01 || ob.s0 >= seg.s1 - 0.01) {
              next.push(seg);
            } else {
              if (ob.s0 - seg.s0 >= minSeg) next.push({ s0: seg.s0, s1: ob.s0 });
              if (seg.s1 - ob.s1 >= minSeg) next.push({ s0: ob.s1, s1: seg.s1 });
            }
          });
          segs = next;
        });
        return segs.filter((seg) => seg.s1 - seg.s0 >= minSeg);
      };

      // Esquinas interiores entre paredes con muebles (descuento 60 cm base / 35 cm aéreo en el segundo muro)
      const furnWalls = walls
        .map((w, idx) => ({ w, idx }))
        .filter((x) => x.w.hasFurniture)
        .sort((x, y) => {
          const ox = Number(x.w.furnOrder) || 0;
          const oy = Number(y.w.furnOrder) || 0;
          if (ox && oy && ox !== oy) return ox - oy;
          if (ox && !oy) return -1;
          if (!ox && oy) return 1;
          return x.idx - y.idx;
        })
        .map((x) => x.w);
      const cornerBase = {};
      const cornerUpper = {};
      furnWalls.forEach((w) => { cornerBase[w.id] = { start: 0, end: 0 }; cornerUpper[w.id] = { start: 0, end: 0 }; });
      const wDir = (w) => {
        const dx = (Number(w.x2) || 0) - (Number(w.x1) || 0);
        const dy = (Number(w.y2) || 0) - (Number(w.y1) || 0);
        const L = Math.hypot(dx, dy) || 1;
        return { tx: dx / L, ty: dy / L, lenCm: L };
      };
      const wNorm = (w) => {
        const { tx, ty } = wDir(w);
        const s = w.side === -1 ? -1 : 1;
        return { nx: -ty * s, ny: tx * s };
      };
      const sortByOrder = (list, field) => list
        .map((w, idx) => ({ w, idx }))
        .sort((x, y) => {
          const ox = Number(x.w[field]) || 0;
          const oy = Number(y.w[field]) || 0;
          if (ox && oy && ox !== oy) return ox - oy;
          if (ox && !oy) return -1;
          if (!ox && oy) return 1;
          return x.idx - y.idx;
        })
        .map((x) => x.w);
      const upperWalls = sortByOrder(
        walls.filter((w) => (w.hasUpper !== undefined ? !!w.hasUpper : !!w.hasFurniture)),
        'upperOrder'
      );
      upperWalls.forEach((w) => { cornerUpper[w.id] = { start: 0, end: 0 }; });
      const fillCorners = (list, targetMap, trimM) => {
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const wa = list[i];
            const wb = list[j];
            const da = wDir(wa);
            const db = wDir(wb);
            if (Math.abs(da.tx * db.tx + da.ty * db.ty) > 0.2) continue;
            const na = wNorm(wa);
            const nb = wNorm(wb);
            let shared = null;
            if (nearCm(wa.x1, wa.y1, wb.x1, wb.y1)) shared = { bEnd: 'start', vx: wb.x1, vy: wb.y1 };
            else if (nearCm(wa.x1, wa.y1, wb.x2, wb.y2)) shared = { bEnd: 'end', vx: wb.x2, vy: wb.y2 };
            else if (nearCm(wa.x2, wa.y2, wb.x1, wb.y1)) shared = { bEnd: 'start', vx: wb.x1, vy: wb.y1 };
            else if (nearCm(wa.x2, wa.y2, wb.x2, wb.y2)) shared = { bEnd: 'end', vx: wb.x2, vy: wb.y2 };
            if (!shared) continue;
            const amx = (wa.x1 + wa.x2) / 2 - shared.vx;
            const amy = (wa.y1 + wa.y2) / 2 - shared.vy;
            const bmx = (wb.x1 + wb.x2) / 2 - shared.vx;
            const bmy = (wb.y1 + wb.y2) / 2 - shared.vy;
            if (na.nx * bmx + na.ny * bmy > 0 && nb.nx * amx + nb.ny * amy > 0) {
              targetMap[wb.id][shared.bEnd] = trimM;
            }
          }
        }
      };
      fillCorners(furnWalls, cornerBase, 0.60);
      fillCorners(upperWalls, cornerUpper, 0.35);

      // Calcular reparto proporcional de aéreos si no hay modulos por pared
      const usableList = furnWalls.map((w) => {
        const lenM = wDir(w).lenCm / 100;
        const cb = cornerBase[w.id] || { start: 0, end: 0 };
        const frW = (rl.fridge && rl.fridge.wallId === w.id) ? ((Number(rl.fridge.widthCm) || 80) / 100) : 0;
        return Math.max(0, lenM - cb.start - cb.end - frW);
      });
      const sumUsableM = usableList.reduce((s, x) => s + x, 0) || 1;
      let remUpperM = totalUpper;

      let sinkPlacedAuto = false;
      let cookPlacedAuto = false;

      walls.forEach((w) => {
        const { tx, ty, lenCm } = wDir(w);
        const lenM = Math.max(0.4, lenCm / 100);
        const { nx, ny } = wNorm(w);
        const rotY = Math.atan2(nx, ny);
        const p1x = ((Number(w.x1) || 0) - cx) / 100;
        const p1z = ((Number(w.y1) || 0) - cy) / 100;
        const midX = p1x + tx * (lenM / 2);
        const midZ = p1z + ty * (lenM / 2);

        // 1. Muro 3D (con ligero solape +t en extremos para cerrar esquinas)
        const wallMeshG = new THREE.Group();
        addBox(wallMeshG, lenM + t, h, t, 0, h / 2, -t / 2, wallMat, false, true);
        wallMeshG.rotation.y = rotY;
        wallMeshG.position.set(midX, 0, midZ);
        roomGroup.add(wallMeshG);

        // 2. Refrigerador y espacios libres en esta pared
        const obstacles = [];
        let fridgeSeg = null;
        if (rl.fridge && rl.fridge.wallId === w.id) {
          const fwM = Math.max(0.55, Math.min(lenM, (Number(rl.fridge.widthCm) || 80) / 100));
          const fOffM = Math.max(0, Math.min(lenM - fwM, (Number(rl.fridge.offsetCm) || 0) / 100));
          fridgeSeg = { s0: fOffM, s1: fOffM + fwM };
          obstacles.push(fridgeSeg);
          const fg = new THREE.Group();
          const fH = Math.max(1.20, Math.min(2.35, (Number(rl.fridge.heightCm) || 180) / 100));
          const fD = Math.max(0.50, Math.min(0.95, (Number(rl.fridge.depthCm) || 70) / 100));
          const lowH = Math.max(0.38, fH * 0.32);
          const topH = Math.max(0.60, fH - lowH - 0.05);
          addBox(fg, fwM - 0.02, fH, fD - 0.03, 0, fH / 2, -0.015, mats.steelDark);
          // Puerta inferior (freezer) y superior (frigorífico)
          addBox(fg, fwM - 0.03, lowH, 0.026, 0, lowH / 2 + 0.02, fD / 2 - 0.013, mats.steel);
          addBox(fg, fwM - 0.03, topH, 0.026, 0, lowH + 0.04 + topH / 2, fD / 2 - 0.013, mats.steel);
          addBox(fg, 0.016, Math.min(0.38, topH * 0.4), 0.024, fwM / 2 - 0.07, lowH + 0.04 + topH * 0.45, fD / 2 + 0.012, mats.handle, false, false);
          addBox(fg, 0.016, Math.min(0.24, lowH * 0.5), 0.024, fwM / 2 - 0.07, lowH * 0.55, fD / 2 + 0.012, mats.handle, false, false);
          fg.rotation.y = rotY;
          const fMid = fOffM + fwM / 2;
          fg.position.set(p1x + tx * fMid + nx * (fD / 2), 0, p1z + ty * fMid + ny * (fD / 2));
          group.add(fg);

          // Mueble superior opcional encima del refrigerador
          if (rl.fridge.overCabinet) {
            const topY = (a.enabled && a.alTecho) ? h : Math.max(2.18, fH + 0.36);
            const cabH = topY - (fH + 0.03);
            if (cabH >= 0.20) {
              const cabD = Math.min(0.60, fD);
              const og = new THREE.Group();
              addHollowCarcass(og, fwM, cabH, cabD - 0.018, 0, fH + 0.03 + cabH / 2, -0.009, mats.baseStruct, 0.016, { shelves: cabH > 0.55 ? 1 : 0 });
              const frontZ = cabD / 2 + 0.001;
              if (fwM >= 0.65) {
                const hw = (fwM - 0.012) / 2;
                addHingedDoor(og, hw, cabH - 0.006, 0.018, -hw / 2 - 0.003, fH + 0.03 + cabH / 2, frontZ, 'left', 1.12, mats.upperDoor, { apertura: f.apertura, handleMat: mats.handle, seamMat: mats.seam, uneroBottom: true, length: 0.12, yLocal: -cabH / 2 + 0.08 }, 0.02);
                addHingedDoor(og, hw, cabH - 0.006, 0.018, hw / 2 + 0.003, fH + 0.03 + cabH / 2, frontZ, 'right', 1.12, mats.upperDoor, { apertura: f.apertura, handleMat: mats.handle, seamMat: mats.seam, uneroBottom: true, length: 0.12, yLocal: -cabH / 2 + 0.08 }, 0.04);
              } else {
                addHingedDoor(og, fwM - 0.008, cabH - 0.006, 0.018, 0, fH + 0.03 + cabH / 2, frontZ, 'left', 1.12, mats.upperDoor, { apertura: f.apertura, handleMat: mats.handle, seamMat: mats.seam, uneroBottom: true, length: 0.12, yLocal: -cabH / 2 + 0.08 }, 0.02);
              }
              og.rotation.y = rotY;
              og.position.set(p1x + tx * fMid + nx * (cabD / 2), 0, p1z + ty * fMid + ny * (cabD / 2));
              group.add(og);
            }
          }
        }
        (rl.towers || []).filter((tw) => tw.wallId === w.id).forEach((tw) => {
          const twM = Math.max(0.45, Math.min(lenM, (Number(tw.widthCm) || 60) / 100));
          const tOffM = Math.max(0, Math.min(lenM - twM, (Number(tw.offsetCm) || 0) / 100));
          obstacles.push({ s0: tOffM, s1: tOffM + twM });
          const { tg } = buildTowerGroup({ type: 'torre_hornos', w: Math.round(twM * 100), cajones: true });
          tg.rotation.y = rotY;
          const tMid = tOffM + twM / 2;
          tg.position.set(p1x + tx * tMid + nx * 0.30, 0, p1z + ty * tMid + ny * 0.30);
          group.add(tg);
        });
        (rl.windows || []).filter((win) => win.wallId === w.id).forEach((win) => {
          const wwM = Math.max(0.40, Math.min(lenM, (Number(win.widthCm) || 120) / 100));
          const wOffM = Math.max(0, Math.min(lenM - wwM, (Number(win.offsetCm) || 0) / 100));
          const sillM = Math.max(0.10, (Number(win.sillCm) ?? 110) / 100);
          const whM = Math.max(0.30, Math.min(h - sillM - 0.05, (Number(win.heightCm) || 100) / 100));
          const wg = new THREE.Group();
          addBox(wg, wwM, whM, 0.04, 0, sillM + whM / 2, 0.01, winGlassMat, false, false);
          addBox(wg, wwM + 0.06, 0.045, 0.06, 0, sillM, 0.015, mats.handle, false, false);
          addBox(wg, wwM + 0.06, 0.045, 0.06, 0, sillM + whM, 0.015, mats.handle, false, false);
          addBox(wg, 0.04, whM, 0.06, -wwM / 2, sillM + whM / 2, 0.015, mats.handle, false, false);
          addBox(wg, 0.04, whM, 0.06, wwM / 2, sillM + whM / 2, 0.015, mats.handle, false, false);
          wg.rotation.y = rotY;
          const wMid = wOffM + wwM / 2;
          wg.position.set(p1x + tx * wMid + nx * 0.012, 0, p1z + ty * wMid + ny * 0.012);
          group.add(wg);
        });
        (rl.gaps || []).filter((g) => g.wallId === w.id).forEach((g) => {
          const gwM = Math.max(0.20, Math.min(lenM, (Number(g.widthCm) || 60) / 100));
          const gOffM = Math.max(0, Math.min(lenM - gwM, (Number(g.offsetCm) || 0) / 100));
          obstacles.push({ s0: gOffM, s1: gOffM + gwM });
        });

        // 3. Puntos de agua, luz, gas y desagüe sobre esta pared (anclados a esquina A/B)
        (rl.points || []).filter((pt) => pt.wallId === w.id).forEach((pt) => {
          const distM = Math.max(0, Math.min(lenM, (Number(pt.distCm) ?? 60) / 100));
          const rawS = pt.anchor === 'end' ? (lenM - distM) : distM;
          const sM = Math.max(0.08, Math.min(lenM - 0.08, rawS));
          const defH = pt.kind === 'luz' ? 115 : (pt.kind === 'desague' ? 50 : 60);
          const isFloorMount = (pt.kind === 'desague' || pt.kind === 'gas') && pt.mount === 'floor';
          const yM = isFloorMount ? 0.02 : Math.max(0.12, Math.min(h - 0.15, (Number(pt.heightCm) || defH) / 100));
          const pg = new THREE.Group();
          if (pt.kind === 'agua') {
            addBox(pg, 0.11, 0.11, 0.012, 0, 0, 0.006, plateMat, false, false);
            addCyl(pg, 0.026, 0.026, 0.035, 0, 0, 0.022, aguaMat, 14);
          } else if (pt.kind === 'desague') {
            if (isFloorMount) {
              addBox(pg, 0.14, 0.012, 0.14, 0, 0, 0, plateMat, false, false);
              const cyl = addCyl(pg, 0.042, 0.042, 0.045, 0, 0.024, 0, desagueMat, 16);
              if (cyl) cyl.rotation.x = Math.PI / 2;
            } else {
              addBox(pg, 0.12, 0.12, 0.012, 0, 0, 0.006, plateMat, false, false);
              addCyl(pg, 0.036, 0.036, 0.04, 0, 0, 0.024, desagueMat, 16);
            }
          } else if (pt.kind === 'gas') {
            if (isFloorMount) {
              addBox(pg, 0.13, 0.012, 0.13, 0, 0, 0, plateMat, false, false);
              const cyl = addCyl(pg, 0.028, 0.028, 0.045, 0, 0.024, 0, gasMat, 14);
              if (cyl) cyl.rotation.x = Math.PI / 2;
              addBox(pg, 0.06, 0.016, 0.016, 0, 0.048, 0, gasMat, false, false);
            } else {
              addBox(pg, 0.11, 0.11, 0.012, 0, 0, 0.006, plateMat, false, false);
              addCyl(pg, 0.024, 0.024, 0.038, 0, 0, 0.024, gasMat, 14);
              addBox(pg, 0.06, 0.016, 0.016, 0, 0.03, 0.036, gasMat, false, false);
            }
          } else {
            addBox(pg, 0.12, 0.08, 0.014, 0, 0, 0.007, plateMat, false, false);
            addBox(pg, 0.08, 0.04, 0.016, 0, 0, 0.010, luzMat, false, false);
          }
          pg.rotation.y = rotY;
          const outN = isFloorMount ? 0.14 : 0.012;
          pg.position.set(p1x + tx * sM + nx * outN, yM, p1z + ty * sM + ny * outN);
          group.add(pg);
        });

        // 4. Muebles base y aéreos en paredes marcadas con muebles
        const wantUpperWall = w.hasUpper !== undefined ? !!w.hasUpper : !!w.hasFurniture;
        if (!w.hasFurniture && !wantUpperWall) return;
        const cb = cornerBase[w.id] || { start: 0, end: 0 };
        const cu = cornerUpper[w.id] || { start: 0, end: 0 };
        const wMod = modWalls ? modWalls[w.id] : null;
        const furnIdx = furnWalls.findIndex((x) => x.id === w.id);

        const orderedMods = (arr) => (arr ? (w.side === -1 ? arr.slice().reverse() : arr) : null);
        // Group positioned Modulación items (with xCm & widthCm) into contiguous non-libre runs in meters
        const groupModRuns = (arr) => {
          if (!Array.isArray(arr) || !arr.length) return null;
          if (arr[0].xCm === undefined) return null;
          const solid = arr
            .filter((m) => m && m.type !== 'libre' && m.type !== 'hueco' && m.type !== 'hueco_base')
            .slice()
            .sort((a, b) => (Number(a.xCm) || 0) - (Number(b.xCm) || 0));
          if (!solid.length) return [];
          const runs = [];
          let cur = { s0: (Number(solid[0].xCm) || 0) / 100, s1: ((Number(solid[0].xCm) || 0) + (Number(solid[0].widthCm ?? solid[0].w) || 60)) / 100, items: [solid[0]] };
          for (let k = 1; k < solid.length; k++) {
            const it = solid[k];
            const x0 = (Number(it.xCm) || 0) / 100;
            const x1 = x0 + (Number(it.widthCm ?? it.w) || 60) / 100;
            if (Math.abs(x0 - cur.s1) <= 0.025) {
              cur.s1 = x1;
              cur.items.push(it);
            } else {
              runs.push(cur);
              cur = { s0: x0, s1: x1, items: [it] };
            }
          }
          runs.push(cur);
          // Annotate paired opposite doorSide for adjacent < 55cm items
          runs.forEach((rn) => {
            let runIdx = 0;
            rn.items.forEach((it, idx) => {
              const iw = (Number(it.widthCm ?? it.w) || 60);
              if (iw >= 55 || it.type === 'horno' || (Number(it.drawers) || 0) >= 3) { runIdx = 0; return; }
              it.doorSide = it.doorSide || (runIdx % 2 === 0 ? 'right' : 'left');
              runIdx += 1;
            });
          });
          return runs;
        };

        if (w.hasFurniture) {
        const customBase = (wMod && Array.isArray(wMod.base) && wMod.base.length) ? wMod.base : null;
        const baseRuns = groupModRuns(customBase);
        const baseD = Math.max(0.35, Math.min(0.90, (Number(f.base?.fondoCm) || 60) / 100));

        if (baseRuns !== null) {
          baseRuns.forEach((rn) => {
            const segLen = Math.max(0.25, rn.s1 - rn.s0);
            const run = buildKitchenBaseRun(segLen, { ...f, grosor: b.grosor }, mats, {
              showSink: false,
              showFaucet,
              showCooktop: false,
              modules: orderedMods(rn.items),
            });
            run.rotation.y = rotY;
            const sMid = (rn.s0 + rn.s1) / 2;
            run.position.set(p1x + tx * sMid + nx * (baseD / 2), 0, p1z + ty * sMid + ny * (baseD / 2));
            group.add(run);
          });
        } else {
          // Segmentos libres de base (alrededor de refri, torres y espacios libres)
          const baseSegs = splitByObstacles(cb.start, lenM - cb.end, obstacles, 0.25);
          baseSegs.forEach((seg, si) => {
            const segLen = seg.s1 - seg.s0;
            const useMods = (si === 0 && baseSegs.length === 1) ? orderedMods(customBase) : null;
            const wantAutoSink = !useMods && showSink && !sinkPlacedAuto && segLen >= 0.80;
            const wantAutoCook = !useMods && showCooktop && !cookPlacedAuto && segLen >= 0.80;
            if (wantAutoSink) sinkPlacedAuto = true;
            if (wantAutoCook) cookPlacedAuto = true;
            const run = buildKitchenBaseRun(segLen, { ...f, grosor: b.grosor }, mats, {
              trimLeft: (si === 0 && cb.start > 0 && w.side !== -1) ? 0.022 : 0,
              trimRight: (si === 0 && cb.start > 0 && w.side === -1) ? 0.022 : 0,
              showSink: wantAutoSink,
              showFaucet,
              showCooktop: wantAutoCook,
              modules: useMods,
            });
            run.rotation.y = rotY;
            const sMid = (seg.s0 + seg.s1) / 2;
            run.position.set(p1x + tx * sMid + nx * (baseD / 2), 0, p1z + ty * sMid + ny * (baseD / 2));
            group.add(run);
          });
        }
        }

        // Aéreos en esta pared (reflejan 1:1 las posiciones exactas de Modulación si existen)
        if (wantUpperWall && a.enabled) {
          const customUp = (wMod && Array.isArray(wMod.upper) && wMod.upper.length) ? wMod.upper : null;
          const upRuns = groupModRuns(customUp);
          if (upRuns !== null) {
            upRuns.forEach((rn) => {
              const uLen = Math.max(0.25, rn.s1 - rn.s0);
              const uRun = buildKitchenUpperRun(uLen, f, mats, { modules: orderedMods(rn.items) });
              uRun.rotation.y = rotY;
              const uMid = (rn.s0 + rn.s1) / 2;
              uRun.position.set(p1x + tx * uMid + nx * 0.175, 0, p1z + ty * uMid + ny * 0.175);
              group.add(uRun);
            });
          } else {
            const uSegs = splitByObstacles(cu.start, lenM - cu.end, obstacles, 0.25);
            uSegs.forEach((seg, si) => {
              const uLen = seg.s1 - seg.s0;
              const uMods = (si === 0 && uSegs.length === 1) ? orderedMods(customUp) : null;
              const uRun = buildKitchenUpperRun(uLen, f, mats, { modules: uMods });
              uRun.rotation.y = rotY;
              const uMid = seg.s0 + uLen / 2;
              uRun.position.set(p1x + tx * uMid + nx * 0.175, 0, p1z + ty * uMid + ny * 0.175);
              group.add(uRun);
            });
          }
        }
      });

      // Isla si está presente en el layout o activa en la ficha
      if (rl.island || isl.enabled) {
        const li = rl.island;
        const id = li ? Math.max(0.5, Math.min(1.4, (Number(li.depthCm) || 80) / 100)) : (isl.estilo === 'barra' ? 0.96 : 0.80);
        const il = li ? Math.max(0.8, Math.min(4.2, (Number(li.lengthCm) || 180) / 100)) : Math.max(1.0, Math.min(4.2, Number(isl.ml) || 1.6));
        const ig = new THREE.Group();
        addBox(ig, il - 0.04, 0.10, id - 0.18, 0, 0.05, 0, mats.zocalo);
        addBox(ig, il, 0.74, id - (isl.estilo === 'barra' ? 0.22 : 0.04), 0, 0.47, isl.estilo === 'barra' ? -0.10 : 0, mats.baseDoor);
        if (isl.cubierta !== false) {
          const ct = c.regrueso === '6cm' ? 0.06 : (c.regrueso === '4cm' ? 0.04 : 0.025);
          addBox(ig, il + 0.04, ct, id + 0.02, 0, 0.84 + ct / 2, 0, mats.counter, true, true, 0.85);
        }
        if (li) {
          ig.rotation.y = li.rot ? Math.PI / 2 : 0;
          ig.position.set(((Number(li.x) || 0) - cx) / 100, 0, ((Number(li.y) || 0) - cy) / 100);
        } else {
          ig.position.set(0, 0, 1.35);
        }
        group.add(ig);
      }
      return group;
    }

    const isCorner = layout === 'L' || layout === 'U';
    const rightX = isCorner ? 1.15 : 1.50;
    const backZ = isCorner ? -1.05 : -0.80;

    let backLen = totalBase;
    let rightLen = 0;
    let leftLen = 0;
    let frontLen = 0;

    if (layout === 'L') {
      leftLen = totalBase >= 2.25 ? 1.20 : Math.max(0.60, totalBase * 0.45);
      backLen = Math.max(0.95, totalBase - leftLen);
    } else if (layout === 'U') {
      const wing = Math.min(1.35, Math.max(0.75, totalBase * 0.24));
      backLen = Math.max(1.60, totalBase - wing * 2);
      rightLen = wing;
      leftLen = wing;
    } else if (layout === 'paralela') {
      backLen = Math.max(0.80, totalBase * 0.55);
      frontLen = Math.max(0.75, totalBase - backLen);
    }

    const wFondo = modWalls?.fondo || null;
    const wDer = layout === 'U' ? (modWalls?.derecha || null) : null;
    const wIzq = layout === 'L' ? (modWalls?.derecha || modWalls?.izquierda || null) : (layout === 'U' ? (modWalls?.izquierda || null) : null);
    const wFrente = layout === 'paralela' ? (modWalls?.frente || null) : null;
    const wIsla = (isl.enabled && layout !== 'paralela') ? (modWalls?.isla || null) : null;

    if (wDer && (wDer.base || []).length) rightLen = Math.max(0.55, sumModM(wDer.base));
    if (wIzq && (wIzq.base || []).length) leftLen = Math.max(0.55, sumModM(wIzq.base));
    if (wFrente && (wFrente.base || []).length) frontLen = Math.max(0.55, sumModM(wFrente.base));
    if (wFondo && (wFondo.base || []).length) {
      const cornerSum = (rightLen > 0 ? 0.60 : 0) + (leftLen > 0 ? 0.60 : 0);
      backLen = Math.max(0.60 + cornerSum, sumModM(wFondo.base) + cornerSum);
    }

    // Tramo trasero anclado a la derecha (crece de derecha a izquierda hacia -X)
    const backRun = buildKitchenBaseRun(backLen, { ...f, grosor: b.grosor }, mats, {
      cornerRight: rightLen > 0 ? 0.60 : 0,
      cornerLeft: leftLen > 0 ? 0.60 : 0,
      drawerSide: (rightLen > 0 && leftLen === 0) ? 'left' : 'right',
      showSink,
      showFaucet,
      showCooktop,
      modules: wFondo?.base || null,
    });
    backRun.position.set(rightX - backLen / 2, 0, backZ + 0.30);
    group.add(backRun);

    // Tramo derecho (U): rotación -π/2 → local -X apunta hacia -Z (esquina trasera derecha)
    if (rightLen > 0) {
      const rightRun = buildKitchenBaseRun(rightLen, { ...f, grosor: b.grosor }, mats, {
        trimLeft: 0.022,
        splashExtendLeft: 0.582,
        drawerSide: 'right',
        cornerAdjLeft: true,
        showFaucet,
        modules: wDer?.base || null,
      });
      rightRun.rotation.y = -Math.PI / 2;
      rightRun.position.set(rightX - 0.30, 0, backZ + 0.60 + rightLen / 2);
      group.add(rightRun);
    }

    // Tramo izquierdo (L en espejo o península en U): rotación +π/2 → local +X apunta hacia -Z (esquina trasera izquierda)
    if (leftLen > 0) {
      const isMirroredL = layout === 'L';
      const leftRun = buildKitchenBaseRun(leftLen, { ...f, grosor: b.grosor }, mats, {
        trimRight: 0.022,
        noSplash: !isMirroredL,
        splashExtendRight: isMirroredL ? 0.582 : 0,
        finishedBack: !isMirroredL,
        drawerSide: 'left',
        cornerAdjRight: true,
        showFaucet,
        modules: wIzq?.base || null,
      });
      leftRun.rotation.y = Math.PI / 2;
      leftRun.position.set(rightX - backLen + 0.30, 0, backZ + 0.60 + leftLen / 2);
      group.add(leftRun);
    }

    // Frente paralelo alineado al borde derecho
    if (frontLen > 0) {
      const frontRun = buildKitchenBaseRun(frontLen, { ...f, grosor: b.grosor }, mats, {
        noSplash: true,
        finishedBack: true,
        showFaucet,
        modules: wFrente?.base || null,
      });
      frontRun.rotation.y = Math.PI;
      frontRun.position.set(rightX - frontLen / 2, 0, backZ + 2.05);
      group.add(frontRun);
    }

    // Muebles aéreos: nacen en la esquina del muro visible y se extienden a lo largo del tramo trasero
    let upperLeftmostX = Infinity;
    if (a.enabled && totalUpper > 0) {
      if (rightLen > 0) {
        const rightSpan = 0.60 + rightLen;
        const customUpRight = (wDer && Array.isArray(wDer.upper) && wDer.upper.length) ? wDer.upper : null;
        const customUpBack = (wFondo && Array.isArray(wFondo.upper) && wFondo.upper.length) ? wFondo.upper : null;
        const upBack = customUpBack
          ? Math.max(0.35, sumModM(customUpBack))
          : (modWalls ? 0 : Math.max(0, totalUpper - rightSpan > 0.05 ? Math.max(0.35, (totalUpper - rightSpan) + 0.25) : 0));
        const upRight = customUpRight
          ? Math.max(0.35, sumModM(customUpRight) + (upBack > 0 ? 0.35 : 0))
          : (modWalls ? 0 : Math.min(rightSpan, totalUpper));

        if (upRight > 0) {
          const uRight = buildKitchenUpperRun(upRight, f, mats, {
            cornerLeft: upBack > 0 ? 0.35 : 0,
            modules: customUpRight,
          });
          uRight.rotation.y = -Math.PI / 2;
          uRight.position.set(rightX - 0.175, 0, backZ + upRight / 2);
          group.add(uRight);
        }

        if (upBack > 0) {
          const upperBack = buildKitchenUpperRun(upBack, f, mats, {
            cornerAdjRight: true,
            modules: customUpBack,
          });
          upperBack.position.set(rightX - 0.35 - upBack / 2, 0, backZ + 0.175);
          group.add(upperBack);
          upperLeftmostX = rightX - 0.35 - upBack;
        } else {
          upperLeftmostX = rightX - 0.35;
        }
      } else if (leftLen > 0) {
        // Cocina en L en espejo: aéreos nacen en el ala izquierda, doblan la esquina izquierda y se extienden hacia la derecha
        const leftWallX = rightX - backLen;
        const leftSpan = 0.60 + leftLen;
        const customUpLeft = (wIzq && Array.isArray(wIzq.upper) && wIzq.upper.length) ? wIzq.upper : null;
        const customUpBack = (wFondo && Array.isArray(wFondo.upper) && wFondo.upper.length) ? wFondo.upper : null;
        const upBack = customUpBack
          ? Math.max(0.35, sumModM(customUpBack))
          : (modWalls ? 0 : Math.max(0, totalUpper - leftSpan > 0.05 ? Math.max(0.35, (totalUpper - leftSpan) + 0.25) : 0));
        const upLeft = customUpLeft
          ? Math.max(0.35, sumModM(customUpLeft) + (upBack > 0 ? 0.35 : 0))
          : (modWalls ? 0 : Math.min(leftSpan, totalUpper));

        if (upLeft > 0) {
          const uLeft = buildKitchenUpperRun(upLeft, f, mats, {
            cornerRight: upBack > 0 ? 0.35 : 0,
            modules: customUpLeft,
          });
          uLeft.rotation.y = Math.PI / 2;
          uLeft.position.set(leftWallX + 0.175, 0, backZ + upLeft / 2);
          group.add(uLeft);
        }

        if (upBack > 0) {
          const upperBack = buildKitchenUpperRun(upBack, f, mats, {
            cornerAdjLeft: true,
            modules: customUpBack,
          });
          upperBack.position.set(leftWallX + 0.35 + upBack / 2, 0, backZ + 0.175);
          group.add(upperBack);
        }
        upperLeftmostX = leftWallX;
      } else {
        const customUpBack = (wFondo && Array.isArray(wFondo.upper) && wFondo.upper.length) ? wFondo.upper : null;
        const upLen = customUpBack ? Math.max(0.35, sumModM(customUpBack)) : (modWalls ? 0 : totalUpper);
        if (upLen > 0) {
          const upperBack = buildKitchenUpperRun(upLen, f, mats, { modules: customUpBack });
          upperBack.position.set(rightX - upLen / 2, 0, backZ + 0.175);
          group.add(upperBack);
          upperLeftmostX = rightX - upLen;
        }
      }
    }

    // Constructor reutilizable de torres (hornos o despensa, soporta 1, 2 o más)
    const th = (a.enabled && a.alTecho) ? ROOM.COCINA_WALL_H : 2.18;
    function buildTowerGroup(tCfg) {
      const th = (a.enabled && a.alTecho) ? ROOM.COCINA_WALL_H : 2.18;
      const tw = Math.max(0.40, Math.min(0.95, (Number(tCfg.w) || 60) / 100));
      const td = 0.60;
      const tg = new THREE.Group();
      const handleBase = { apertura: f.apertura, handleMat: mats.handle, seamMat: mats.seam };
      const isDesp = tCfg.type === 'torre_despensero';
      const frontZ = td / 2 + 0.001;

      addBox(tg, tw, 0.10, td - 0.06, 0, 0.05, -0.02, mats.zocalo);
      addHollowCarcass(tg, tw, th - 0.10, td - 0.018, 0, 0.10 + (th - 0.10) / 2, -0.009, mats.baseStruct, 0.016, {
        shelves: isDesp ? 4 : 2,
      });

      if (isDesp) {
        const lowerH = Math.min(1.60, th - 0.50);
        const topH = Math.max(0.28, th - 0.10 - lowerH - 0.008);
        if (tw > 0.66) {
          const hw = (tw - 0.012) / 2;
          addHingedDoor(tg, hw, lowerH, 0.018, -hw / 2 - 0.003, 0.10 + lowerH / 2, frontZ, 'left', 1.2, mats.baseDoor, { ...handleBase, length: 0.16, yLocal: 0.15 }, 0.02);
          addHingedDoor(tg, hw, lowerH, 0.018, hw / 2 + 0.003, 0.10 + lowerH / 2, frontZ, 'right', 1.2, mats.baseDoor, { ...handleBase, length: 0.16, yLocal: 0.15 }, 0.04);
        } else {
          addHingedDoor(tg, tw - 0.008, lowerH, 0.018, 0, 0.10 + lowerH / 2, frontZ, 'left', 1.2, mats.baseDoor, { ...handleBase, length: 0.16, yLocal: 0.15 }, 0.02);
        }
        addHingedDoor(tg, tw - 0.008, topH, 0.018, 0, 0.10 + lowerH + 0.006 + topH / 2, frontZ, 'left', 1.15, mats.upperDoor,
          { ...handleBase, uneroBottom: true, length: 0.12, yLocal: -topH / 2 + 0.10 }, 0.05);
      } else {
        if (tCfg.cajones !== false) {
          addDrawerBox(tg, tw - 0.008, 0.32, 0.018, 0.44, 0, 0.26, frontZ, mats.baseDoor, mats.baseStruct, handleBase, 0.26, 0.05);
          addDrawerBox(tg, tw - 0.008, 0.32, 0.018, 0.44, 0, 0.60, frontZ, mats.baseDoor, mats.baseStruct, handleBase, 0.32, 0.02);
        } else {
          addHingedDoor(tg, tw - 0.008, 0.66, 0.018, 0, 0.43, frontZ, 'left', 1.24, mats.baseDoor,
            { ...handleBase, length: 0.14, yLocal: 0.20 }, 0.02);
        }
        addBox(tg, tw - 0.04, 0.56, 0.026, 0, 1.08, td / 2 - 0.005, mats.glassDark);
        addBox(tg, tw - 0.16, 0.016, 0.024, 0, 1.28, td / 2 + 0.015, mats.steel, false, false);
        addBox(tg, tw - 0.06, 0.34, 0.024, 0, 1.56, td / 2 - 0.005, mats.glassDark);
        const topH = Math.max(0.28, th - 1.76);
        addHingedDoor(tg, tw - 0.008, topH - 0.006, 0.018, 0, 1.76 + topH / 2, frontZ, 'left', 1.18, mats.upperDoor,
          { ...handleBase, uneroBottom: true, length: 0.12, yLocal: -topH / 2 + 0.10 }, 0.04);
        if (f.led?.torre) {
          addBox(tg, tw - 0.08, 0.012, 0.016, 0, 1.38, td / 2 + 0.002, mats.ledGlow, false, false);
          const tl = new THREE.PointLight(0xffdfb0, 0.55, 2.0, 1.6);
          tl.position.set(0, 1.38, td / 2 + 0.18);
          tg.add(tl);
        }
      }
      return { tg, tw };
    };

    let leftTowerEdgeX = rightX - backLen;
    let rightWingEndZ = backZ + 0.60 + rightLen;
    let leftWingEndZ = backZ + 0.60 + leftLen;
    const isMirroredL = layout === 'L';
    const leftTowersList = modWalls
      ? (isMirroredL ? [] : (wFondo?.leftTowers || []))
      : (!isMirroredL && tor.enabled ? [{ type: 'torre_hornos', w: tor.ancho === '70' ? 70 : 60, cajones: !!tor.cajones }] : []);
    const leftWingTowersList = (modWalls && isMirroredL)
      ? [...(wFondo?.leftTowers || []), ...(wIzq?.leftTowers || []), ...(wIzq?.rightTowers || [])]
      : [];
    const rightTowersList = modWalls
      ? [...(wFondo?.rightTowers || []), ...(wDer?.leftTowers || []), ...(wDer?.rightTowers || [])]
      : (isMirroredL && tor.enabled ? [{ type: 'torre_hornos', w: tor.ancho === '70' ? 70 : 60, cajones: !!tor.cajones }] : []);

    // Torres al extremo izquierdo del tramo trasero (se apilan hacia -X)
    leftTowersList.forEach((tCfg) => {
      const { tg, tw } = buildTowerGroup(tCfg);
      const tx = leftTowerEdgeX - tw / 2 - 0.004;
      tg.position.set(tx, 0, backZ + 0.30);
      group.add(tg);
      leftTowerEdgeX = tx - tw / 2;
    });

    // Torres al final del ala izquierda (en Cocina en L en espejo)
    leftWingTowersList.forEach((tCfg) => {
      const { tg, tw } = buildTowerGroup(tCfg);
      tg.rotation.y = Math.PI / 2;
      const tz = leftWingEndZ + tw / 2 + 0.004;
      tg.position.set(rightX - backLen + 0.30, 0, tz);
      group.add(tg);
      leftWingEndZ = tz + tw / 2;
    });

    // Torres en extremo derecho (en línea o L en espejo: a la derecha del muro fondo; en U: al final del ala derecha)
    let rightBackEdgeX = rightX;
    rightTowersList.forEach((tCfg) => {
      const { tg, tw } = buildTowerGroup(tCfg);
      if (rightLen > 0) {
        tg.rotation.y = -Math.PI / 2;
        const tz = rightWingEndZ + tw / 2 + 0.004;
        tg.position.set(rightX - 0.30, 0, tz);
        group.add(tg);
        rightWingEndZ = tz + tw / 2;
      } else {
        const tx = rightBackEdgeX + tw / 2 + 0.004;
        tg.position.set(tx, 0, backZ + 0.30);
        group.add(tg);
        rightBackEdgeX = tx + tw / 2;
      }
    });

    const leftMostX = Math.min(
      leftTowerEdgeX,
      frontLen > 0 ? rightX - frontLen : Infinity,
      upperLeftmostX
    );

    // Isla o península con holgura respecto al ala derecha (y la izquierda en U/L)
    if (isl.enabled && layout !== 'paralela') {
      const id = isl.estilo === 'barra' ? 0.96 : 0.80;
      const maxX = rightLen > 0 ? (rightX - 0.60 - 0.80) : rightX;
      const minX = leftLen > 0 ? (rightX - backLen + 0.60 + 0.80) : leftMostX;
      const avail = maxX - minX;
      const desiredIl = (wIsla && (wIsla.base || []).length)
        ? Math.max(1.0, Math.min(4.2, sumModM(wIsla.base)))
        : Math.max(1.0, Math.min(4.2, Number(isl.ml) || 1.6));
      const il = avail >= 0.9 ? Math.min(avail, desiredIl) : desiredIl;
      const ix = (rightLen > 0 && leftLen > 0 && avail >= 0.9) ? (minX + maxX) / 2 : (maxX - il / 2);
      const sideRefLen = Math.max(rightLen, isMirroredL ? leftLen : 0);
      const iz = backZ + Math.max(1.85, sideRefLen > 0 ? Math.min(2.25, sideRefLen * 0.65 + 1.0) : 1.85);
      const ig = new THREE.Group();
      addBox(ig, il - 0.04, 0.10, id - 0.18, 0, 0.05, 0, mats.zocalo);
      addBox(ig, il, 0.74, id - (isl.estilo === 'barra' ? 0.22 : 0.04), 0, 0.47, isl.estilo === 'barra' ? -0.10 : 0, mats.baseDoor);
      let topY = 0.84;
      if (isl.cubierta !== false) {
        const t = c.regrueso === '6cm' ? 0.06 : (c.regrueso === '4cm' ? 0.04 : 0.025);
        addBox(ig, il + 0.04, t, id + 0.02, 0, 0.84 + t / 2, 0, mats.counter, true, true, 0.85);
        topY = 0.84 + t;
        if (isl.estilo === 'cascada') {
          addBox(ig, t, 0.84, id + 0.02, -il / 2 - t / 2 + 0.01, 0.42, 0, mats.counter, true, true, 0.85);
          addBox(ig, t, 0.84, id + 0.02, il / 2 + t / 2 - 0.01, 0.42, 0, mats.counter, true, true, 0.85);
        }
      }
      // Si se ubicó lavaplatos o encimera en la isla, dibujarlo en su posición exacta
      if (wIsla && (wIsla.base || []).length) {
        const rawSum = sumModM(wIsla.base);
        const sc = rawSum > 0.01 ? il / rawSum : 1;
        let cur = -il / 2;
        wIsla.base.forEach((m) => {
          const bw = Math.max(0.25, ((Number(m.w) || 60) / 100) * sc);
          const cx = cur + bw / 2;
          const mTop = m.top || (m.type === 'lavaplatos' ? 'lavaplatos' : (m.type === 'encimera' ? 'encimera' : null));
          if (mTop === 'lavaplatos') {
            addBox(ig, Math.min(0.54, bw - 0.08), 0.014, 0.40, cx, topY + 0.002, 0, mats.steel, false, true);
            addBox(ig, Math.min(0.48, bw - 0.14), 0.016, 0.34, cx, topY + 0.004, 0, mats.steelDark, false, false);
            addCyl(ig, 0.014, 0.016, 0.24, cx, topY + 0.12, -0.22, mats.handle, 14);
          } else if (mTop === 'encimera') {
            addBox(ig, Math.min(0.60, bw - 0.08), 0.010, 0.48, cx, topY + 0.005, 0, mats.glassDark, false, true);
          }
          cur += bw;
        });
      }
      ig.position.set(ix, 0, iz);
      group.add(ig);
    }

    const effRightLen = rightLen > 0 ? Math.max(rightLen, rightWingEndZ - (backZ + 0.60)) : 0;
    const effLeftLen = (isMirroredL && leftLen > 0) ? Math.max(leftLen, leftWingEndZ - (backZ + 0.60)) : 0;
    buildSnugCocinaWalls({ rightX: rightBackEdgeX, backZ, leftMostX, rightLen: effRightLen, leftLen: effLeftLen });
    return group;
  }

  function buildCloset(f) {
    const outer = new THREE.Group();
    const group = new THREE.Group();
    const W = Math.max(0.8, Math.min(6.0, Number(f.ancho) || 2.2));
    const H = Math.max(1.6, Math.min(3.2, Number(f.alto) || 2.4));
    const rightX = 1.10;
    const wallH = Math.max(2.65, H + (f.alTecho ? 0.14 : 0.22));
    const D = 0.60;
    const zocH = 0.09;
    const thick = f.grosor === 15 ? 0.016 : 0.020;

    const structMat = resolveCatalogMat('melaminas', f.estructuraMat);
    const doorMat = resolveCatalogMat('melaminas', f.puertasMat);
    const zocMat = zocaloMaterial(f.zocalo || 'melamina', structMat);
    const metalMat = makeSimpleMat(0xbcc1c8, 0.26, 0.82);
    const handleMat = makeSimpleMat(0x232428, 0.36, 0.72);
    const seamMat = makeSimpleMat(0x1f2024, 0.85, 0.05);
    const mirrorMat = makeSimpleMat(0xdbe7ef, 0.14, 0.22);
    const ledMat = new THREE.MeshStandardMaterial({ color: 0xfff0d4, emissive: 0xffd28a, emissiveIntensity: 2.3, roughness: 0.2 });

    // Zócalo y caja abierta pegada a pared trasera compacta (z = -0.30)
    addBox(group, W - 0.01, zocH, D - 0.05, 0, zocH / 2, -0.02, zocMat);
    addBox(group, W, thick, D, 0, zocH + thick / 2, 0, structMat);
    addBox(group, W, thick, D, 0, H - thick / 2, 0, structMat);
    addBox(group, thick, H - zocH, D, -W / 2 + thick / 2, zocH + (H - zocH) / 2, 0, structMat);
    addBox(group, thick, H - zocH, D, W / 2 - thick / 2, zocH + (H - zocH) / 2, 0, structMat);
    addBox(group, W - thick * 2, H - zocH - thick * 2, 0.014, 0, zocH + (H - zocH) / 2, -D / 2 + 0.008, structMat);

    // Cenefa hasta el techo del muro compacto
    if (f.alTecho && H < wallH - 0.02) {
      const cenH = wallH - H;
      addBox(group, W, cenH, D, 0, H + cenH / 2, 0, doorMat);
    }

    // Divisiones interiores
    const inn = f.interior || {};
    const bays = Math.max(2, Math.min(5, Math.round(W / 0.82)));
    const bayW = (W - thick * 2) / bays;
    for (let i = 1; i < bays; i++) {
      const dx = -W / 2 + thick + bayW * i;
      addBox(group, thick, H - zocH - thick * 2, D - 0.04, dx, zocH + (H - zocH) / 2, -0.01, structMat);
    }

    // Maletero superior
    const malY = H - 0.42;
    if (inn.maletero) {
      addBox(group, W - thick * 2, thick, D - 0.05, 0, malY, -0.01, structMat);
    }

    const cTipo = f.closetTipo || 'abatible';
    const drawerDelayBase = cTipo === 'walkin' ? 0.0 : 0.22;

    // Cajones interiores reales deslizables
    const cajCount = Math.min(6, Math.max(0, Number(inn.cajones) || 0));
    const cajX = -W / 2 + thick + bayW / 2;
    const cajH = 0.17;
    for (let c = 0; c < cajCount; c++) {
      const cy = zocH + thick + cajH * (c + 0.5) + c * 0.008;
      if (cy < malY - 0.15) {
        addDrawerBox(
          group, bayW - 0.032, cajH - 0.008, 0.018, D - 0.16,
          cajX, cy, D / 2 - 0.035, doorMat, structMat,
          { apertura: 'unero', seamMat },
          0.24 + (c % 2) * 0.05,
          drawerDelayBase + c * 0.03
        );
      }
    }

    // Barras colgador
    const barCount = Math.min(4, Math.max(0, Number(inn.barras) || 0));
    for (let b = 0; b < barCount; b++) {
      const bi = Math.min(bays - 1, 1 + (b % Math.max(1, bays - 1)));
      const bx = -W / 2 + thick + bayW * (bi + 0.5);
      const by = b < bays - 1 ? (malY - 0.14) : (zocH + 1.02);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, bayW - 0.03, 14), metalMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(bx, by, 0.02);
      group.add(rod);
    }

    // Zapateros inclinados
    const zapCount = Math.min(4, Math.max(0, Number(inn.zapatero) || 0));
    const zapX = -W / 2 + thick + bayW * (bays - 0.5);
    for (let z = 0; z < zapCount; z++) {
      const sh = addBox(group, bayW - 0.03, 0.016, D - 0.12, zapX, zocH + 0.18 + z * 0.19, 0.0, structMat);
      if (sh) sh.rotation.x = 0.18;
    }

    // LED interior
    if (f.ledInterior) {
      addBox(group, W - 0.12, 0.014, 0.016, 0, malY - 0.018, D / 2 - 0.08, ledMat, false, false);
      const pt = new THREE.PointLight(0xffdfb0, 0.9, 3.0, 1.5);
      pt.position.set(0, malY - 0.15, 0.15);
      group.add(pt);
    }

    // Puertas cerradas por defecto; doble toque las abre/desliza suavemente
    if (cTipo === 'abatible') {
      const doorCount = Math.max(2, Math.round(W / 0.52));
      const dw = W / doorCount;
      const dh = H - zocH - 0.008;
      const frontZ = D / 2 + 0.018;
      for (let i = 0; i < doorCount; i++) {
        const isMirror = inn.espejo && i === doorCount - 1;
        const m = isMirror ? mirrorMat : doorMat;
        const dx = -W / 2 + dw * (i + 0.5);
        const hingeSide = i % 2 === 0 ? 'left' : 'right';
        addHingedDoor(
          group, dw - 0.006, dh, 0.018, dx, zocH + dh / 2, frontZ, hingeSide, 1.24, m,
          isMirror ? null : { apertura: f.apertura, handleMat, seamMat, length: 0.24, yLocal: 0 },
          (i % 2) * 0.04
        );
      }
    } else if (cTipo === 'corredera') {
      const panels = Math.max(2, Math.min(4, Math.round(W / 0.95)));
      const slotW = W / panels;
      const pw = slotW + 0.03;
      const dh = H - zocH - 0.02;
      addBox(group, W, 0.026, 0.052, 0, H - 0.013, D / 2 + 0.022, metalMat);
      addBox(group, W, 0.018, 0.052, 0, zocH + 0.009, D / 2 + 0.022, metalMat);
      for (let i = 0; i < panels; i++) {
        const isMirror = inn.espejo && i === panels - 1;
        const px = -W / 2 + slotW * (i + 0.5);
        const pz = D / 2 + (i % 2 === 0 ? 0.012 : 0.036);
        const panelMesh = addBox(group, pw, dh, 0.020, px, zocH + dh / 2 + 0.01, pz, isMirror ? mirrorMat : doorMat);
        // Rieles deslizables sin salirse del ancho del clóset
        let shift = 0;
        if (i === 0) shift = Math.min(slotW * 0.92, W - pw);
        else if (panels >= 3 && i === panels - 1) shift = -Math.min(slotW * 0.92, W - pw);
        if (panelMesh && Math.abs(shift) > 0.01) {
          animParts.push({
            type: 'slideX',
            obj: panelMesh,
            base: px,
            target: px + shift,
            delay: 0,
          });
        }
      }
    }

    group.position.x = rightX - W / 2;
    outer.add(group);
    buildSnugBackWall({ rightX, backZ: -D / 2, width: W, height: wallH, depth: D });
    return outer;
  }

  function buildVanitorio(f) {
    const outer = new THREE.Group();
    const group = new THREE.Group();
    const W = Math.max(0.55, Math.min(3.0, Number(f.ancho) || 1.0));
    const rightX = 0.50;
    const D = 0.48;
    const isSusp = (f.montaje || 'suspendido') === 'suspendido';
    const baseBottom = isSusp ? 0.28 : 0.10;
    const bodyH = isSusp ? 0.54 : 0.72;
    const doorT = 0.020;

    const structMat = resolveCatalogMat('melaminas', f.estructuraMat);
    const doorMat = resolveCatalogMat('melaminas', f.puertasMat);
    const counterMat = resolveCatalogMat('cubiertas', f.cubierta?.matId);
    const ceramicMat = makeSimpleMat(0xfafaf8, 0.16, 0.04);
    const faucetMat = makeSimpleMat(0x1f2024, 0.30, 0.80);
    const handleMat = makeSimpleMat(0x232428, 0.36, 0.72);
    const seamMat = makeSimpleMat(0x1f2024, 0.85, 0.05);
    const mirrorMat = makeSimpleMat(0xdce8f0, 0.14, 0.22);
    const ledMat = new THREE.MeshStandardMaterial({ color: 0xfff0d4, emissive: 0xffd28a, emissiveIntensity: 2.4, roughness: 0.2 });

    if (!isSusp) {
      addBox(group, W - 0.02, 0.10, D - 0.05, 0, 0.05, -0.02, structMat);
    }

    const cfg = f.config || '2_cajones';
    const gap = 0.008;
    const handleBase = { apertura: f.apertura, handleMat, seamMat };

    // Casco hueco real pegado a la pared compacta (z = -0.24)
    addHollowCarcass(group, W, bodyH, D - doorT, 0, baseBottom + bodyH / 2, -doorT / 2, structMat, 0.016, {
      openTop: true,
      shelves: 0,
      dividers: cfg === 'doble' ? [0] : [],
    });

    const frontZ = D / 2 + 0.001;
    if (cfg === '2_cajones') {
      const dh = (bodyH - gap) / 2;
      addDrawerBox(group, W - 0.008, dh - 0.004, doorT, D - 0.12, 0, baseBottom + dh / 2, frontZ, doorMat, structMat, handleBase, 0.30, 0.0);
      addDrawerBox(group, W - 0.008, dh - 0.004, doorT, D - 0.12, 0, baseBottom + dh + gap + dh / 2, frontZ, doorMat, structMat, handleBase, 0.24, 0.05);
    } else if (cfg === 'puertas_cajon') {
      const topH = bodyH * 0.34;
      const botH = bodyH - topH - gap;
      addBox(group, W - 0.032, 0.014, D - 0.06, 0, baseBottom + botH + gap / 2, -0.01, structMat, false, true);
      addDrawerBox(group, W - 0.008, topH, doorT, D - 0.12, 0, baseBottom + botH + gap + topH / 2, frontZ, doorMat, structMat, handleBase, 0.28, 0.0);
      addHingedDoor(group, W / 2 - 0.008, botH, doorT, -W / 4, baseBottom + botH / 2, frontZ, 'left', 1.24, doorMat,
        { ...handleBase, length: 0.12, yLocal: botH / 2 - 0.10 }, 0.04);
      addHingedDoor(group, W / 2 - 0.008, botH, doorT, W / 4, baseBottom + botH / 2, frontZ, 'right', 1.24, doorMat,
        { ...handleBase, length: 0.12, yLocal: botH / 2 - 0.10 }, 0.04);
    } else {
      const cw = W / 2 - 0.008;
      const dh = (bodyH - gap) / 2;
      [-W / 4, W / 4].forEach((cx, ci) => {
        addDrawerBox(group, cw, dh - 0.004, doorT, D - 0.12, cx, baseBottom + dh / 2, frontZ, doorMat, structMat, handleBase, 0.30, ci * 0.03);
        addDrawerBox(group, cw, dh - 0.004, doorT, D - 0.12, cx, baseBottom + dh + gap + dh / 2, frontZ, doorMat, structMat, handleBase, 0.24, 0.05 + ci * 0.03);
      });
    }

    // Cubierta
    let topY = baseBottom + bodyH;
    if (f.cubierta?.enabled !== false) {
      const tMap = { ninguno: 0.022, '4cm': 0.04, '6cm': 0.06 };
      const topT = tMap[f.cubierta?.regrueso] || 0.022;
      addBox(group, W + 0.02, topT, D + 0.02, 0, topY + topT / 2, 0.008, counterMat, true, true, 0.85);
      topY += topT;
    }

    // Lavamanos y grifería
    const xs = cfg === 'doble' ? [-W * 0.24, W * 0.24] : [0];
    const lavTipo = f.lavamanos?.tipo || 'sobreponer';
    xs.forEach((bx) => {
      if (lavTipo === 'sobreponer') {
        addCyl(group, 0.19, 0.15, 0.12, bx, topY + 0.06, 0.02, ceramicMat, 24);
        addCyl(group, 0.16, 0.13, 0.015, bx, topY + 0.118, 0.02, makeSimpleMat(0xdad8d2, 0.25, 0.05), 20);
      } else {
        addBox(group, 0.42, 0.014, 0.30, bx, topY + 0.004, 0.02, ceramicMat);
        addBox(group, 0.36, 0.016, 0.24, bx, topY + 0.006, 0.02, makeSimpleMat(0xdcdad5, 0.28, 0.04));
      }
      const fy = lavTipo === 'sobreponer' ? topY + 0.13 : topY + 0.085;
      addCyl(group, 0.014, 0.016, lavTipo === 'sobreponer' ? 0.24 : 0.15, bx, fy, -0.16, faucetMat, 14);
      addBox(group, 0.018, 0.016, 0.11, bx, fy + (lavTipo === 'sobreponer' ? 0.11 : 0.065), -0.11, faucetMat);
    });

    // LED inferior
    if (f.ledInferior) {
      addBox(group, W - 0.08, 0.012, 0.016, 0, baseBottom - 0.006, 0.04, ledMat, false, false);
      const pt = new THREE.PointLight(0xffdfb0, 0.7, 1.8, 1.6);
      pt.position.set(0, Math.max(0.08, baseBottom - 0.12), 0.08);
      group.add(pt);
    }

    // Espejo desactivado por defecto (matching v62)
    const esp = f.espejo || 'ninguno';
    if (esp !== 'ninguno') {
      const ew = Math.min(W, Math.max(0.55, W * 0.94));
      const eh = 0.78;
      const ey = topY + 0.56;
      const ez = -D / 2 + 0.02;
      if (esp === 'botiquin') {
        addBox(group, ew, eh, 0.14, 0, ey, ez + 0.06, structMat);
        addBox(group, ew - 0.01, eh - 0.01, 0.012, 0, ey, ez + 0.134, mirrorMat);
      } else {
        if (esp === 'led') {
          addBox(group, ew + 0.024, eh + 0.024, 0.012, 0, ey, ez - 0.004, ledMat, false, false);
          const ml = new THREE.PointLight(0xffe6bd, 0.65, 2.2, 1.5);
          ml.position.set(0, ey, ez + 0.20);
          group.add(ml);
        }
        addBox(group, ew, eh, 0.016, 0, ey, ez + 0.008, mirrorMat);
      }
    }

    group.position.x = rightX - W / 2;
    outer.add(group);
    buildSnugBackWall({ rightX, backZ: -D / 2, width: W, height: ROOM.VAN_WALL_H, depth: D });
    return outer;
  }

  function buildStudioFloor() {
    disposeGroup(studioGroup);
    const isDark = currentTheme === 'dark';
    const floorMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x191a1e : 0xe8e7e2,
      roughness: 0.96,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(28, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    studioGroup.add(floor);

    const gridColor = isDark ? 0x2b2d33 : 0xd5d4ce;
    const grid = new THREE.GridHelper(28, 56, gridColor, gridColor);
    grid.position.y = 0.002;
    if (grid.material) {
      grid.material.transparent = true;
      grid.material.opacity = isDark ? 0.18 : 0.16;
    }
    studioGroup.add(grid);
  }

  function applyTheme(theme) {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    if (!scene) return;
    const bgHex = currentTheme === 'dark' ? 0x141517 : 0xededeb;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 11, 26);
    if (hemiLight) hemiLight.intensity = currentTheme === 'dark' ? 0.85 : 1.05;
    if (keyLight) keyLight.intensity = currentTheme === 'dark' ? 1.55 : 1.45;
    buildStudioFloor();
    if (roomGroup) {
      const wallHex = currentTheme === 'dark' ? 0x26272b : 0xf4f3ef;
      roomGroup.traverse((obj) => {
        if (obj.isMesh && obj.material && obj.material.color) {
          obj.material.color.setHex(wallHex);
        }
      });
    }
    needsRender = true;
  }

  function updateShadowFrustum(box) {
    if (!keyLight || !box || box.isEmpty()) return;
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const span = Math.max(size.x, size.y, size.z, 2.5);
    const d = Math.max(5.5, span * 0.85);
    keyLight.position.set(center.x + 4.5, 7.5, center.z + 5.5);
    keyLight.target.position.set(center.x, center.y * 0.5, center.z);
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.camera.far = Math.max(24, d * 4);
    keyLight.shadow.camera.updateProjectionMatrix();
    keyLight.target.updateMatrixWorld();
  }

  // Encuadre estable desde frente-izquierda: mantiene el muro derecho quieto en ediciones normales
  function fitCamera(resetAngle = false, snap = false) {
    if (!THREE || (!roomGroup && !rootGroup)) return;
    if (!resetAngle && orbit.userMoved) return;
    const box = new THREE.Box3();
    if (roomGroup && roomGroup.children.length) box.expandByObject(roomGroup);
    if (rootGroup && rootGroup.children.length) box.expandByObject(rootGroup);
    if (box.isEmpty()) return;

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const aspect = camera ? camera.aspect : 1.8;
    const aspectBoost = aspect < 1.0 ? (1.06 / Math.max(0.56, aspect)) : 1.05;
    const minDist = lastTipo === 'vanitorio' ? 3.2 : 4.7;
    const maxDim = Math.max(size.x, size.y * 1.12, size.z, 1.3);
    const desiredDist = Math.max(minDist, Math.min(15.0, maxDim * 1.44 * aspectBoost));
    const desiredLook = { x: center.x, y: Math.max(0.55, size.y * 0.46), z: center.z };

    if (resetAngle || !hasFramedOnce) {
      orbit.targetTheta = lastTipo === 'vanitorio' ? 0.46 : 0.58;
      orbit.targetPhi = 1.06;
      orbit.targetRadius = desiredDist;
      orbit.targetLookAt = desiredLook;
    } else {
      // En ediciones normales, solo reajusta cámara si el mueble crece fuera del encuadre o se encoge demasiado
      const curR = orbit.targetRadius;
      const dxLeft = Math.abs(orbit.targetLookAt.x - box.min.x);
      const dxRight = Math.abs(box.max.x - orbit.targetLookAt.x);
      const halfSpan = Math.max(dxLeft, dxRight);
      const comfortablyFits = desiredDist <= curR * 1.02 && desiredDist >= curR * 0.68 && halfSpan <= curR * 0.56;
      if (!comfortablyFits) {
        orbit.targetRadius = Math.max(minDist, desiredDist);
        orbit.targetLookAt = desiredLook;
      }
    }

    if (snap) {
      orbit.theta = orbit.targetTheta;
      orbit.phi = orbit.targetPhi;
      orbit.radius = orbit.targetRadius;
      orbit.lookAt = { ...orbit.targetLookAt };
    }
    hasFramedOnce = true;
    needsRender = true;
  }

  function signatureOf(f) {
    if (!f) return '';
    const { nombre, notes, priceOverrides, linkedQuoteId, updatedAt, discountPct, servicios, ...visual } = f;
    return JSON.stringify(visual) + '|' + currentTheme;
  }

  function rebuildScene(ficha, force = false) {
    if (!THREE || !rootGroup || !ficha) return;
    const sig = signatureOf(ficha);
    if (!force && sig === lastSig) return;
    const tipo = ficha.tipo || 'cocina';
    const rlWalls = tipo === 'cocina' && ficha.roomLayout && Array.isArray(ficha.roomLayout.walls) && ficha.roomLayout.walls.length
      ? ficha.roomLayout.walls
      : null;
    const layout = tipo === 'cocina' ? (rlWalls ? `rl:${rlWalls.length}` : (ficha.layout || 'L')) : '';
    const tipoChanged = tipo !== lastTipo;
    const layoutChanged = tipo === 'cocina' && layout !== lastLayout;
    const isFirst = !hasFramedOnce;
    lastSig = sig;
    lastTipo = tipo;
    lastLayout = layout;

    if (tipoChanged) {
      doorsOpen = false;
      openProgress = 0;
    }

    disposeGroup(rootGroup);
    rootGroup.position.set(0, 0, 0);
    animParts = [];

    let built;
    if (tipo === 'closet') built = buildCloset(ficha);
    else if (tipo === 'vanitorio') built = buildVanitorio(ficha);
    else built = buildCocina(ficha);

    rootGroup.add(built);
    applyOpenProgress(openProgress);

    const combined = new THREE.Box3();
    if (roomGroup && roomGroup.children.length) combined.expandByObject(roomGroup);
    if (rootGroup && rootGroup.children.length) combined.expandByObject(rootGroup);
    updateShadowFrustum(combined);

    if (tipoChanged || layoutChanged || isFirst) {
      orbit.userMoved = false;
      fitCamera(true, isFirst || tipoChanged || (!rlWalls && layoutChanged));
    } else {
      fitCamera(false, false);
    }
    needsRender = true;
  }

  function resizeToHost() {
    if (!renderer || !camera || !currentHost) return;
    const rect = currentHost.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width));
    const h = Math.max(120, Math.round(rect.height));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    needsRender = true;
  }

  function bindCanvasControls() {
    if (!canvas) return;
    const pointers = new Map();
    let prevPinchDist = 0;
    let lastValidTap = { time: 0, x: 0, y: 0 };

    canvas.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      pointers.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        downAt: Date.now(),
        moved: false,
      });
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        lastValidTap.time = 0;
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      e.stopPropagation();
      const prev = pointers.get(e.pointerId);
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      const totalMove = Math.hypot(e.clientX - prev.startX, e.clientY - prev.startY);
      const moved = prev.moved || totalMove >= 10;
      pointers.set(e.pointerId, { ...prev, x: e.clientX, y: e.clientY, moved });

      if (pointers.size === 1 && moved) {
        orbit.userMoved = true;
        orbit.targetTheta -= dx * 0.0085;
        orbit.targetPhi = Math.max(0.28, Math.min(1.48, orbit.targetPhi - dy * 0.0075));
        needsRender = true;
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (prevPinchDist > 0) {
          orbit.userMoved = true;
          const scale = prevPinchDist / Math.max(10, dist);
          orbit.targetRadius = Math.max(orbit.minRadius, Math.min(orbit.maxRadius, orbit.targetRadius * scale));
          needsRender = true;
        }
        prevPinchDist = dist;
      }
    });

    const up = (e) => {
      const info = pointers.get(e.pointerId);
      const wasSingle = pointers.size === 1;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) prevPinchDist = 0;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}

      if (e.type === 'pointerup' && info && wasSingle && !info.moved) {
        const now = Date.now();
        const dur = now - info.downAt;
        if (dur < 320) {
          const dt = now - lastValidTap.time;
          const dd = Math.hypot(e.clientX - lastValidTap.x, e.clientY - lastValidTap.y);
          if (dt > 0 && dt < 360 && dd < 44) {
            doorsOpen = !doorsOpen;
            needsRender = true;
            lastValidTap.time = 0;
          } else {
            lastValidTap = { time: now, x: e.clientX, y: e.clientY };
          }
        }
      }
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      orbit.userMoved = true;
      const factor = e.deltaY > 0 ? 1.08 : 0.92;
      orbit.targetRadius = Math.max(orbit.minRadius, Math.min(orbit.maxRadius, orbit.targetRadius * factor));
      needsRender = true;
    }, { passive: false });
  }

  function initEngine() {
    if (renderer || webglFailed || !THREE) return !!renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (e) {
      webglFailed = true;
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    canvas = renderer.domElement;
    canvas.className = 'fw-3d-canvas';
    canvas.style.touchAction = 'none';

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 60);

    hemiLight = new THREE.HemisphereLight(0xffffff, 0xd4d0c8, 1.05);
    hemiLight.position.set(0, 8, 0);
    scene.add(hemiLight);

    keyLight = new THREE.DirectionalLight(0xfffaf2, 1.45);
    keyLight.position.set(4.5, 7.5, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    const d = 5.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);
    scene.add(keyLight.target);

    fillLight = new THREE.DirectionalLight(0xdce8ff, 0.45);
    fillLight.position.set(5, 3.5, -2.5);
    scene.add(fillLight);

    studioGroup = new THREE.Group();
    scene.add(studioGroup);
    roomGroup = new THREE.Group();
    scene.add(roomGroup);
    rootGroup = new THREE.Group();
    scene.add(rootGroup);

    bindCanvasControls();
    applyTheme(currentTheme);
    return true;
  }

  function tick() {
    if (!active) { rafId = null; return; }
    rafId = requestAnimationFrame(tick);

    const eps = 0.0008;
    const dT = orbit.targetTheta - orbit.theta;
    const dP = orbit.targetPhi - orbit.phi;
    const dR = orbit.targetRadius - orbit.radius;
    const dLx = orbit.targetLookAt.x - orbit.lookAt.x;
    const dLy = orbit.targetLookAt.y - orbit.lookAt.y;
    const dLz = orbit.targetLookAt.z - orbit.lookAt.z;

    const moving = Math.abs(dT) > eps || Math.abs(dP) > eps || Math.abs(dR) > eps
      || Math.abs(dLx) > eps || Math.abs(dLy) > eps || Math.abs(dLz) > eps;
    if (moving) {
      const k = 0.18;
      orbit.theta += dT * k;
      orbit.phi += dP * k;
      orbit.radius += dR * k;
      orbit.lookAt.x += dLx * k;
      orbit.lookAt.y += dLy * k;
      orbit.lookAt.z += dLz * k;
      needsRender = true;
    }

    const targetOpen = doorsOpen ? 1 : 0;
    const dO = targetOpen - openProgress;
    if (Math.abs(dO) > 0.002) {
      openProgress += dO * 0.14;
      applyOpenProgress(openProgress);
      needsRender = true;
    } else if (dO !== 0) {
      openProgress = targetOpen;
      applyOpenProgress(openProgress);
      needsRender = true;
    }

    if (needsRender && renderer && scene && camera) {
      const sinP = Math.sin(orbit.phi);
      camera.position.set(
        orbit.lookAt.x + orbit.radius * sinP * Math.sin(orbit.theta),
        orbit.lookAt.y + orbit.radius * Math.cos(orbit.phi),
        orbit.lookAt.z + orbit.radius * sinP * Math.cos(orbit.theta)
      );
      camera.lookAt(orbit.lookAt.x, orbit.lookAt.y, orbit.lookAt.z);
      renderer.render(scene, camera);
      needsRender = false;
    }
  }

  window.Qbo3D = {
    async mount(hostEl, ficha, opts = {}) {
      if (!hostEl || !ficha) return;
      currentHost = hostEl;
      const nextTheme = opts.theme === 'dark' ? 'dark' : 'light';
      try {
        await loadThree();
      } catch (e) {
        hostEl.innerHTML = '<div class="fw-3d-fallback">Vista 3D no disponible</div>';
        return;
      }
      if (!initEngine()) {
        hostEl.innerHTML = '<div class="fw-3d-fallback">WebGL no disponible en este dispositivo</div>';
        return;
      }
      if (currentHost !== hostEl) return;
      const hostChanged = canvas.parentNode !== hostEl;
      if (hostChanged) {
        hostEl.innerHTML = '';
        hostEl.appendChild(canvas);
      }
      if (resizeObs) resizeObs.disconnect();
      if (typeof ResizeObserver === 'function') {
        resizeObs = new ResizeObserver(() => resizeToHost());
        resizeObs.observe(hostEl);
      }
      if (nextTheme !== currentTheme) {
        applyTheme(nextTheme);
      }
      resizeToHost();
      rebuildScene(ficha, false);
      if (hostChanged && !orbit.userMoved) fitCamera(true, true);
      active = true;
      if (!rafId) tick();
    },

    update(ficha) {
      if (!THREE || !renderer || !ficha) return;
      rebuildScene(ficha, false);
    },

    toggleDoors(forceState) {
      doorsOpen = typeof forceState === 'boolean' ? forceState : !doorsOpen;
      needsRender = true;
      return doorsOpen;
    },

    getState() {
      const roomBox = roomGroup && THREE ? new THREE.Box3().setFromObject(roomGroup) : null;
      const rootBox = rootGroup && THREE ? new THREE.Box3().setFromObject(rootGroup) : null;
      return {
        doorsOpen,
        openProgress: Math.round(openProgress * 1000) / 1000,
        animCount: animParts.length,
        roomBounds: roomBox && !roomBox.isEmpty() ? { min: roomBox.min.toArray(), max: roomBox.max.toArray() } : null,
        rootBounds: rootBox && !rootBox.isEmpty() ? { min: rootBox.min.toArray(), max: rootBox.max.toArray() } : null,
        camera: camera ? camera.position.toArray() : null,
      };
    },

    setView(preset) {
      orbit.userMoved = true;
      if (preset === 'iso') {
        orbit.userMoved = false;
        fitCamera(true);
      } else if (preset === 'front') {
        orbit.targetTheta = 0;
        orbit.targetPhi = 1.32;
      } else if (preset === 'top') {
        orbit.targetTheta = 0;
        orbit.targetPhi = 0.28;
      }
      needsRender = true;
    },

    pause() {
      active = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (resizeObs) { resizeObs.disconnect(); resizeObs = null; }
    },
  };
})();
