/* Qbo Modular CRM — offline shell */
const CACHE = 'qbo-crm-v113';
const SHARE_CACHE = 'qbo-share-v1';
const SHARE_KEY = './__shared_vcard';
const SHARE_FILES_META = './__shared_files_meta';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/icons.js',
  './js/apps.js',
  './js/vendor/purify.min.js',
  './js/vendor/three.module.min.js',
  './js/data.js',
  './js/supabase.js',
  './js/ficha-3d.js',
  './js/ficha-wizard.js',
  './js/app.js',
  './assets/fonts/InterVariable.ttf',
  './assets/pwa/icon-192.png',
  './assets/pwa/icon-512.png',
  './assets/ficha/cocina.jpg',
  './assets/ficha/closet.jpg',
  './assets/ficha/vanitorio.jpg',
  './assets/ficha/layout_l.jpg',
  './assets/ficha/layout_paralela.jpg',
  './assets/ficha/lavaplatos.jpg',
  './assets/ficha/griferia.jpg',
  './assets/ficha/especiero.jpg',
  './assets/ficha/basurero.jpg',
  './assets/ficha/esquinero.jpg',
  './assets/ficha/cubiertero.jpg',
  './assets/ficha/despensero.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== SHARE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function handleShareTarget(req) {
  try {
    const fd = await req.formData();
    let vcardText = '';
    const vcardFile = fd.get('vcard');
    if (vcardFile && typeof vcardFile.text === 'function' && (/\.vcf$/i.test(vcardFile.name || '') || /vcard/i.test(vcardFile.type || ''))) {
      vcardText = await vcardFile.text();
    } else {
      for (const val of fd.values()) {
        if (val && typeof val.text === 'function' && (/\.vcf$/i.test(val.name || '') || /vcard/i.test(val.type || ''))) {
          vcardText = await val.text();
          break;
        }
      }
    }
    const cache = await caches.open(SHARE_CACHE);
    if (vcardText) {
      const payload = {
        vcardText,
        title: String(fd.get('title') || ''),
        text: String(fd.get('text') || ''),
        url: String(fd.get('url') || ''),
        ts: Date.now()
      };
      await cache.put(SHARE_KEY, new Response(JSON.stringify(payload), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      }));
      return Response.redirect('./index.html?shared=1', 303);
    }

    const incoming = [];
    for (const val of fd.values()) {
      if (val && typeof val.arrayBuffer === 'function' && val.size > 0) {
        incoming.push(val);
      }
    }
    if (incoming.length) {
      const oldKeys = await cache.keys();
      for (const k of oldKeys) {
        if (k.url.includes('__shared_file_')) await cache.delete(k);
      }
      const meta = [];
      for (let i = 0; i < incoming.length; i++) {
        const f = incoming[i];
        const key = `./__shared_file_${i}`;
        await cache.put(key, new Response(f, {
          headers: { 'Content-Type': f.type || 'application/octet-stream' }
        }));
        meta.push({
          name: f.name || `archivo_${i + 1}`,
          type: f.type || 'application/octet-stream',
          size: f.size || 0,
          key
        });
      }
      await cache.put(SHARE_FILES_META, new Response(JSON.stringify({
        files: meta,
        title: String(fd.get('title') || ''),
        text: String(fd.get('text') || ''),
        url: String(fd.get('url') || ''),
        ts: Date.now()
      }), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      }));
      return Response.redirect('./index.html?shared=files', 303);
    }

    const payload = {
      vcardText: '',
      title: String(fd.get('title') || ''),
      text: String(fd.get('text') || ''),
      url: String(fd.get('url') || ''),
      ts: Date.now()
    };
    await cache.put(SHARE_KEY, new Response(JSON.stringify(payload), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    }));
    return Response.redirect('./index.html?shared=1', 303);
  } catch (err) {
    return Response.redirect('./index.html?shared=err', 303);
  }
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/share-contact')) {
    e.respondWith(handleShareTarget(e.request));
    return;
  }
  if (e.request.method !== 'GET') return;
  const isDoc = e.request.mode === 'navigate' || e.request.destination === 'document';
  if (url.origin !== location.origin) return; // API externa (Supabase): siempre red, nunca cache del SW
  const isText = /\.(js|css|webmanifest)(\?.*)?$/.test(url.pathname + url.search);
  if (isDoc || isText) {
    e.respondWith(
      fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
