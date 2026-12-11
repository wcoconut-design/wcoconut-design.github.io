// Copyright 2026 @w_coconut. All rights reserved.
// VOICE BOX 폰 앱: 인터넷이 없어도 열리게 앱 파일을 저장해 두고, 직접 첨부한 이미지를 보여줍니다.
const VERSION = 'd364e5d29e';
// 짧은 주소(/voicebox/)와 예전 주소의 앱이 서로의 저장본을 지우지 않게 이름에 폴더를 붙여요.
const SCOPE_TAG = new URL(self.registration.scope).pathname;
const SHELL = `vb-shell-${VERSION}-${SCOPE_TAG}`;
const IMAGE_CACHE = 'vb-images';
const FILES = ["index.html","app.js","i18n.js","sync-core.js","style.css","style-themes.css","mobile.css","markdown.js","guide.js","export-core.js","model.js","info.js","local-api.js","mobile.js","reviewcard.html","reviewcard-bridge.js","manifest.webmanifest","icons/icon-180.png","icons/icon-192.png","icons/icon.svg","scripts.js","vendor/pdfjs/LICENSE.txt","vendor/pdfjs/cmaps/78-EUC-H.bcmap","vendor/pdfjs/cmaps/78-EUC-V.bcmap","vendor/pdfjs/cmaps/78-H.bcmap","vendor/pdfjs/cmaps/78-RKSJ-H.bcmap","vendor/pdfjs/cmaps/78-RKSJ-V.bcmap","vendor/pdfjs/cmaps/78-V.bcmap","vendor/pdfjs/cmaps/78ms-RKSJ-H.bcmap","vendor/pdfjs/cmaps/78ms-RKSJ-V.bcmap","vendor/pdfjs/cmaps/83pv-RKSJ-H.bcmap","vendor/pdfjs/cmaps/90ms-RKSJ-H.bcmap","vendor/pdfjs/cmaps/90ms-RKSJ-V.bcmap","vendor/pdfjs/cmaps/90msp-RKSJ-H.bcmap","vendor/pdfjs/cmaps/90msp-RKSJ-V.bcmap","vendor/pdfjs/cmaps/90pv-RKSJ-H.bcmap","vendor/pdfjs/cmaps/90pv-RKSJ-V.bcmap","vendor/pdfjs/cmaps/Add-H.bcmap","vendor/pdfjs/cmaps/Add-RKSJ-H.bcmap","vendor/pdfjs/cmaps/Add-RKSJ-V.bcmap","vendor/pdfjs/cmaps/Add-V.bcmap","vendor/pdfjs/cmaps/Adobe-CNS1-0.bcmap","vendor/pdfjs/cmaps/Adobe-CNS1-1.bcmap","vendor/pdfjs/cmaps/Adobe-CNS1-2.bcmap","vendor/pdfjs/cmaps/Adobe-CNS1-3.bcmap","vendor/pdfjs/cmaps/Adobe-CNS1-4.bcmap","vendor/pdfjs/cmaps/Adobe-CNS1-5.bcmap","vendor/pdfjs/cmaps/Adobe-CNS1-6.bcmap","vendor/pdfjs/cmaps/Adobe-CNS1-UCS2.bcmap","vendor/pdfjs/cmaps/Adobe-GB1-0.bcmap","vendor/pdfjs/cmaps/Adobe-GB1-1.bcmap","vendor/pdfjs/cmaps/Adobe-GB1-2.bcmap","vendor/pdfjs/cmaps/Adobe-GB1-3.bcmap","vendor/pdfjs/cmaps/Adobe-GB1-4.bcmap","vendor/pdfjs/cmaps/Adobe-GB1-5.bcmap","vendor/pdfjs/cmaps/Adobe-GB1-UCS2.bcmap","vendor/pdfjs/cmaps/Adobe-Japan1-0.bcmap","vendor/pdfjs/cmaps/Adobe-Japan1-1.bcmap","vendor/pdfjs/cmaps/Adobe-Japan1-2.bcmap","vendor/pdfjs/cmaps/Adobe-Japan1-3.bcmap","vendor/pdfjs/cmaps/Adobe-Japan1-4.bcmap","vendor/pdfjs/cmaps/Adobe-Japan1-5.bcmap","vendor/pdfjs/cmaps/Adobe-Japan1-6.bcmap","vendor/pdfjs/cmaps/Adobe-Japan1-UCS2.bcmap","vendor/pdfjs/cmaps/Adobe-Korea1-0.bcmap","vendor/pdfjs/cmaps/Adobe-Korea1-1.bcmap","vendor/pdfjs/cmaps/Adobe-Korea1-2.bcmap","vendor/pdfjs/cmaps/Adobe-Korea1-UCS2.bcmap","vendor/pdfjs/cmaps/B5-H.bcmap","vendor/pdfjs/cmaps/B5-V.bcmap","vendor/pdfjs/cmaps/B5pc-H.bcmap","vendor/pdfjs/cmaps/B5pc-V.bcmap","vendor/pdfjs/cmaps/CNS-EUC-H.bcmap","vendor/pdfjs/cmaps/CNS-EUC-V.bcmap","vendor/pdfjs/cmaps/CNS1-H.bcmap","vendor/pdfjs/cmaps/CNS1-V.bcmap","vendor/pdfjs/cmaps/CNS2-H.bcmap","vendor/pdfjs/cmaps/CNS2-V.bcmap","vendor/pdfjs/cmaps/ETHK-B5-H.bcmap","vendor/pdfjs/cmaps/ETHK-B5-V.bcmap","vendor/pdfjs/cmaps/ETen-B5-H.bcmap","vendor/pdfjs/cmaps/ETen-B5-V.bcmap","vendor/pdfjs/cmaps/ETenms-B5-H.bcmap","vendor/pdfjs/cmaps/ETenms-B5-V.bcmap","vendor/pdfjs/cmaps/EUC-H.bcmap","vendor/pdfjs/cmaps/EUC-V.bcmap","vendor/pdfjs/cmaps/Ext-H.bcmap","vendor/pdfjs/cmaps/Ext-RKSJ-H.bcmap","vendor/pdfjs/cmaps/Ext-RKSJ-V.bcmap","vendor/pdfjs/cmaps/Ext-V.bcmap","vendor/pdfjs/cmaps/GB-EUC-H.bcmap","vendor/pdfjs/cmaps/GB-EUC-V.bcmap","vendor/pdfjs/cmaps/GB-H.bcmap","vendor/pdfjs/cmaps/GB-V.bcmap","vendor/pdfjs/cmaps/GBK-EUC-H.bcmap","vendor/pdfjs/cmaps/GBK-EUC-V.bcmap","vendor/pdfjs/cmaps/GBK2K-H.bcmap","vendor/pdfjs/cmaps/GBK2K-V.bcmap","vendor/pdfjs/cmaps/GBKp-EUC-H.bcmap","vendor/pdfjs/cmaps/GBKp-EUC-V.bcmap","vendor/pdfjs/cmaps/GBT-EUC-H.bcmap","vendor/pdfjs/cmaps/GBT-EUC-V.bcmap","vendor/pdfjs/cmaps/GBT-H.bcmap","vendor/pdfjs/cmaps/GBT-V.bcmap","vendor/pdfjs/cmaps/GBTpc-EUC-H.bcmap","vendor/pdfjs/cmaps/GBTpc-EUC-V.bcmap","vendor/pdfjs/cmaps/GBpc-EUC-H.bcmap","vendor/pdfjs/cmaps/GBpc-EUC-V.bcmap","vendor/pdfjs/cmaps/H.bcmap","vendor/pdfjs/cmaps/HKdla-B5-H.bcmap","vendor/pdfjs/cmaps/HKdla-B5-V.bcmap","vendor/pdfjs/cmaps/HKdlb-B5-H.bcmap","vendor/pdfjs/cmaps/HKdlb-B5-V.bcmap","vendor/pdfjs/cmaps/HKgccs-B5-H.bcmap","vendor/pdfjs/cmaps/HKgccs-B5-V.bcmap","vendor/pdfjs/cmaps/HKm314-B5-H.bcmap","vendor/pdfjs/cmaps/HKm314-B5-V.bcmap","vendor/pdfjs/cmaps/HKm471-B5-H.bcmap","vendor/pdfjs/cmaps/HKm471-B5-V.bcmap","vendor/pdfjs/cmaps/HKscs-B5-H.bcmap","vendor/pdfjs/cmaps/HKscs-B5-V.bcmap","vendor/pdfjs/cmaps/Hankaku.bcmap","vendor/pdfjs/cmaps/Hiragana.bcmap","vendor/pdfjs/cmaps/KSC-EUC-H.bcmap","vendor/pdfjs/cmaps/KSC-EUC-V.bcmap","vendor/pdfjs/cmaps/KSC-H.bcmap","vendor/pdfjs/cmaps/KSC-Johab-H.bcmap","vendor/pdfjs/cmaps/KSC-Johab-V.bcmap","vendor/pdfjs/cmaps/KSC-V.bcmap","vendor/pdfjs/cmaps/KSCms-UHC-H.bcmap","vendor/pdfjs/cmaps/KSCms-UHC-HW-H.bcmap","vendor/pdfjs/cmaps/KSCms-UHC-HW-V.bcmap","vendor/pdfjs/cmaps/KSCms-UHC-V.bcmap","vendor/pdfjs/cmaps/KSCpc-EUC-H.bcmap","vendor/pdfjs/cmaps/KSCpc-EUC-V.bcmap","vendor/pdfjs/cmaps/Katakana.bcmap","vendor/pdfjs/cmaps/LICENSE","vendor/pdfjs/cmaps/NWP-H.bcmap","vendor/pdfjs/cmaps/NWP-V.bcmap","vendor/pdfjs/cmaps/RKSJ-H.bcmap","vendor/pdfjs/cmaps/RKSJ-V.bcmap","vendor/pdfjs/cmaps/Roman.bcmap","vendor/pdfjs/cmaps/UniCNS-UCS2-H.bcmap","vendor/pdfjs/cmaps/UniCNS-UCS2-V.bcmap","vendor/pdfjs/cmaps/UniCNS-UTF16-H.bcmap","vendor/pdfjs/cmaps/UniCNS-UTF16-V.bcmap","vendor/pdfjs/cmaps/UniCNS-UTF32-H.bcmap","vendor/pdfjs/cmaps/UniCNS-UTF32-V.bcmap","vendor/pdfjs/cmaps/UniCNS-UTF8-H.bcmap","vendor/pdfjs/cmaps/UniCNS-UTF8-V.bcmap","vendor/pdfjs/cmaps/UniGB-UCS2-H.bcmap","vendor/pdfjs/cmaps/UniGB-UCS2-V.bcmap","vendor/pdfjs/cmaps/UniGB-UTF16-H.bcmap","vendor/pdfjs/cmaps/UniGB-UTF16-V.bcmap","vendor/pdfjs/cmaps/UniGB-UTF32-H.bcmap","vendor/pdfjs/cmaps/UniGB-UTF32-V.bcmap","vendor/pdfjs/cmaps/UniGB-UTF8-H.bcmap","vendor/pdfjs/cmaps/UniGB-UTF8-V.bcmap","vendor/pdfjs/cmaps/UniJIS-UCS2-H.bcmap","vendor/pdfjs/cmaps/UniJIS-UCS2-HW-H.bcmap","vendor/pdfjs/cmaps/UniJIS-UCS2-HW-V.bcmap","vendor/pdfjs/cmaps/UniJIS-UCS2-V.bcmap","vendor/pdfjs/cmaps/UniJIS-UTF16-H.bcmap","vendor/pdfjs/cmaps/UniJIS-UTF16-V.bcmap","vendor/pdfjs/cmaps/UniJIS-UTF32-H.bcmap","vendor/pdfjs/cmaps/UniJIS-UTF32-V.bcmap","vendor/pdfjs/cmaps/UniJIS-UTF8-H.bcmap","vendor/pdfjs/cmaps/UniJIS-UTF8-V.bcmap","vendor/pdfjs/cmaps/UniJIS2004-UTF16-H.bcmap","vendor/pdfjs/cmaps/UniJIS2004-UTF16-V.bcmap","vendor/pdfjs/cmaps/UniJIS2004-UTF32-H.bcmap","vendor/pdfjs/cmaps/UniJIS2004-UTF32-V.bcmap","vendor/pdfjs/cmaps/UniJIS2004-UTF8-H.bcmap","vendor/pdfjs/cmaps/UniJIS2004-UTF8-V.bcmap","vendor/pdfjs/cmaps/UniJISPro-UCS2-HW-V.bcmap","vendor/pdfjs/cmaps/UniJISPro-UCS2-V.bcmap","vendor/pdfjs/cmaps/UniJISPro-UTF8-V.bcmap","vendor/pdfjs/cmaps/UniJISX0213-UTF32-H.bcmap","vendor/pdfjs/cmaps/UniJISX0213-UTF32-V.bcmap","vendor/pdfjs/cmaps/UniJISX02132004-UTF32-H.bcmap","vendor/pdfjs/cmaps/UniJISX02132004-UTF32-V.bcmap","vendor/pdfjs/cmaps/UniKS-UCS2-H.bcmap","vendor/pdfjs/cmaps/UniKS-UCS2-V.bcmap","vendor/pdfjs/cmaps/UniKS-UTF16-H.bcmap","vendor/pdfjs/cmaps/UniKS-UTF16-V.bcmap","vendor/pdfjs/cmaps/UniKS-UTF32-H.bcmap","vendor/pdfjs/cmaps/UniKS-UTF32-V.bcmap","vendor/pdfjs/cmaps/UniKS-UTF8-H.bcmap","vendor/pdfjs/cmaps/UniKS-UTF8-V.bcmap","vendor/pdfjs/cmaps/V.bcmap","vendor/pdfjs/cmaps/WP-Symbol.bcmap","vendor/pdfjs/pdf.min.js","vendor/pdfjs/pdf.worker.min.js","vendor/pdfjs/standard_fonts/FoxitDingbats.pfb","vendor/pdfjs/standard_fonts/FoxitFixed.pfb","vendor/pdfjs/standard_fonts/FoxitFixedBold.pfb","vendor/pdfjs/standard_fonts/FoxitFixedBoldItalic.pfb","vendor/pdfjs/standard_fonts/FoxitFixedItalic.pfb","vendor/pdfjs/standard_fonts/FoxitSerif.pfb","vendor/pdfjs/standard_fonts/FoxitSerifBold.pfb","vendor/pdfjs/standard_fonts/FoxitSerifBoldItalic.pfb","vendor/pdfjs/standard_fonts/FoxitSerifItalic.pfb","vendor/pdfjs/standard_fonts/FoxitSymbol.pfb","vendor/pdfjs/standard_fonts/LICENSE_FOXIT","vendor/pdfjs/standard_fonts/LICENSE_LIBERATION","vendor/pdfjs/standard_fonts/LiberationSans-Bold.ttf","vendor/pdfjs/standard_fonts/LiberationSans-BoldItalic.ttf","vendor/pdfjs/standard_fonts/LiberationSans-Italic.ttf","vendor/pdfjs/standard_fonts/LiberationSans-Regular.ttf"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('vb-shell-') && k !== SHELL && (k.endsWith('-' + SCOPE_TAG) || !k.includes('/'))) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  // 디자인 스타일 글꼴(Google Fonts): 한 번 받으면 저장해 두고 인터넷 없이도 써요.
  // 리뷰카드 창의 글꼴·QR 코드 도구(jsDelivr)도 한 번 받으면 저장해 둬요.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com' || url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(fontFetch(req));
    return;
  }
  // 판매 사이트 표지: 한 번 본 표지는 저장해 두고 인터넷이 없어도 보여줘요. (최근 5000장까지)
  if (url.origin !== scope.origin && req.destination === 'image' && /^https:$/.test(url.protocol)) {
    e.respondWith(coverFetch(req));
    return;
  }
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const rel = url.pathname.slice(scope.pathname.length);
  // 디자인 스타일용 한국어 글꼴: 고른 사람만 받고, 받은 뒤엔 저장본을 써요.
  if (rel.startsWith('fonts/')) {
    e.respondWith(fontFetch(req));
    return;
  }
  // 직접 첨부한 이미지·리뷰카드
  if (rel.startsWith('images/')) {
    const key = new URL(decodeURI(rel), self.location.origin + '/__vb__/').href;
    e.respondWith(caches.open(IMAGE_CACHE).then(async (c) => (await c.match(key)) || (await c.match(url.href))).then((r) => r || new Response('', { status: 404 })));
    return;
  }
  // 앱 파일: 인터넷이 되면 새 버전을 먼저 받고(3초 넘으면 저장본), 안 되면 저장해 둔 것을 보여줘요.
  e.respondWith((async () => {
    const cache = await caches.open(SHELL);
    const key = rel === '' || rel === 'index.html' ? 'index.html' : rel;
    const cached = () => cache.match(new URL(key, scope).href, { ignoreSearch: true });
    // 주소가 없어져도(404 등) 저장해 둔 앱으로 열리게, 정상 응답일 때만 새 버전을 써요.
    const net = fetch(req, { cache: 'no-cache' }).then((r) => { if (!r.ok) return null; if (FILES.includes(key)) cache.put(new URL(key, scope).href, r.clone()); return r; }).catch(() => null);
    const timeout = new Promise((res) => setTimeout(() => res(null), 3000));
    const first = await Promise.race([net, timeout]);
    return first || (await cached()) || (await net) || new Response('오프라인이에요. Offline.', { status: 503 });
  })());
});

const FONT_CACHE = 'vb-fonts';
async function fontFetch(req) {
  const cache = await caches.open(FONT_CACHE);
  const hit = await cache.match(req.url);
  if (hit) return hit;
  try {
    const r = await fetch(req);
    if (r.ok || r.type === 'opaque') cache.put(req.url, r.clone()).catch(() => {});
    return r;
  } catch {
    return new Response('', { status: 504 });
  }
}

const COVER_CACHE = 'vb-covers';
const COVER_MAX = 5000;
let trimTimer;
async function coverFetch(req) {
  const cache = await caches.open(COVER_CACHE);
  const hit = await cache.match(req.url);
  if (hit) return hit;
  try {
    const r = await fetch(req);
    if (r.ok || r.type === 'opaque') {
      cache.put(req.url, r.clone()).catch(() => {});
      clearTimeout(trimTimer);
      trimTimer = setTimeout(trimCovers, 5000);
    }
    return r;
  } catch {
    return new Response('', { status: 504 });
  }
}
async function trimCovers() {
  const cache = await caches.open(COVER_CACHE);
  const keys = await cache.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - COVER_MAX))) await cache.delete(k);
}
