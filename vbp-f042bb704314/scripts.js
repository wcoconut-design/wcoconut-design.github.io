// Copyright 2026 @w_coconut. All rights reserved.
// 대본 뷰어 (개인판 기능): 작품에 원문 PDF·번역 텍스트를 붙이고, 책처럼 나란히 펴서 읽어요.
// PC 로컬판과 개인용 폰 앱에서만 불러와요(window.VB_SCRIPTS). 배포용 폰 앱에는 이 파일이 들어가지 않아요.
// 파일은 images/작품/s-….pdf|txt 로 저장되고, 동기화 상자로 표지 이미지처럼 같이 옮겨져요.
(() => {
  const BASE = window.VB_MOBILE ? 'vendor/pdfjs/' : '/app/vendor/pdfjs/';
  const KIND = { a: '원문', b: '번역' };
  const kindLabel = (k) => L(KIND[k]);
  const ls = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  // 아이폰 '파일' 앱에서 고르면 이름이 %E5%8F… 처럼 올 때가 있어서 원래 글자로 바꿔요.
  const niceName = (n) => { n = String(n || ''); try { return /%[0-9A-F]{2}/i.test(n) ? decodeURIComponent(n) : n; } catch { return n; } };
  const size = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB');

  document.head.insertAdjacentHTML('beforeend', `<style>
.sc-card .sc-list { list-style: none; margin: 0 0 10px; padding: 0; display: grid; gap: 6px; }
.sc-card li { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 8px; font-size: 13px; }
.sc-k { flex: none; font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 99px; background: var(--accent); color: var(--on-accent); }
.sc-k.b { background: none; color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.sc-n { flex: 1; min-width: 0; overflow-wrap: anywhere; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-sz { flex: none; color: var(--muted); font-size: 12px; }
.sc-add { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.sc-empty { color: var(--muted); font-size: 13px; margin: 0 0 10px; }
.tag-script { font-size: 10px; font-weight: 700; color: var(--accent); border: 1px solid currentColor; border-radius: 4px; padding: 0 4px; margin-left: 4px; }
#scAdd .seg { margin: 0 0 12px; }
#scAdd textarea { width: 100%; min-height: 180px; resize: vertical; font: inherit; line-height: 1.7; padding: 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); }
#scAdd .sc-hint { font-size: 12px; color: var(--muted); margin: 6px 0 0; }
#scAdd input[type=file] { width: 100%; }
.sc-view { border: none; padding: 0; margin: 0; width: 100vw; height: 100dvh; max-width: none; max-height: none; background: var(--bg); color: var(--text); }
.sc-view[open] { display: grid; grid-template-rows: auto minmax(0, 1fr); grid-template-columns: minmax(0, 1fr); overflow: hidden; }
.sc-view::backdrop { background: var(--bg); }
.sc-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: calc(8px + env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) 8px max(10px, env(safe-area-inset-left)); border-bottom: 1px solid var(--line); background: var(--surface); }
.sc-title { flex: 1 1 120px; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-grp { display: inline-flex; border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
.sc-grp button { border: none; background: none; min-width: 40px; height: 36px; padding: 0 10px; font-size: 13px; color: var(--muted); }
.sc-grp button + button { border-left: 1px solid var(--line); }
.sc-grp button[aria-pressed=true] { background: var(--accent); color: var(--on-accent); font-weight: 600; }
.sc-sync { display: inline-flex; align-items: center; gap: 5px; font-size: 13px; white-space: nowrap; color: var(--muted); }
.sc-panes { display: flex; min-height: 0; min-width: 0; }
.sc-pane { flex: 1 1 0; min-width: 0; overflow: auto; position: relative; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
.sc-pane + .sc-pane { border-left: 1px solid var(--line); }
.sc-panes[data-l=a] .sc-pane[data-k=b], .sc-panes[data-l=b] .sc-pane[data-k=a] { display: none; }
.sc-lab { position: sticky; top: 0; left: 0; z-index: 2; display: flex; align-items: center; gap: 8px; padding: 6px 12px; font-size: 12px; font-weight: 700; color: var(--accent); background: var(--surface); border-bottom: 1px solid var(--line); }
.sc-lab select { min-width: 0; flex: 1; font-size: 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--text); padding: 3px 6px; }
.sc-lab span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 400; color: var(--muted); }
.sc-txt { max-width: 40em; margin: 0 auto; padding: 20px clamp(14px, 4vw, 36px) 40vh; font-size: var(--sc-fs, 17px); line-height: 1.9; overflow-wrap: anywhere; font-family: "Noto Serif JP", "Noto Serif KR", "Hiragino Mincho ProN", "Yu Mincho", serif; }
.sc-txt p { margin: 0 0 1.1em; }
.sc-txt .sp { color: var(--accent); font-weight: 700; margin-right: .4em; }
.sc-txt .sd { color: var(--muted); font-style: italic; }
.sc-txt h3 { font-size: .85em; color: var(--accent); margin: 2em 0 .8em; padding-top: .8em; border-top: 1px solid var(--line); }
.sc-pdf { padding: 12px 10px 40vh; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.sc-pg { flex: none; background: #fff; box-shadow: 0 1px 6px rgba(0,0,0,.18); position: relative; }
.sc-pg canvas { display: block; width: 100%; height: 100%; }
.sc-pg i { position: absolute; right: 6px; bottom: 3px; font: 11px/1 sans-serif; color: #999; font-style: normal; }
.sc-msg { padding: 40px 20px; text-align: center; color: var(--muted); font-size: 14px; }
@media (max-width: 700px) {
  .sc-panes { flex-direction: column; }
  .sc-pane + .sc-pane { border-left: 0; border-top: 2px solid var(--line); }
  .sc-title { flex-basis: 100%; order: -1; }
}
</style>`);

  /* ---------- 파일 읽기 ---------- */
  async function fileBlob(src) {
    if (window.VB_MOBILE) {
      try { const r = await (await caches.open('vb-images')).match(new URL(src, location.origin + '/__vb__/').href); if (r) return r.blob(); } catch {}
      throw new Error(L('이 기기에 파일이 없어요. 지금 동기화를 해 보세요.'));
    }
    const r = await fetch('/' + src);
    if (!r.ok) throw new Error(L('이 기기에 파일이 없어요. 지금 동기화를 해 보세요.'));
    return r.blob();
  }
  let pdfReady;
  function loadPdfJs() {
    if (!pdfReady) pdfReady = new Promise((ok, no) => {
      if (window.pdfjsLib) return ok(window.pdfjsLib);
      const s = document.createElement('script');
      s.src = BASE + 'pdf.min.js';
      s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + 'pdf.worker.min.js'; ok(window.pdfjsLib); };
      s.onerror = () => { pdfReady = null; no(new Error(L('PDF 보기 도구를 불러오지 못했어요.'))); };
      document.head.appendChild(s);
    });
    return pdfReady;
  }

  /* ---------- 상세 화면의 '대본' 칸 ---------- */
  function section(w) {
    const list = w.scripts || [];
    return `<section class="sc-card">
      <div class="sec-head"><h2>${L('대본')}</h2>${list.length ? `<button type="button" class="primary-btn" data-sact="open">${L('대본 펴기')}</button>` : ''}</div>
      ${list.length ? `<ul class="sc-list">${list.map((x, i) => `<li><span class="sc-k ${x.kind}">${kindLabel(x.kind)}</span><span class="sc-n">${esc(niceName(x.name) || (x.type === 'pdf' ? 'PDF' : L('텍스트')))}</span><span class="sc-sz">${x.size ? size(x.size) : ''}</span><button type="button" class="link-btn danger-link" data-sact="del" data-i="${i}">${L('빼기')}</button></li>`).join('')}</ul>`
        : `<p class="sc-empty">${L('원문 PDF와 번역을 붙여 두면 들으면서 나란히 볼 수 있어요.')}</p>`}
      <div class="sc-add"><button type="button" class="ghost-btn" data-sact="add" data-k="a">${L('+ 원문')}</button><button type="button" class="ghost-btn" data-sact="add" data-k="b">${L('+ 번역')}</button></div>
    </section>`;
  }
  const detail = document.getElementById('detail');
  detail.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-sact]');
    if (!b || !S.detail) return;
    const w = S.detail;
    if (b.dataset.sact === 'open') return openViewer(w);
    if (b.dataset.sact === 'add') return openAdd(w, b.dataset.k);
    if (b.dataset.sact === 'del') {
      // 실수로 지우지 않게 한 번 더 눌러야 빠져요. 파일은 '쓰지 않는 이미지 정리'에서 지워져요.
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = L('한 번 더 누르면 빠져요'); setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = L('빼기'); } }, 4000); return; }
      const list = [...(w.scripts || [])];
      list.splice(+b.dataset.i, 1);
      await save(w.id, { scripts: list });
    }
  });

  /* ---------- 대본 붙이기 ---------- */
  function openAdd(w, kind) {
    let dlg = document.getElementById('scAdd');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'scAdd'; dlg.className = 'modal'; document.body.appendChild(dlg); }
    let mode = 'file';
    const draw = () => {
      dlg.innerHTML = `<form method="dialog"><div class="m-head"><h2>${L('{k} 붙이기', { k: kindLabel(kind) })}</h2><button type="button" class="close" data-close aria-label="${L('닫기')}">×</button></div>
        <div class="m-body">
          <div class="seg" role="group"><button type="button" data-m="file" class="${mode === 'file' ? 'on' : ''}">${L('파일 고르기')}</button><button type="button" data-m="paste" class="${mode === 'paste' ? 'on' : ''}">${L('붙여넣기·직접 쓰기')}</button></div>
          ${mode === 'file'
            ? `<input type="file" id="scFile" accept="application/pdf,text/plain,.pdf,.txt,.md" multiple><p class="sc-hint">${L('PDF나 텍스트 파일 (한 개 25MB까지). 여러 개를 한 번에 골라도 돼요.')}</p>`
            : `<label class="field">${L('이름')}<input id="scName" value="${esc(kindLabel(kind))}"></label><textarea id="scText" placeholder="${L('빈 줄로 문단을 나눠요. 「이름: 대사」는 화자로, Track 1 같은 줄은 소제목으로 보여요.')}"></textarea>`}
          <p class="sc-hint" id="scMsg"></p>
        </div>
        <div class="m-foot"><span class="spacer"></span><button type="button" class="ghost-btn" data-close>${L('취소')}</button><button type="button" class="primary-btn" id="scSave">${L('붙이기')}</button></div></form>`;
      dlg.querySelectorAll('[data-m]').forEach((x) => (x.onclick = () => { mode = x.dataset.m; draw(); }));
      dlg.querySelectorAll('[data-close]').forEach((x) => (x.onclick = () => dlg.close()));
      dlg.querySelector('#scSave').onclick = async (ev) => {
        const btn = ev.currentTarget;
        const msg = dlg.querySelector('#scMsg');
        const items = [];
        if (mode === 'file') {
          for (const f of dlg.querySelector('#scFile').files) {
            const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
            items.push({ blob: pdf ? f : new Blob([await f.text()], { type: 'text/plain' }), type: pdf ? 'pdf' : 'text', name: niceName(f.name) });
          }
        } else {
          const t = dlg.querySelector('#scText').value;
          if (t.trim()) items.push({ blob: new Blob([t], { type: 'text/plain' }), type: 'text', name: dlg.querySelector('#scName').value.trim() || kindLabel(kind) });
        }
        if (!items.length) { msg.textContent = L('붙일 내용이 없어요.'); return; }
        btn.disabled = true;
        try {
          const added = [];
          for (const [i, it] of items.entries()) {
            msg.textContent = L('올리는 중… {n}/{t}', { n: i + 1, t: items.length });
            const r = await api('api/script-upload?work=' + encodeURIComponent(w.id), { body: it.blob, raw: true, type: it.blob.type });
            added.push({ src: r.src, kind, type: it.type, name: it.name, size: r.size || it.blob.size });
          }
          dlg.close();
          await save(w.id, { scripts: [...(S.detail?.id === w.id ? S.detail.scripts || [] : w.scripts || []), ...added] }, { quiet: false });
        } catch (err) { msg.textContent = err.message || String(err); btn.disabled = false; }
      };
    };
    draw();
    dlg.showModal();
  }

  /* ---------- 대본 뷰어 ---------- */
  const view = ls.get('voicebox.scriptView', { fs: 17, layout: 'ab', sync: true });
  let V = null; // 지금 펼친 작품과 상태
  let dlg;
  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'sc-view';
    dlg.innerHTML = `<div class="sc-bar">
        <button type="button" class="ghost-btn" data-v="close">${L('‹ 닫기')}</button>
        <div class="sc-title" id="scTitle"></div>
        <div class="sc-grp" role="group" aria-label="${L('보기')}"><button type="button" data-l="ab">${L('나란히')}</button><button type="button" data-l="a">${L('원문')}</button><button type="button" data-l="b">${L('번역')}</button></div>
        <div class="sc-grp" role="group" aria-label="${L('글자 크기')}"><button type="button" data-v="fs-" aria-label="${L('작게')}">가−</button><button type="button" data-v="fs+" aria-label="${L('크게')}">가+</button></div>
        <label class="sc-sync"><input type="checkbox" id="scSync">${L('함께 스크롤')}</label>
      </div>
      <div class="sc-panes" id="scPanes"><div class="sc-pane" data-k="a"></div><div class="sc-pane" data-k="b"></div></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.l) setLayout(b.dataset.l, true);
      if (b.dataset.v === 'close') dlg.close();
      if (b.dataset.v === 'fs-') setFs(view.fs - 1);
      if (b.dataset.v === 'fs+') setFs(view.fs + 1);
    });
    dlg.addEventListener('change', (e) => {
      if (e.target.id === 'scSync') { view.sync = e.target.checked; ls.set('voicebox.scriptView', view); }
      if (e.target.dataset.pick) { const k = e.target.dataset.pick; V.pick[k] = +e.target.value; fill(k, 0); }
    });
    dlg.addEventListener('close', () => { savePos(); V = null; for (const p of panes()) { p.innerHTML = ''; p._pdf = null; } });
    for (const p of dlg.querySelectorAll('.sc-pane')) p.addEventListener('scroll', onScroll, { passive: true });
    new ResizeObserver(() => { clearTimeout(build.t); build.t = setTimeout(() => panes().forEach((p) => p._pdf && layoutPdf(p)), 200); }).observe(dlg.querySelector('#scPanes'));
  }
  const panes = () => [...dlg.querySelectorAll('.sc-pane')];
  const pane = (k) => dlg.querySelector(`.sc-pane[data-k="${k}"]`);
  function setLayout(l, remember) {
    dlg.querySelector('#scPanes').dataset.l = l;
    dlg.querySelectorAll('[data-l]').forEach((b) => b.tagName === 'BUTTON' && b.setAttribute('aria-pressed', String(b.dataset.l === l)));
    if (remember) { view.layout = l; ls.set('voicebox.scriptView', view); }
    requestAnimationFrame(() => panes().forEach((p) => p._pdf && layoutPdf(p)));
  }
  function setFs(v) {
    view.fs = Math.min(30, Math.max(12, v));
    ls.set('voicebox.scriptView', view);
    dlg.style.setProperty('--sc-fs', view.fs + 'px');
    panes().forEach((p) => p._pdf && layoutPdf(p));
  }

  function openViewer(w) {
    if (!dlg) build();
    const files = { a: (w.scripts || []).map((x, i) => [x, i]).filter(([x]) => x.kind === 'a'), b: (w.scripts || []).map((x, i) => [x, i]).filter(([x]) => x.kind === 'b') };
    const pos = ls.get('voicebox.scriptPos', {})[w.id] || {};
    V = { id: w.id, files, pick: { a: pos.ia ?? 0, b: pos.ib ?? 0 }, pos };
    for (const k of ['a', 'b']) if (V.pick[k] >= files[k].length) V.pick[k] = 0;
    dlg.querySelector('#scTitle').textContent = displayTitle(w);
    dlg.querySelector('#scSync').checked = view.sync !== false;
    setFs(view.fs);
    setLayout(files.a.length && !files.b.length ? 'a' : !files.a.length && files.b.length ? 'b' : view.layout || 'ab');
    dlg.showModal();
    fill('a', pos.a || 0);
    fill('b', pos.b || 0);
  }

  // 대본 글: 빈 줄로 문단, '이름: 대사' / '이름「대사」'는 화자, (지문)은 흐리게, Track 줄은 소제목
  function lineHtml(l) {
    if ((/^\s*(#+|track\s*\d+|トラック\s*\d+|트랙\s*\d+)/i.test(l) || /^\s*[=＝─━-]{3,}.*[=＝─━-]{3,}\s*$/.test(l)) && l.trim().length < 50) return { h: `<h3>${esc(l.replace(/^\s*#+\s*/, '').replace(/^\s*[=＝─━-]{3,}\s*|\s*[=＝─━-]{3,}\s*$/g, ''))}</h3>` };
    if (/^\s*[（(][^）)]*[）)]\s*$/.test(l)) return `<span class="sd">${esc(l)}</span>`;
    const m = l.match(/^\s*([^\s：:「『（(]{1,14})\s*(?:[：:]\s*|(?=[「『]))(.+)$/);
    return m ? `<span class="sp">${esc(m[1])}</span>${esc(m[2])}` : esc(l);
  }
  function textHtml(t) {
    return t.replace(/\r/g, '').split(/\n\s*\n/).map((block) => {
      const out = []; let buf = [];
      for (const l of block.split('\n')) { const r = lineHtml(l); if (r.h) { if (buf.length) out.push('<p>' + buf.join('<br>') + '</p>'); buf = []; out.push(r.h); } else buf.push(r); }
      if (buf.length) out.push('<p>' + buf.join('<br>') + '</p>');
      return out.join('');
    }).join('');
  }

  async function fill(k, ratio) {
    const p = pane(k), cur = V;
    const list = cur.files[k];
    p._pdf = null;
    const x = list[cur.pick[k]]?.[0];
    p.innerHTML = `<div class="sc-lab">${kindLabel(k)}${list.length > 1
      ? `<select data-pick="${k}" aria-label="${L('파일 고르기')}">${list.map(([f], i) => `<option value="${i}"${i === cur.pick[k] ? ' selected' : ''}>${esc(niceName(f.name) || f.type)}</option>`).join('')}</select>`
      : x ? `<span>${esc(niceName(x.name))}</span>` : ''}</div>`;
    const msg = (t) => { let m = p.querySelector('.sc-msg'); if (!m) { m = document.createElement('div'); m.className = 'sc-msg'; p.appendChild(m); } m.textContent = t; return m; };
    if (!x) { msg(L('{k}이 아직 없어요. 상세 화면에서 붙일 수 있어요.', { k: kindLabel(k) })); return; }
    const m = msg(L('불러오는 중…'));
    try {
      const blob = await fileBlob(x.src);
      if (V !== cur) return;
      if (x.type === 'text') {
        m.remove();
        const d = document.createElement('div'); d.className = 'sc-txt'; d.innerHTML = textHtml(await blob.text()); p.appendChild(d);
      } else {
        const lib = await loadPdfJs();
        const doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), cMapUrl: BASE + 'cmaps/', cMapPacked: true, standardFontDataUrl: BASE + 'standard_fonts/' }).promise;
        const pages = [];
        for (let i = 1; i <= doc.numPages; i++) { m.textContent = L('페이지 준비 중 {n}/{t}', { n: i, t: doc.numPages }); const pg = await doc.getPage(i); pages.push({ pg, vp: pg.getViewport({ scale: 1 }) }); }
        if (V !== cur) return;
        m.remove();
        const box = document.createElement('div'); box.className = 'sc-pdf';
        box.innerHTML = pages.map((_, i) => `<div class="sc-pg" data-i="${i}"><i>${i + 1}</i></div>`).join('');
        p.appendChild(box);
        p._pdf = { pages, box };
        layoutPdf(p);
      }
      requestAnimationFrame(() => setTop(p, ratio * (p.scrollHeight - p.clientHeight)));
    } catch (e) { msg(L('열지 못했어요: ') + (e.message || e)); }
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && drawPage(e.target)), { rootMargin: '900px 0px' });
  function layoutPdf(p) {
    if (!p.offsetParent) return;
    const { pages, box } = p._pdf;
    const w = Math.max(200, (p.clientWidth - 20) * view.fs / 17);
    box.querySelectorAll('.sc-pg').forEach((el) => { const { vp } = pages[el.dataset.i]; el.style.width = w + 'px'; el.style.height = (w * vp.height / vp.width) + 'px'; el._w = 0; io.unobserve(el); io.observe(el); });
  }
  async function drawPage(el) {
    const p = el.closest('.sc-pane');
    if (!p?._pdf) return;
    const w = parseFloat(el.style.width);
    if (el._w === w) return;
    el._w = w;
    const { pg, vp } = p._pdf.pages[el.dataset.i];
    const v = pg.getViewport({ scale: Math.min(4, w / vp.width * (window.devicePixelRatio || 1)) });
    const c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
    try { await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; el.querySelector('canvas')?.remove(); el.prepend(c); } catch { el._w = 0; }
  }

  const ratio = (p) => (p.scrollHeight > p.clientHeight ? p.scrollTop / (p.scrollHeight - p.clientHeight) : 0);
  // 코드로 옮긴 스크롤은 '함께 스크롤'을 다시 일으키지 않게 표시해 둬요. (값이 같으면 스크롤 알림이 안 와서 표시하지 않아요)
  const setTop = (p, t) => { if (Math.abs(p.scrollTop - t) > 1) { p._quiet = true; p.scrollTop = t; } };
  let posTimer;
  function onScroll(e) {
    const p = e.target;
    if (p._quiet) { p._quiet = false; return; }
    const o = panes().find((x) => x !== p);
    if (view.sync !== false && dlg.querySelector('#scPanes').dataset.l === 'ab' && o.scrollHeight > o.clientHeight) setTop(o, ratio(p) * (o.scrollHeight - o.clientHeight));
    clearTimeout(posTimer); posTimer = setTimeout(savePos, 1500);
  }
  // 읽던 위치는 이 기기에만 기억해요. (동기화하면 작품이 매번 바뀐 것으로 보여서 저장소에는 넣지 않아요)
  function savePos() {
    if (!V) return;
    const all = ls.get('voicebox.scriptPos', {});
    const at = (k) => (pane(k).offsetParent ? +ratio(pane(k)).toFixed(4) : V.pos[k] || 0);
    all[V.id] = { a: at('a'), b: at('b'), ia: V.pick.a, ib: V.pick.b };
    ls.set('voicebox.scriptPos', all);
  }

  window.VBScripts = { section };
})();
