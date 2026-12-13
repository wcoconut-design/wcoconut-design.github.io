// Copyright 2026 @w_coconut. All rights reserved.
// 대본 뷰어 (개인판 기능): 작품에 원문 PDF·번역 텍스트를 붙이고, 책처럼 나란히 펴서 읽어요.
// PC 로컬판과 개인용 폰 앱에서만 불러와요(window.VB_SCRIPTS). 배포용 폰 앱에는 이 파일이 들어가지 않아요.
// 파일은 images/작품/s-….pdf|txt 로 저장되고, 동기화 상자로 표지 이미지처럼 같이 옮겨져요.
// 읽던 위치는 api/script-pos (PC: data/script-pos.json, 폰: 기기 저장소)에 두고 '지금 동기화' 때 기기끼리 맞춰요.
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
  // 파일 이름·종류 정보는 폰에서 비거나 틀릴 때가 있어서, 내용 첫머리(%PDF-)로 PDF인지 판단해요.
  const isPdfBytes = (u8) => { const n = Math.min(u8.length - 4, 1024); for (let i = 0; i < n; i++) if (u8[i] === 0x25 && u8[i + 1] === 0x50 && u8[i + 2] === 0x44 && u8[i + 3] === 0x46 && u8[i + 4] === 0x2d) return true; return false; };
  // 글 파일: UTF-8 → Shift-JIS → EUC-KR 순으로 깨지지 않는 방식을 찾아 읽어요.
  function decodeText(u8) {
    if (u8[0] === 0xff && u8[1] === 0xfe) return new TextDecoder('utf-16le').decode(u8);
    if (u8[0] === 0xfe && u8[1] === 0xff) return new TextDecoder('utf-16be').decode(u8);
    for (const enc of ['utf-8', 'shift_jis', 'euc-kr']) { try { return new TextDecoder(enc, { fatal: true }).decode(u8).replace(/^\uFEFF/, ''); } catch {} }
    return new TextDecoder('utf-8').decode(u8).replace(/^\uFEFF/, '');
  }
  async function readPicked(f) {
    const u8 = new Uint8Array(await f.arrayBuffer());
    if (isPdfBytes(u8)) return { blob: new Blob([u8], { type: 'application/pdf' }), type: 'pdf' };
    return { blob: new Blob([decodeText(u8)], { type: 'text/plain' }), type: 'text' };
  }
  const size = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB');
  const workOf = (id) => S.works.find((x) => x.id === id) || (S.detail?.id === id ? S.detail : null);

  document.head.insertAdjacentHTML('beforeend', `<style>
.sc-card .sc-list, .sc-quotes { list-style: none; margin: 0 0 10px; padding: 0; display: grid; gap: 6px; }
.sc-card .sc-list li { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 8px; font-size: 13px; }
.sc-k { flex: none; font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 99px; background: var(--accent); color: var(--on-accent); }
.sc-k.b { background: none; color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.sc-n { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-sz { flex: none; color: var(--muted); font-size: 12px; }
.sc-add { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.sc-empty { color: var(--muted); font-size: 13px; margin: 0 0 10px; }
.sc-qh { font-size: 13px; font-weight: 600; margin: 16px 0 8px; }
.sc-quotes li { border-left: 3px solid var(--accent); padding: 6px 10px; background: var(--bg); border-radius: 0 8px 8px 0; font-size: 14px; line-height: 1.6; }
.sc-qt { display: block; white-space: pre-wrap; overflow-wrap: anywhere; }
.sc-qa { display: flex; gap: 12px; justify-content: flex-end; margin-top: 4px; font-size: 12px; }
.tag-script { font-size: 10px; font-weight: 700; color: var(--accent); border: 1px solid currentColor; border-radius: 4px; padding: 0 4px; margin-left: 4px; }
.sc-resume { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
.sc-resume button { display: flex; align-items: center; gap: 10px; text-align: left; width: 100%; padding: 10px 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--text); }
.sc-resume .tx { flex: 1; min-width: 0; }
.sc-resume .t { display: block; font-weight: 600; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-resume .s { flex: none; font-size: 12px; color: var(--muted); }
.sc-resume .bar { display: block; height: 3px; border-radius: 3px; background: var(--line); margin-top: 6px; overflow: hidden; }
.sc-resume .bar i { display: block; height: 100%; background: var(--accent); }
#scHome .sc-resume { padding: 0 16px; }
#scSide { margin: 0 0 8px; }
#scSide .lbl { font-size: 11px; color: var(--muted); margin: 0 0 4px 2px; }
#scSide button { padding: 8px 10px; border-radius: 8px; }
#scAdd .seg { margin: 0 0 12px; }
#scAdd textarea { width: 100%; min-height: 180px; resize: vertical; font: inherit; line-height: 1.7; padding: 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); }
#scAdd .sc-hint { font-size: 12px; color: var(--muted); margin: 6px 0 0; }
#scAdd input[type=file] { width: 100%; }

.sc-view { --sc-acc: var(--accent); --sc-bg: var(--bg); --sc-ink: var(--text); --sc-mute: var(--muted); --sc-bar: var(--surface); border: none; padding: 0; margin: 0; width: 100vw; height: 100dvh; max-width: none; max-height: none; background: var(--sc-bg); color: var(--sc-ink); }
.sc-view[data-bg=paper] { --sc-acc: #8A4B2A; --sc-bg: #F4ECDD; --sc-ink: #3A2E22; --sc-mute: #85705A; --sc-bar: #EFE5D2; }
.sc-view[data-bg=night] { --sc-acc: #9FB0FF; --sc-bg: #101114; --sc-ink: #D9D6CF; --sc-mute: #8C8A85; --sc-bar: #17181C; }
.sc-view[open] { display: grid; grid-template-rows: auto minmax(0, 1fr); grid-template-columns: minmax(0, 1fr); overflow: hidden; }
.sc-view::backdrop { background: var(--bg); }
.sc-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: calc(8px + env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) 8px max(10px, env(safe-area-inset-left)); border-bottom: 1px solid color-mix(in srgb, var(--sc-ink) 14%, transparent); background: var(--sc-bar); color: var(--sc-ink); }
.sc-view.imm .sc-bar, .sc-view.imm .sc-lab { display: none; }
.sc-view.imm[open] { grid-template-rows: minmax(0, 1fr); }
.sc-view.imm .sc-panes { padding-top: env(safe-area-inset-top); }
.sc-bar .ghost-btn { background: transparent; color: inherit; border-color: color-mix(in srgb, var(--sc-ink) 18%, transparent); }
.sc-title { flex: 1 1 120px; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-grp { display: inline-flex; border: 1px solid color-mix(in srgb, var(--sc-ink) 18%, transparent); border-radius: 8px; overflow: hidden; }
.sc-grp button { border: none; background: none; min-width: 40px; height: 36px; padding: 0 10px; font-size: 13px; color: var(--sc-mute); }
.sc-grp button + button { border-left: 1px solid color-mix(in srgb, var(--sc-ink) 18%, transparent); }
.sc-grp button[aria-pressed=true] { background: var(--sc-acc); color: var(--sc-bg); font-weight: 600; }
.sc-ib { min-width: 44px; justify-content: center; }
.sc-panes { display: flex; min-height: 0; min-width: 0; }
.sc-panes.sc-switching { visibility: hidden; }
.sc-pane { flex: 1 1 0; min-width: 0; overflow: auto; position: relative; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; background: var(--sc-bg); }
.sc-pane + .sc-pane { border-left: 1px solid color-mix(in srgb, var(--sc-ink) 14%, transparent); }
.sc-panes[data-l=a] .sc-pane[data-k=b], .sc-panes[data-l=b] .sc-pane[data-k=a] { display: none; }
.sc-lab { position: sticky; top: 0; left: 0; z-index: 2; display: flex; align-items: center; gap: 8px; padding: 6px 12px; font-size: 12px; font-weight: 700; color: var(--sc-acc); background: var(--sc-bar); border-bottom: 1px solid color-mix(in srgb, var(--sc-ink) 12%, transparent); }
.sc-lab select { min-width: 0; flex: 1; font-size: 12px; border: 1px solid color-mix(in srgb, var(--sc-ink) 18%, transparent); border-radius: 6px; background: var(--sc-bg); color: var(--sc-ink); padding: 3px 6px; }
.sc-lb { flex: none; border: none; background: none; color: var(--sc-acc); font: inherit; font-size: 13px; padding: 2px 6px; border-radius: 6px; cursor: pointer; }
.sc-lb[hidden] { display: none; }
.sc-lb:hover { background: color-mix(in srgb, var(--sc-acc) 12%, transparent); }
.sc-ed { display: block; margin: 4px 0 8px; }
.sc-ed textarea { display: block; width: 100%; min-height: 2.6em; resize: none; overflow: hidden; font: inherit; line-height: inherit; color: var(--sc-ink); background: var(--sc-bg); border: 2px solid var(--sc-acc); border-radius: 8px; padding: 6px 8px; box-sizing: border-box; }
.sc-edb { display: flex; gap: 8px; align-items: center; justify-content: flex-end; margin-top: 6px; font-size: 12px; }
.sc-edb span { margin-right: auto; color: var(--sc-mute); }
.sc-edb button { font-size: 13px; padding: 6px 14px; }
.sc-fd { display: grid; gap: 6px; padding: 6px 16px; }
.sc-fd input { height: 38px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); padding: 0 10px; font-size: 16px; }
.sc-fc { flex: 1; font-size: 13px; color: var(--muted); }
.sc-fh { margin: 2px 16px 10px; font-size: 12px; color: var(--muted); }
.sc-lab span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 400; color: var(--sc-mute); }
.sc-txt { max-width: 40em; margin: 0 auto; padding: 20px clamp(14px, 4vw, 36px) 40vh; font-size: var(--sc-fs, 17px); line-height: var(--sc-lh, 1.9); overflow-wrap: anywhere; }
/* 글꼴: 테마(앱 디자인 글꼴) · 고딕 · 명조 · 강원. 폰에는 한국어 명조가 없어서 필요한 글꼴은 그때 불러와요. */
.sc-view[data-font=theme] .sc-txt { font-family: var(--font, "Pretendard Variable", Pretendard, -apple-system, "Hiragino Sans", "Apple SD Gothic Neo", sans-serif); }
.sc-view[data-font=sans] .sc-txt { font-family: "Pretendard Variable", Pretendard, "Noto Sans JP", -apple-system, "Hiragino Sans", "Apple SD Gothic Neo", sans-serif; }
.sc-view[data-font=serif] .sc-txt { font-family: "Noto Serif KR", "Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", "AppleMyungjo", serif; }
.sc-view[data-font=gangwon] .sc-txt { font-family: "VB Gangwon", "Klee One", "Apple SD Gothic Neo", sans-serif; }
.sc-txt p { margin: 0 0 1.1em; }
.sc-txt p.np { margin: 0 0 .5em; }
.sc-txt p.np > .ln:not(.ni) { display: inline-block; text-indent: 1em; }
.sc-tabs { flex-basis: 100%; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding-top: 2px; }
.sc-tabs[hidden] { display: none; }
.sc-tabs::-webkit-scrollbar { display: none; }
.sc-tabs button { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 99px; border: 1px solid color-mix(in srgb, var(--sc-ink) 18%, transparent); background: transparent; color: var(--sc-mute); font-size: 13px; max-width: 70vw; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-tabs button[aria-selected=true] { border-color: var(--sc-acc); color: var(--sc-ink); font-weight: 600; box-shadow: inset 0 0 0 1px var(--sc-acc); }
.sc-tabs .sc-k { font-size: 10px; padding: 1px 6px; }
.sc-k.extra { background: #B5624A; }
.sc-groups { display: grid; gap: 8px; margin: 0 0 10px; }
.sc-g { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; }
.sc-gt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.sc-gt b { font-weight: 600; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-gt small { font-size: 12px; color: var(--muted); }
.sc-open { height: 34px; padding: 0 14px; }
.sc-edit { width: 36px; justify-content: center; padding: 0; }
.sc-qf { margin-right: auto; color: var(--muted); }
.sc-form { display: grid; gap: 12px; }
.sc-form .seg { margin: 0; }
.sc-fr { display: flex; align-items: center; gap: 12px; font-size: 14px; }
.sc-fr > span { flex: none; width: 5.5em; color: var(--muted); }
.sc-fr input { flex: 1; min-width: 0; height: 38px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); padding: 0 10px; font-size: 16px; }
.sc-fr .seg { flex: 1; }
.sc-check { display: flex; align-items: center; gap: 8px; font-size: 14px; }
.sc-files { display: grid; gap: 6px; }
.sc-fl { display: flex; align-items: center; gap: 8px; }
.sc-fl input { flex: 1; min-width: 0; height: 36px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); padding: 0 10px; font-size: 16px; }
#scAdd textarea, #scEdit textarea { width: 100%; min-height: 180px; resize: vertical; font: inherit; line-height: 1.7; padding: 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); }
#scAdd input[type=file] { width: 100%; }
#scAdd .sc-hint, #scEdit .sc-hint { font-size: 12px; color: var(--muted); margin: 0; }
.sc-txt .ln { border-radius: 4px; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; transition: background .2s; }
.sc-txt .ln.q { background: color-mix(in srgb, var(--sc-acc) 22%, transparent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--sc-acc) 22%, transparent); }
.sc-txt .ln.press { background: color-mix(in srgb, var(--sc-acc) 12%, transparent); }
.sc-txt .ln.flash { background: color-mix(in srgb, var(--sc-acc) 40%, transparent); }
@media (hover: hover) and (pointer: fine) { .sc-txt .ln { -webkit-user-select: text; user-select: text; } }
.sc-txt .lno { display: inline-block; min-width: 2.6em; margin-right: .5em; font: 11px/1 ui-monospace, Menlo, monospace; color: var(--sc-mute); opacity: .7; text-align: right; user-select: none; -webkit-user-select: none; }
.sc-txt h3.pg { font-size: .72em; font-weight: 600; color: var(--sc-mute); border-top-style: dashed; margin: 1.6em 0 .6em; }
.sc-txt .sp { color: var(--sc-acc); font-weight: 700; margin-right: .4em; }
.sc-txt .sd { color: var(--sc-mute); font-style: italic; }
.sc-txt h3 { font-size: .85em; color: var(--sc-acc); margin: 2em 0 .8em; padding-top: .8em; border-top: 1px solid color-mix(in srgb, var(--sc-ink) 14%, transparent); }
.sc-pdf { padding: 12px 10px 40vh; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.sc-pg { flex: none; background: #fff; box-shadow: 0 1px 6px rgba(0,0,0,.18); position: relative; overflow: hidden; }
.sc-pg canvas { position: absolute; display: block; }
.sc-view[data-bg=night] .sc-pg { background: #111; box-shadow: none; }
.sc-view[data-bg=night] .sc-pg canvas { filter: invert(.9) hue-rotate(180deg); }
.sc-view[data-bg=paper] .sc-pg { background: #FBF5EA; }
.sc-view[data-bg=paper] .sc-pg canvas { mix-blend-mode: multiply; }
.sc-pg i { position: absolute; right: 6px; bottom: 3px; font: 11px/1 sans-serif; color: #999; font-style: normal; z-index: 1; }
.sc-msg { padding: 40px 20px; text-align: center; color: var(--sc-mute); font-size: 14px; }
.sc-pop { position: absolute; z-index: 5; right: max(10px, env(safe-area-inset-right)); top: calc(54px + env(safe-area-inset-top)); width: min(340px, calc(100vw - 20px)); max-height: min(70dvh, 560px); overflow: auto; background: var(--surface); color: var(--text); border: 1px solid var(--line); border-radius: 14px; box-shadow: 0 18px 40px rgba(0,0,0,.25); padding: 6px 0; }
.sc-pop[hidden] { display: none; }
.sc-pop h4 { margin: 10px 16px 4px; font-size: 12px; color: var(--muted); font-weight: 600; }
.sc-pop .it { display: flex; gap: 8px; align-items: baseline; width: 100%; text-align: left; border: none; background: none; color: inherit; padding: 9px 16px; font-size: 14px; }
.sc-pop .it:hover { background: var(--bg); }
.sc-pop .it small { margin-left: auto; color: var(--muted); font-size: 12px; flex: none; }
.sc-pop .it span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-pop .row { display: flex; align-items: center; gap: 8px; padding: 8px 16px; font-size: 14px; }
.sc-pop .row > span:first-child { flex: 1; }
.sc-pop .row input[type=number] { width: 72px; height: 34px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); padding: 0 8px; font-size: 16px; }
.sc-pop .seg { margin: 0; flex: none; }
.sc-pop .seg button { padding: 6px 10px; font-size: 13px; flex: none; }
.sc-pop .fsn { min-width: 2.2em; text-align: center; font-variant-numeric: tabular-nums; color: var(--muted); }
.sc-pop .empty { padding: 8px 16px 12px; color: var(--muted); font-size: 13px; }
.sc-menu { position: absolute; z-index: 6; display: flex; gap: 2px; padding: 4px; background: #24262E; border: 1px solid rgba(255,255,255,.14); border-radius: 10px; box-shadow: 0 10px 24px rgba(0,0,0,.35); }
.sc-menu button { border: none; background: none; color: #fff; font-size: 13px; padding: 8px 12px; border-radius: 7px; white-space: nowrap; }
.sc-menu button:hover { background: rgba(255,255,255,.12); }
@media (max-width: 700px) {
  .sc-panes { flex-direction: column; }
  .sc-pane + .sc-pane { border-left: 0; border-top: 2px solid color-mix(in srgb, var(--sc-ink) 14%, transparent); }
  .sc-title { flex-basis: 100%; order: -1; }
  .sc-pop { top: calc(98px + env(safe-area-inset-top)); }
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

  /* ---------- 읽던 위치 (기기 저장 + 동기화) ---------- */
  let POS = null;
  async function posAll(fresh) {
    if (POS && !fresh) return POS;
    try { POS = await api('api/script-pos'); } catch { POS = POS || {}; }
    // 예전 판(2.2.0)이 이 브라우저에만 적어 둔 위치를 옮겨요.
    const old = ls.get('voicebox.scriptPos', null);
    if (old && typeof old === 'object') {
      const items = {};
      for (const [id, v] of Object.entries(old)) if (!POS[id]) items[id] = { ...v, at: new Date(0).toISOString() };
      try { if (Object.keys(items).length) POS = await api('api/script-pos', { body: { items } }); localStorage.removeItem('voicebox.scriptPos'); } catch {}
    }
    return POS;
  }
  // 한 번에 하나씩 보내요 (폰은 저장소를 읽고 쓰는 사이에 다른 요청이 끼면 앞의 것이 사라질 수 있어요).
  let posChain = Promise.resolve();
  function putPos(items) {
    POS = POS || {};
    const at = new Date().toISOString();
    for (const [k, v] of Object.entries(items)) POS[k] = items[k] = { ...v, at };
    posChain = posChain.then(() => api('api/script-pos', { body: { items } })).catch(() => {});
  }

  /* ---------- 대본·부록 묶음 ---------- */
  // 파일마다 종류(cat: 대본 'script' / 부록 'extra')와 제목(title)이 있어요. 종류와 제목이 같은 원문·번역이 한 묶음이에요.
  const CAT = { script: '대본', extra: '부록' };
  const catOf = (x) => (x?.cat === 'extra' ? 'extra' : 'script');
  const gidOf = (cat, title) => { let h = 0x811c9dc5; for (const c of cat + '|' + title) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0; return h.toString(16).padStart(8, '0'); };
  function groupsOf(w) {
    const map = new Map();
    (w.scripts || []).forEach((x, i) => {
      const cat = catOf(x), title = x.title || '', gid = gidOf(cat, title);
      if (!map.has(gid)) map.set(gid, { gid, cat, title, asScript: false, files: { a: [], b: [] }, idx: [] });
      const g = map.get(gid);
      g.files[x.kind].push(x); g.idx.push(i);
      if (x.asScript) g.asScript = true;
    });
    return [...map.values()].sort((a, b) => (a.cat === b.cat ? 0 : a.cat === 'script' ? -1 : 1));
  }
  const groupLabel = (g) => L(CAT[g.cat]) + (g.title ? ' ' + g.title : '');
  const groupDesc = (g) => ['a', 'b'].filter((k) => g.files[k].length).map((k) => kindLabel(k) + (g.files[k].some((f) => f.type === 'pdf') ? ' PDF' : '') + (g.files[k].length > 1 ? ` ${g.files[k].length}` : '')).join(' · ');

  /* ---------- 상세 화면의 '대본·부록' 칸 ---------- */
  function section(w) {
    const gs = groupsOf(w);
    const qs = w.quotes || [];
    return `<section class="sc-card">
      <div class="sec-head"><h2>${L('대본·부록')}</h2></div>
      ${gs.length ? `<div class="sc-groups">${gs.map((g) => `<div class="sc-g">
          <span class="sc-k ${g.cat}">${L(CAT[g.cat])}</span>
          <span class="sc-gt">${g.title ? `<b>${esc(g.title)}</b>` : ''}<small>${esc(groupDesc(g))}</small></span>
          <button type="button" class="primary-btn sc-open" data-sact="open" data-g="${g.gid}">${L('펴기')}</button>
          <button type="button" class="ghost-btn sc-edit" data-sact="edit" data-g="${g.gid}" aria-label="${L('고치기')}" title="${L('고치기')}">✎</button>
        </div>`).join('')}</div>`
        : `<p class="sc-empty">${L('원문 PDF와 번역을 붙여 두면 들으면서 나란히 볼 수 있어요.')}</p>`}
      <div class="sc-add"><button type="button" class="ghost-btn" data-sact="add">${L('+ 대본·부록 붙이기')}</button></div>
      ${qs.length ? `<div class="sc-qh">${L('명대사')} ${qs.length}</div><ul class="sc-quotes">${qs.map((q, i) => `<li><span class="sc-qt">${esc(q.text)}</span><span class="sc-qa">${q.from ? `<small class="sc-qf">${esc(q.from)}</small>` : ''}<button type="button" class="link-btn" data-sact="qrev" data-i="${i}">${L('감상에 넣기')}</button><button type="button" class="link-btn danger-link" data-sact="qdel" data-i="${i}">${L('빼기')}</button></span></li>`).join('')}</ul>` : ''}
    </section>`;
  }
  // 실수로 지우지 않게 한 번 더 눌러야 빠져요.
  const twoStep = (b, label) => {
    if (b.dataset.sure) return true;
    b.dataset.sure = '1'; b.textContent = L('한 번 더 누르면 빠져요');
    setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = label; } }, 4000);
    return false;
  };
  document.getElementById('detail').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-sact]');
    if (!b || !S.detail) return;
    const w = S.detail;
    const act = b.dataset.sact;
    if (act === 'open') return openViewer(w, b.dataset.g);
    if (act === 'add') return openAdd(w, {});
    if (act === 'edit') return openEdit(w, b.dataset.g);
    if (act === 'qdel') {
      if (!twoStep(b, L('빼기'))) return;
      const qs = [...(w.quotes || [])]; qs.splice(+b.dataset.i, 1);
      await save(w.id, { quotes: qs });
    }
    if (act === 'qrev') {
      const q = (w.quotes || [])[+b.dataset.i];
      if (!q) return;
      const box = document.getElementById('reviewBox');
      const cur = box ? box.value : w.review || '';
      if (cur.includes(q.text)) return toast(L('이미 감상에 들어 있어요.'));
      const next = cur.trim() ? cur.replace(/\s+$/, '') + '\n' + q.text : q.text;
      if (box) box.value = next;
      if (await save(w.id, { review: next })) toast(L('감상에 넣었어요. 리뷰카드에도 같이 들어가요.'));
    }
  });
  const dialog = (id) => { let d = document.getElementById(id); if (!d) { d = document.createElement('dialog'); d.id = id; d.className = 'modal'; document.body.appendChild(d); } return d; };
  const segHtml = (key, cur, opts) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button type="button" data-${key}="${v}" class="${cur === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;

  /* ---------- 붙이기 ---------- */
  // preset: { cat, title, kind } — ✎ 창에서 '+ 원문/번역'으로 왔을 때 채워 둬요.
  function openAdd(w, preset) {
    const dlg = dialog('scAdd');
    const st = { cat: preset.cat || 'script', title: preset.title || '', kind: preset.kind || 'a', mode: 'file', text: '' };
    const keepInputs = () => { const t = dlg.querySelector('#scTitle2'); if (t) st.title = t.value; const x = dlg.querySelector('#scText'); if (x) st.text = x.value; };
    const draw = () => {
      dlg.innerHTML = `<form method="dialog"><div class="m-head"><h2>${L('대본·부록 붙이기')}</h2><button type="button" class="close" data-close aria-label="${L('닫기')}">×</button></div>
        <div class="m-body sc-form">
          <div class="sc-fr"><span>${L('종류')}</span>${segHtml('cat', st.cat, [['script', L('대본')], ['extra', L('부록')]])}</div>
          <label class="sc-fr"><span>${L('제목')}</span><input id="scTitle2" value="${esc(st.title)}" placeholder="${L('선택 · 예: 本編, 二人の朝ごはん')}"></label>
          <div class="sc-fr"><span>${L('원문/번역')}</span>${segHtml('kind', st.kind, [['a', L('원문')], ['b', L('번역')]])}</div>
          ${segHtml('mode', st.mode, [['file', L('파일 고르기')], ['paste', L('붙여넣기·직접 쓰기')]])}
          ${st.mode === 'file'
            ? `<input type="file" id="scFile" accept="application/pdf,text/plain,.pdf,.txt,.md" multiple><p class="sc-hint">${L('PDF나 텍스트 파일 (한 개 25MB까지). 여러 개를 한 번에 골라도 돼요.')}</p>`
            : `<textarea id="scText" placeholder="${L('빈 줄로 문단을 나눠요. 「이름: 대사」는 화자로, Track 1 같은 줄은 소제목으로 보여요.')}">${esc(st.text)}</textarea>`}
          <p class="sc-hint" id="scMsg"></p>
        </div>
        <div class="m-foot"><span class="spacer"></span><button type="button" class="ghost-btn" data-close>${L('취소')}</button><button type="button" class="primary-btn" id="scSave">${L('붙이기')}</button></div></form>`;
      dlg.querySelectorAll('[data-cat],[data-kind],[data-mode]').forEach((x) => (x.onclick = () => { keepInputs(); for (const k of ['cat', 'kind', 'mode']) if (x.dataset[k]) st[k] = x.dataset[k]; draw(); }));
      dlg.querySelectorAll('[data-close]').forEach((x) => (x.onclick = () => dlg.close()));
      dlg.querySelector('#scSave').onclick = async (ev) => {
        keepInputs();
        const btn = ev.currentTarget, msg = dlg.querySelector('#scMsg');
        const title = st.title.trim().slice(0, 100);
        const items = [];
        if (st.mode === 'file') {
          for (const f of dlg.querySelector('#scFile').files) items.push({ ...(await readPicked(f)), name: niceName(f.name) });
        } else if (st.text.trim()) items.push({ blob: new Blob([st.text], { type: 'text/plain' }), type: 'text', name: (title || L(CAT[st.cat])) + ' ' + kindLabel(st.kind) });
        if (!items.length) { msg.textContent = L('붙일 내용이 없어요.'); return; }
        btn.disabled = true;
        try {
          const cur = workOf(w.id) || w;
          const asScript = groupsOf(cur).find((g) => g.gid === gidOf(st.cat, title))?.asScript || false;
          const added = [];
          for (const [i, it] of items.entries()) {
            msg.textContent = L('올리는 중… {n}/{t}', { n: i + 1, t: items.length });
            const r = await api('api/script-upload?work=' + encodeURIComponent(w.id), { body: it.blob, raw: true, type: it.blob.type });
            added.push({ src: r.src, kind: st.kind, type: it.type, name: it.name, size: r.size || it.blob.size, cat: st.cat, title, asScript });
          }
          dlg.close();
          await save(w.id, { scripts: [...((workOf(w.id) || w).scripts || []), ...added] }, { quiet: false });
        } catch (err) { msg.textContent = err.message || String(err); btn.disabled = false; }
      };
    };
    draw();
    dlg.showModal();
  }

  /* ---------- 고치기 (✎): 종류·제목·파일 이름·빼기 ---------- */
  function openEdit(w, gid) {
    const g = groupsOf(w).find((x) => x.gid === gid);
    if (!g) return;
    const dlg = dialog('scEdit');
    const st = { cat: g.cat, title: g.title, asScript: g.asScript, files: g.idx.map((i) => ({ ...w.scripts[i], _i: i })) };
    const pre = new Map();
    for (const f of st.files) fileBlob(f.src).then((b) => pre.set(f.src, b), () => {});
    const keepInputs = () => {
      const t = dlg.querySelector('#scTitle3'); if (t) st.title = t.value;
      const c = dlg.querySelector('#scAsScript'); if (c) st.asScript = c.checked;
      dlg.querySelectorAll('[data-fname]').forEach((x) => { const f = st.files.find((y) => y._i === +x.dataset.fname); if (f) f.name = x.value; });
    };
    const draw = () => {
      dlg.innerHTML = `<form method="dialog"><div class="m-head"><h2>${L('고치기')}</h2><button type="button" class="close" data-close aria-label="${L('닫기')}">×</button></div>
        <div class="m-body sc-form">
          <div class="sc-fr"><span>${L('종류')}</span>${segHtml('cat', st.cat, [['script', L('대본')], ['extra', L('부록')]])}</div>
          <label class="sc-fr"><span>${L('제목')}</span><input id="scTitle3" value="${esc(st.title)}" placeholder="${L('선택 · 예: 本編, 二人の朝ごはん')}"></label>
          ${st.cat === 'extra' ? `<label class="sc-check"><input type="checkbox" id="scAsScript"${st.asScript ? ' checked' : ''}> ${L('대본처럼 보기 (이름: 말 을 화자로 표시)')}</label>` : ''}
          <div class="sc-files">${st.files.length ? st.files.map((f) => `<div class="sc-fl"><span class="sc-k ${f.kind}">${kindLabel(f.kind)}</span><input data-fname="${f._i}" value="${esc(niceName(f.name))}" aria-label="${L('파일 이름')}"><button type="button" class="link-btn" data-fdl="${f._i}" aria-label="${L('내려받기')}" title="${L('내려받기')}">⤓</button><button type="button" class="link-btn danger-link" data-fdel="${f._i}">${L('빼기')}</button></div>`).join('') : `<p class="sc-hint">${L('저장하면 이 묶음이 없어져요.')}</p>`}</div>
          <div class="sc-add"><button type="button" class="ghost-btn" data-fadd="a">${L('+ 원문')}</button><button type="button" class="ghost-btn" data-fadd="b">${L('+ 번역')}</button></div>
        </div>
        <div class="m-foot"><span class="spacer"></span><button type="button" class="ghost-btn" data-close>${L('취소')}</button><button type="button" class="primary-btn" id="scEditSave">${L('저장')}</button></div></form>`;
      dlg.querySelectorAll('[data-cat]').forEach((x) => (x.onclick = () => { keepInputs(); st.cat = x.dataset.cat; draw(); }));
      dlg.querySelectorAll('[data-close]').forEach((x) => (x.onclick = () => dlg.close()));
      dlg.querySelectorAll('[data-fdl]').forEach((x) => (x.onclick = () => { const f = st.files.find((y) => y._i === +x.dataset.fdl); if (f) downloadFile(f, pre.get(f.src)); }));
      dlg.querySelectorAll('[data-fdel]').forEach((x) => (x.onclick = () => { if (!twoStep(x, L('빼기'))) return; keepInputs(); st.files = st.files.filter((f) => f._i !== +x.dataset.fdel); draw(); }));
      dlg.querySelectorAll('[data-fadd]').forEach((x) => (x.onclick = async () => { keepInputs(); const r = await apply(); if (r !== false) openAdd(workOf(w.id) || w, { cat: st.cat, title: st.title.trim(), kind: x.dataset.fadd }); }));
      dlg.querySelector('#scEditSave').onclick = async () => { keepInputs(); if ((await apply()) !== false) toast(L('저장했어요.')); };
    };
    // 바뀐 내용을 작품에 저장해요. (파일은 '쓰지 않는 이미지 정리'에서 지워져요)
    const apply = async () => {
      const title = st.title.trim().slice(0, 100);
      const kept = new Map(st.files.map((f) => [f._i, f]));
      const cur = (workOf(w.id) || w).scripts || [];
      const next = cur.flatMap((x, i) => {
        if (!g.idx.includes(i)) return [x];
        const f = kept.get(i);
        if (!f) return [];
        const { _i, ...rest } = f;
        return [{ ...rest, name: String(f.name || '').trim() || rest.name, cat: st.cat, title, asScript: st.cat === 'extra' && !!st.asScript }];
      });
      dlg.close();
      const r = await save(w.id, { scripts: next });
      return r ? r : false;
    };
    draw();
    dlg.showModal();
  }

  /* ---------- 이어 읽기 (폰 홈 · PC 왼쪽 메뉴) ---------- */
  function recentReads(n) {
    if (!POS) return [];
    return Object.entries(POS)
      .filter(([id]) => !id.includes('__'))
      .map(([id, p]) => ({ w: S.works.find((x) => x.id === id), p }))
      .filter((x) => x.w && (x.w.scripts || []).length && x.p.at && x.p.at > '1971')
      .sort((a, b) => b.p.at.localeCompare(a.p.at)).slice(0, n);
  }
  const ago = (at) => {
    const d = Math.floor((Date.now() - Date.parse(at)) / 864e5);
    return d <= 0 ? L('오늘') : d === 1 ? L('어제') : L('{n}일 전', { n: d });
  };
  const resumeBtn = ({ w, p }) => {
    const pct = Math.round(Math.max(p.a || 0, p.b || 0) * 100);
    const gs = groupsOf(w), g = gs.find((x) => x.gid === p.g);
    const sub = gs.length > 1 && g ? ' · ' + groupLabel(g) : '';
    return `<button type="button" data-sres="${esc(w.id)}"><span class="tx"><span class="t">${esc(displayTitle(w) + sub)}</span><span class="bar"><i style="width:${pct}%"></i></span></span><span class="s">${pct}% · ${ago(p.at)}</span></button>`;
  };
  const homeCard = () => '<div id="scHome"></div>';
  function fillHome() {
    const el = document.getElementById('scHome');
    if (!el) return;
    const list = recentReads(3);
    el.innerHTML = list.length ? `<section class="hm-sec"><div class="hm-h"><h2>${L('이어 읽기')}</h2></div><div class="sc-resume">${list.map(resumeBtn).join('')}</div></section>` : '';
  }
  function fillSide() {
    if (window.VB_MOBILE) return;
    let el = document.getElementById('scSide');
    if (!el) { const foot = document.querySelector('.sidebar-foot'); if (!foot) return; el = document.createElement('div'); el.id = 'scSide'; el.className = 'sc-resume'; foot.prepend(el); }
    const r = recentReads(1)[0];
    el.innerHTML = r ? `<div class="lbl">${L('이어 읽기')}</div>${resumeBtn(r)}` : '';
  }
  const refreshResume = (fresh) => posAll(fresh).then(() => { fillHome(); fillSide(); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sres]');
    if (!b) return;
    const w = S.works.find((x) => x.id === b.dataset.sres);
    if (w) openViewer(w);
  });
  // 목록을 새로 그릴 때(처음 불러올 때·동기화 뒤) 이어 읽기도 새로 그려요.
  let resumeTimer;
  const origNav = window.renderNav;
  if (typeof origNav === 'function') window.renderNav = function () { const r = origNav.apply(this, arguments); clearTimeout(resumeTimer); resumeTimer = setTimeout(() => refreshResume(), 50); return r; };
  const origHome = window.renderHome;
  if (typeof origHome === 'function') window.renderHome = function () { const r = origHome.apply(this, arguments); fillHome(); return r; };
  // 동기화로 다른 기기 위치가 들어왔을 수 있어서, 앱으로 돌아올 때 새로 읽어요.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !V) refreshResume(true); });

  /* ---------- 대본 뷰어 ---------- */
  const view = { fs: 17, layout: 'ab', sync: true, bg: '', font: 'theme', lh: 'n', crop: true, wake: true, ...ls.get('voicebox.scriptView', {}) };
  // 2.4.1: 예전 기본값(명조)은 '테마'로 바꿔요. 직접 고른 고딕은 그대로 둬요.
  if (!view.fv) { if (view.font === 'serif') view.font = 'theme'; view.fv = 1; }
  const keep = () => ls.set('voicebox.scriptView', view);
  let V = null; // 지금 펼친 작품과 상태
  let dlg;
  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'sc-view';
    dlg.innerHTML = `<div class="sc-bar">
        <button type="button" class="ghost-btn" data-v="close">${L('‹ 닫기')}</button>
        <div class="sc-title" id="scTitle"></div>
        <div class="sc-grp" role="group" aria-label="${L('보기')}"><button type="button" data-l="ab">${L('나란히')}</button><button type="button" data-l="a">${L('원문')}</button><button type="button" data-l="b">${L('번역')}</button></div>
        <button type="button" class="ghost-btn sc-ib" data-v="toc" aria-label="${L('목차')}" title="${L('목차')}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg></button>
        <button type="button" class="ghost-btn sc-ib" data-v="find" aria-label="${L('찾아 바꾸기')}" title="${L('찾아 바꾸기')}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></button>
        <button type="button" class="ghost-btn sc-ib" data-v="opt" aria-label="${L('보기 설정')}" title="${L('보기 설정')}">Aa</button>
        <div class="sc-tabs" id="scTabs" role="tablist" hidden></div>
      </div>
      <div class="sc-panes" id="scPanes"><div class="sc-pane" data-k="a"></div><div class="sc-pane" data-k="b"></div></div>
      <div class="sc-pop" id="scToc" hidden></div><div class="sc-pop" id="scOpt" hidden></div><div class="sc-pop" id="scFind" hidden></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('click', onClick);
    dlg.addEventListener('input', (e) => { if (e.target.id === 'scFq') { find.at = -1; countFind(); } });
    dlg.addEventListener('keydown', (e) => { if (e.target.id === 'scFq' && e.key === 'Enter') { e.preventDefault(); findNext(); } });
    dlg.addEventListener('change', (e) => {
      if (e.target.dataset.pick) { const k = e.target.dataset.pick; V.pick[k] = +e.target.value; fill(k, 0); }
    });
    dlg.addEventListener('close', () => {
      savePos(); releaseWake(); closeMenu(); closePops(); edit = null;
      for (const p of panes()) { p._io?.disconnect(); p._far?.disconnect(); p.innerHTML = ''; p._pdf = null; }
      V = null; dlg.classList.remove('imm');
      fillHome(); fillSide();
    });
    for (const p of dlg.querySelectorAll('.sc-pane')) p.addEventListener('scroll', onScroll, { passive: true });
    new ResizeObserver(() => { clearTimeout(build.t); build.t = setTimeout(() => panes().forEach((p) => p._pdf && layoutPdf(p)), 200); }).observe(dlg.querySelector('#scPanes'));
    bindPress();
  }
  const panes = () => [...dlg.querySelectorAll('.sc-pane')];
  const pane = (k) => dlg.querySelector(`.sc-pane[data-k="${k}"]`);
  const shown = (p) => !!p.offsetParent;
  // 고른 글꼴에 필요한 웹 글꼴을 한 번만 불러와요. (폰 앱은 한 번 받으면 저장해 두고 인터넷 없이도 써요)
  const FONT_CSS = {
    serif: 'https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;600&family=Noto+Serif+KR:wght@400;600&display=swap',
    sans: 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;600&display=swap',
    gangwon: 'https://fonts.googleapis.com/css2?family=Klee+One:wght@600&display=swap',
  };
  function loadFont(f) {
    if (f === 'theme') { if (typeof loadStyleFonts === 'function') loadStyleFonts(S.style); return; }
    const href = FONT_CSS[f];
    if (!href || document.querySelector(`link[data-sc-font="${f}"]`)) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.dataset.scFont = f;
    document.head.appendChild(l);
  }
  function applyView() {
    dlg.dataset.bg = view.bg || '';
    dlg.dataset.font = view.font;
    loadFont(view.font);
    dlg.style.setProperty('--sc-fs', view.fs + 'px');
    dlg.style.setProperty('--sc-lh', view.lh === 'w' ? '2.3' : '1.9');
  }
  // 지금 읽는 곳: PDF는 몇 쪽의 몇 %, 글 대본은 몇 번째 줄의 몇 % (폭이 바뀌어 줄이 다시 접혀도 같은 곳으로 돌아가요)
  function getLoc(p) {
    if (!shown(p) || p.childElementCount < 2) return null;
    const y = readLine(p);
    if (p._pdf) {
      const els = [...p._pdf.box.querySelectorAll('.sc-pg')];
      let i = 0; for (let j = 0; j < els.length; j++) if (els[j].offsetTop <= y) i = j;
      const el = els[i]; return el ? { i, f: Math.min(1, Math.max(0, (y - el.offsetTop) / Math.max(1, el.offsetHeight))) } : null;
    }
    const t = lineTops(p); if (!t.length) return null;
    const i = Math.max(0, firstAtOrAfter(t, y + 1) - 1), next = t[i + 1] ?? p.scrollHeight;
    return { i, f: Math.min(1, Math.max(0, (y - t[i]) / Math.max(1, next - t[i]))) };
  }
  function setLoc(p, loc) {
    if (!loc || !shown(p)) return;
    let top;
    if (p._pdf) { const el = p._pdf.box.querySelectorAll('.sc-pg')[loc.i]; if (!el) return; top = el.offsetTop + loc.f * el.offsetHeight; }
    else { const t = lineTops(p); if (loc.i >= t.length) return; top = t[loc.i] + loc.f * ((t[loc.i + 1] ?? p.scrollHeight) - t[loc.i]); }
    setTop(p, Math.max(0, top - (readLine(p) - p.scrollTop)));
  }
  function setLayout(l, remember) {
    const box = dlg.querySelector('#scPanes');
    const prev = box.dataset.l;
    const mark = () => dlg.querySelectorAll('.sc-bar [data-l]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === l)));
    if (remember) { view.layout = l; keep(); }
    // 읽고 있던 쪽: 한쪽만 보던 중이면 그쪽, 나란히에서 한쪽으로 가면 그 남는 쪽
    const k = prev === 'a' || prev === 'b' ? prev : l === 'a' || l === 'b' ? l : null;
    if (!V || !k || prev === l) {
      box.dataset.l = l; mark();
      requestAnimationFrame(() => panes().forEach((p) => p._pdf && layoutPdf(p)));
      return;
    }
    const main = pane(k), other = pane(k === 'a' ? 'b' : 'a');
    const locMain = getLoc(main);
    // 숨은 쪽은 위치를 잴 수 없어서, 둘 다 잠깐 펼쳐(안 보이게) 맞춘 다음 원하는 보기로 바꿔요.
    box.classList.add('sc-switching');
    box.dataset.l = 'ab'; mark();
    requestAnimationFrame(() => {
      panes().forEach((p) => p._pdf && layoutPdf(p));
      requestAnimationFrame(() => {
        setLoc(main, locMain);
        if (other.childElementCount > 1 && other.scrollHeight > other.clientHeight) syncTo(main, other, true);
        const locOther = getLoc(other);
        box.dataset.l = l;
        requestAnimationFrame(() => {
          panes().forEach((p) => p._pdf && layoutPdf(p));
          requestAnimationFrame(() => {
            setLoc(main, locMain);
            setLoc(other, locOther);
            box.classList.remove('sc-switching');
          });
        });
      });
    });
  }
  // 글자 크기·글꼴·줄 간격을 바꿔도 읽던 줄에 그대로 머물러요.
  function keepPlace(change) {
    const locs = panes().map((p) => [p, getLoc(p)]);
    change();
    requestAnimationFrame(() => locs.forEach(([p, loc]) => setLoc(p, loc)));
  }
  function setFs(v) {
    keepPlace(() => { view.fs = Math.min(30, Math.max(12, v)); keep(); applyView(); panes().forEach((p) => p._pdf && layoutPdf(p)); });
    const n = dlg.querySelector('.fsn'); if (n) n.textContent = view.fs;
  }

  // 묶음마다 읽던 위치: 작품 id 칸에는 마지막으로 읽은 묶음(g)과 위치, '작품id__묶음' 칸에는 묶음별 위치를 둬요.
  const OLD_GID = gidOf('script', '');
  function posFor(id, gid) {
    const all = POS || {};
    const m = all[id];
    if (m && (m.g || OLD_GID) === gid) return m;
    return all[id + '__' + gid] || {};
  }
  async function openViewer(w, gid) {
    if (!dlg) build();
    const groups = groupsOf(w);
    if (!groups.length) return;
    const last = (await posAll())[w.id] || {};
    const g = groups.find((x) => x.gid === gid) || groups.find((x) => x.gid === (last.g || OLD_GID)) || groups[0];
    V = { id: w.id, groups, quotes: () => workOf(w.id)?.quotes || w.quotes || [] };
    dlg.querySelector('#scTitle').textContent = displayTitle(w);
    const tabs = dlg.querySelector('#scTabs');
    tabs.hidden = groups.length < 2;
    tabs.innerHTML = groups.map((x) => `<button type="button" role="tab" data-gtab="${x.gid}"><span class="sc-k ${x.cat}">${L(CAT[x.cat])}</span>${x.title ? esc(x.title) : ''}</button>`).join('');
    if (!dlg.open) dlg.showModal();
    requestWake();
    openGroup(g.gid);
    if (!ls.get('voicebox.scriptHint', 0)) { ls.set('voicebox.scriptHint', 1); setTimeout(() => toast(L('화면을 한 번 탭하면 버튼이 숨어요. 줄을 길게 누르면 명대사로 담거나 고칠 수 있어요.')), 800); }
  }
  function openGroup(gid) {
    if (V.g) savePos();
    const g = V.groups.find((x) => x.gid === gid) || V.groups[0];
    const pos = posFor(V.id, g.gid);
    Object.assign(V, { seq: (V.seq || 0) + 1, g: g.gid, group: g, files: g.files, pos, pick: { a: pos.ia ?? 0, b: pos.ib ?? 0 } });
    for (const k of ['a', 'b']) if (V.pick[k] >= g.files[k].length) V.pick[k] = 0;
    dlg.querySelectorAll('[data-gtab]').forEach((b) => { const on = b.dataset.gtab === g.gid; b.setAttribute('aria-selected', String(on)); if (on) b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); });
    dlg.dataset.novel = g.cat === 'extra' && !g.asScript ? '1' : '';
    applyView();
    setLayout(g.files.a.length && !g.files.b.length ? 'a' : !g.files.a.length && g.files.b.length ? 'b' : view.layout || 'ab');
    closePops(); closeMenu();
    fill('a', pos.a || 0);
    fill('b', pos.b || 0);
  }

  /* ---------- 글 대본 ---------- */
  // 소제목 글에서 맞춰 넘길 표시를 찾아요: 'p3'(3페이지) · 't2'(트랙 2)
  // 소제목 알아보기. 줄 앞 줄 번호(0001 , 01 )와 ■·#·=== 꾸밈을 떼고 봐요.
  // 표시: 'p3'(3쪽: 【P.03】·【p.3】·3페이지·3 / 52) · 't2'(트랙 2) · 'tsp'(스페셜·보너스 트랙) · 'c2'(부록 장: 2. ○○ / 二　○○)
  const KANJI = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
  const kanjiNum = (k) => (k.length === 1 ? KANJI[k] : k.length === 2 && k[0] === '十' ? 10 + KANJI[k[1]] : k.length === 2 && k[1] === '十' ? KANJI[k[0]] * 10 : k.length === 3 && k[1] === '十' ? KANJI[k[0]] * 10 + KANJI[k[2]] : 0);
  const deco = (l) => String(l).normalize('NFKC').replace(/^\s*[■□●◆◇▼▲★☆#]+\s*/, '').replace(/^\s*[=─━-]{3,}\s*|\s*[=─━-]{3,}\s*$/g, '').trim();
  const noLineNo = (t) => t.replace(/^\s*\d{1,4}\s+(?=\S)/, '').replace(/^\s*[■□●◆◇▼▲★☆#]+\s*/, '').trim();
  function keyOf(t) {
    let m;
    if ((m = t.match(/^[\[【(]?\s*(?:p\.?|page|ページ)\s*0*(\d{1,3})\s*[\]】)]?$/i))) return 'p' + +m[1];
    if ((m = t.match(/^[\[【(]?\s*0*(\d{1,3})\s*(?:페이지|쪽|ページ|頁)\s*[\]】)]?$/))) return 'p' + +m[1];
    if ((m = t.match(/^[\[【(]?\s*0*(\d{1,3})\s*\/\s*\d{1,3}\s*[\]】)]?$/))) return 'p' + +m[1];
    if (/^(?:special|bonus|extra|スペシャル|ボーナス|おまけ|스페셜|보너스)\s*(?:track|トラック|트랙)/i.test(t)) return 'tsp';
    if ((m = t.match(/^(?:track|トラック|트랙|tr\.?)\s*0*(\d{1,2})(?!\d)/i))) return 't' + +m[1];
    if (t.length <= 30 && !/[「『]/.test(t)) {
      if ((m = t.match(/^(\d{1,2})[.、)]\s*\S/))) return 'c' + +m[1];
      if ((m = t.match(/^([一二三四五六七八九十]{1,3})[\s、.]+\S/)) && kanjiNum(m[1])) return 'c' + kanjiNum(m[1]);
    }
    return null;
  }
  // 소제목이면 { key, text }, 아니면 null
  function headOf(l) {
    const raw = String(l).normalize('NFKC');
    if (raw.trim().length > 60 || /^\s*\/\//.test(raw)) return null; // '//トラック3の続き' 같은 지문은 소제목이 아니에요
    const base = deco(l);
    if (!base) return null;
    for (const t of [base, noLineNo(base)]) { const key = keyOf(t); if (key) return { key, text: t }; }
    // 꾸밈만 있는 소제목: ===== ○○ =====, # ○○, 【○○】 한 줄
    if (/^\s*(#+|[=＝─━-]{3,})/.test(raw) || /^【[^】]{1,40}】$/.test(base)) return { key: '', text: base }; // [ ]는 지문 요약에 쓰여서 소제목으로 보지 않아요
    return null;
  }
  // 줄마다 앞에 줄 번호가 붙은 대본(원문 텍스트)은 번호를 흐리게 따로 보여줘요.
  const hasLineNos = (lines) => { const ne = lines.filter((l) => l.trim()); return ne.length > 20 && ne.filter((l) => /^\s*\d{1,4}\s+\S/.test(l)).length / ne.length > 0.6; };
  function textHtml(t, kind) {
    const qs = new Set(V.quotes().filter((q) => q.kind === kind).map((q) => q.text));
    const novel = V.group?.cat === 'extra' && !V.group.asScript;
    let n = 0;
    const lineNos = hasLineNos(t.split('\n'));
    const line = (l0, r) => {
      const i = n++;
      let no = '', l = l0;
      if (lineNos) { const m = l0.match(/^\s*(\d{1,4})\s+(?=\S)/); if (m) { no = `<span class="lno">${m[1]}</span>`; l = l0.slice(m[0].length); } }
      const q = qs.has(l.trim()) ? ' q' : '';
      // 부록(소설식): 화자 색칠 없이 한 줄을 한 문단으로. 「」·（）·전각 공백으로 시작하는 줄은 들여 쓰지 않아요.
      if (novel) return `<span class="ln${q}${/^[\s　]*[「『（(“"]/.test(l) || /^　/.test(l) ? ' ni' : ''}" data-i="${i}" data-r="${r}">${no}${esc(l.replace(/^[ \t]+/, ''))}</span>`;
      if (/^\s*[（(][^）)]*[）)]\s*$/.test(l)) return `<span class="ln sd${q}" data-i="${i}" data-r="${r}">${no}${esc(l)}</span>`;
      const m = l.match(/^\s*([^\s：:「『（(/]{1,14})\s*(?:[：:]\s*|(?=[「『]))(.+)$/);
      return `<span class="ln${q}" data-i="${i}" data-r="${r}">${no}${m ? `<span class="sp">${esc(m[1])}</span>${esc(m[2])}` : esc(l)}</span>`;
    };
    // 빈 줄로 문단을 나눠요. 줄마다 원래 몇 번째 줄인지(data-r)를 달아서 '이 줄 고치기'에 써요.
    const out = []; let buf = [];
    const flush = () => { if (buf.length) out.push(novel ? buf.map((x) => '<p class="np">' + x + '</p>').join('') : '<p>' + buf.join('<br>') + '</p>'); buf = []; };
    t.replace(/\r/g, '').split('\n').forEach((l, r) => {
      if (!l.trim()) { flush(); return; }
      const h = headOf(l);
      if (h) { flush(); out.push(`<h3 data-k="${h.key}"${h.key[0] === 'p' ? ' class="pg"' : ''}>${esc(h.text)}</h3>`); }
      else buf.push(line(l, r));
    });
    flush();
    return out.join('');
  }

  /* ---------- PDF 대본 ---------- */
  async function fill(k, ratio0) {
    const p = pane(k), cur = V, seq = V.seq;
    const stale = () => V !== cur || V.seq !== seq;
    const list = cur.files[k];
    p._io?.disconnect(); p._far?.disconnect();
    p._pdf = null; p._text = null; p._blob = null; p._undo = [];
    const x = list[cur.pick[k]];
    p.innerHTML = `<div class="sc-lab">${kindLabel(k)}${list.length > 1
      ? `<select data-pick="${k}" aria-label="${L('파일 고르기')}">${list.map((f, i) => `<option value="${i}"${i === cur.pick[k] ? ' selected' : ''}>${esc(niceName(f.name) || f.type)}</option>`).join('')}</select>`
      : x ? `<span>${esc(niceName(x.name))}</span>` : ''}${x ? `<button type="button" class="sc-lb" data-v="undo" data-k="${k}" hidden title="${L('되돌리기')}">↶ ${L('되돌리기')}</button><button type="button" class="sc-lb" data-v="dl" data-k="${k}" aria-label="${L('내려받기')}" title="${L('내려받기')}">⤓</button>` : ''}</div>`;
    const msg = (t) => { let m = p.querySelector('.sc-msg'); if (!m) { m = document.createElement('div'); m.className = 'sc-msg'; p.appendChild(m); } m.textContent = t; return m; };
    if (!x) { msg(L('{k}이 아직 없어요. 상세 화면에서 붙일 수 있어요.', { k: kindLabel(k) })); return; }
    const m = msg(L('불러오는 중…'));
    try {
      const blob = await fileBlob(x.src);
      if (stale()) return;
      p._blob = blob;
      const u8 = new Uint8Array(await blob.arrayBuffer());
      if (x.type === 'text' && isPdfBytes(u8)) {
        // 예전 판에서 PDF가 글로 바뀌어 저장된 경우: 내용이 이미 깨져서 다시 붙여야 해요.
        msg(L('이 파일은 PDF인데 글로 잘못 저장됐어요. 상세 화면의 ✎에서 빼고 PDF를 다시 붙여 주세요.'));
        return;
      }
      if (x.type === 'text') {
        const text = decodeText(u8);
        p._text = text.replace(/\r/g, '');
        m.remove();
        const d = document.createElement('div'); d.className = 'sc-txt'; d.dataset.kind = k; d.innerHTML = textHtml(text, k); p.appendChild(d);
      } else {
        const lib = await loadPdfJs();
        const doc = await lib.getDocument({ data: u8, cMapUrl: BASE + 'cmaps/', cMapPacked: true, standardFontDataUrl: BASE + 'standard_fonts/' }).promise;
        const pages = [];
        for (let i = 1; i <= doc.numPages; i++) { m.textContent = L('페이지 준비 중 {n}/{t}', { n: i, t: doc.numPages }); const pg = await doc.getPage(i); pages.push({ pg, vp: pg.getViewport({ scale: 1 }) }); }
        const crop = view.crop ? await findCrop(pages, stale) : FULL;
        if (stale()) return;
        m.remove();
        const box = document.createElement('div'); box.className = 'sc-pdf';
        box.innerHTML = pages.map((_, i) => `<div class="sc-pg" data-i="${i}"><i>${i + 1}</i></div>`).join('');
        p.appendChild(box);
        p._pdf = { pages, box, crop, tracks: [] };
        // 가까이 오면 그리고, 멀어지면 지워서 폰 메모리를 아껴요.
        p._io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && drawPage(e.target)), { root: p, rootMargin: '1200px 0px' });
        p._far = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) { e.target.querySelector('canvas')?.remove(); e.target._w = 0; } }), { root: p, rootMargin: '3600px 0px' });
        layoutPdf(p);
        findTracks(p, pages, stale);
      }
      requestAnimationFrame(() => setTop(p, ratio0 * (p.scrollHeight - p.clientHeight)));
    } catch (e) { msg(L('열지 못했어요: ') + (e.message || e)); }
  }
  const FULL = { x0: 0, y0: 0, w: 1, h: 1 };
  // 여백 자르기: 몇 장을 작게 그려 보고, 글자가 있는 곳을 모두 담는 상자를 찾아요 (모든 페이지에 같은 크기로 적용).
  async function findCrop(pages, stale) {
    const pick = pages.length <= 8 ? pages.map((_, i) => i) : Array.from({ length: 8 }, (_, j) => Math.round(j * (pages.length - 1) / 7));
    let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
    for (const i of pick) {
      if (stale()) return FULL;
      const { pg, vp } = pages[i];
      const v = pg.getViewport({ scale: 200 / vp.width });
      const c = document.createElement('canvas'); c.width = Math.ceil(v.width); c.height = Math.ceil(v.height);
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      try { await pg.render({ canvasContext: ctx, viewport: v }).promise; } catch { continue; }
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let a0 = c.width, b0 = c.height, a1 = -1, b1 = -1;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        const o = (y * c.width + x) * 4;
        if (d[o] < 225 || d[o + 1] < 225 || d[o + 2] < 225) { if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; }
      }
      if (a1 < 0) continue;
      x0 = Math.min(x0, a0 / c.width); x1 = Math.max(x1, (a1 + 1) / c.width);
      y0 = Math.min(y0, b0 / c.height); y1 = Math.max(y1, (b1 + 1) / c.height);
    }
    if (x1 <= x0 || y1 <= y0) return FULL;
    const pad = 0.025;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(1, x1 + pad); y1 = Math.min(1, y1 + pad);
    if (x1 - x0 > 0.94 && y1 - y0 > 0.94) return FULL;
    return { x0, y0, w: x1 - x0, h: y1 - y0 };
  }
  // PDF 안의 'トラック1' 같은 글자를 찾아서 맞춰 넘길 표시로 써요. (트랙 번호가 3개 넘게 있는 쪽은 목차로 보고 건너뛰어요)
  async function findTracks(p, pages, stale) {
    const seen = new Set();
    let vt = 0, all = 0;
    let seq = 0; // 번호 글자가 빠진 'トラック「…」'은 나온 순서대로 세요
    for (let i = 0; i < pages.length; i++) {
      if (stale() || !p._pdf) return;
      let tc;
      try { tc = await pages[i].pg.getTextContent(); } catch { continue; }
      // 세로쓰기 글꼴이 많으면 세로 대본으로 봐요 (쪽 안에서는 위아래 비율로 맞추지 않고 쪽 맨 위로 맞춰요)
      vt += tc.items.filter((it) => tc.styles?.[it.fontName]?.vertical).length; all += tc.items.length;
      p._pdf.vertical = all > 50 && vt / all > 0.4;
      let str = ''; const at = [];
      for (const it of tc.items) { const s = String(it.str || '').normalize('NFKC'); for (let j = 0; j < s.length; j++) at.push(it); str += s; }
      const found = [];
      const re = /(?:トラック|track|\btr\.?)\s*0*(\d{1,2})/gi;
      let m;
      while ((m = re.exec(str))) found.push({ n: +m[1], it: at[m.index] });
      if (!found.length) { const re2 = /(?<![ァ-ヶー])トラック\s*(?=[「『]|$)/g; while ((m = re2.exec(str))) found.push({ n: ++seq, it: at[m.index] }); }
      const sp = /(?:special|bonus|スペシャル|ボーナス)\s*(?:track|トラック)/i.exec(str);
      if (sp) found.push({ n: 'sp', it: at[sp.index] });
      if (new Set(found.map((f) => f.n)).size >= 3) continue; // 목차 쪽
      for (const f of found) {
        if (seen.has(f.n) || !f.it?.transform) continue;
        seen.add(f.n);
        const vp = pages[i].vp;
        const [, vy] = vp.convertToViewportPoint(f.it.transform[4], f.it.transform[5] + (f.it.height || 0));
        p._pdf.tracks.push({ key: 't' + f.n, page: i, y: Math.min(1, Math.max(0, vy / vp.height)) });
      }
    }
  }
  function layoutPdf(p) {
    if (!shown(p) || !p._pdf) return;
    const { pages, box, crop } = p._pdf;
    const w = Math.max(200, (p.clientWidth - 20) * view.fs / 17);
    box.querySelectorAll('.sc-pg').forEach((el) => {
      const { vp } = pages[el.dataset.i];
      el.style.width = w + 'px';
      el.style.height = (w * (crop.h * vp.height) / (crop.w * vp.width)) + 'px';
      el._w = 0;
      p._io.unobserve(el); p._io.observe(el); p._far.unobserve(el); p._far.observe(el);
    });
  }
  async function drawPage(el) {
    const p = el.closest('.sc-pane');
    if (!p?._pdf) return;
    const w = parseFloat(el.style.width);
    if (el._w === w) return;
    el._w = w;
    const { pages, crop } = p._pdf;
    const { pg, vp } = pages[el.dataset.i];
    const full = w / crop.w; // 잘라내기 전 페이지 전체 폭
    const fullH = full * vp.height / vp.width;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const v = pg.getViewport({ scale: Math.min(4, full / vp.width * dpr) });
    const c = document.createElement('canvas'); c.width = Math.floor(v.width); c.height = Math.floor(v.height);
    c.style.width = full + 'px'; c.style.height = fullH + 'px';
    c.style.left = -(crop.x0 * full) + 'px'; c.style.top = -(crop.y0 * fullH) + 'px';
    try { await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; if (el._w !== w) return; el.querySelector('canvas')?.remove(); el.prepend(c); } catch { el._w = 0; }
  }

  /* ---------- 맞춰 넘기기 ---------- */
  // 표시(페이지·트랙)의 위치 목록. 글 대본은 소제목, PDF는 페이지와 찾은 트랙.
  function anchors(p) {
    const out = [];
    if (p._pdf) {
      const els = p._pdf.box.querySelectorAll('.sc-pg');
      els.forEach((el, i) => out.push({ key: 'p' + (i + 1), top: el.offsetTop, label: L('{n}쪽', { n: i + 1 }) }));
      const { crop } = p._pdf;
      for (const t of p._pdf.tracks) { const el = els[t.page]; if (el) out.push({ key: t.key, top: el.offsetTop + Math.min(1, Math.max(0, (t.y - crop.y0) / crop.h)) * el.offsetHeight - 12, label: t.key === 'tsp' ? 'Special Track' : 'Track ' + t.key.slice(1), page: t.page + 1 }); }
    } else {
      p.querySelectorAll('h3').forEach((h) => out.push({ key: h.dataset.k || '', top: h.offsetTop, label: h.textContent }));
    }
    return out.sort((a, b) => a.top - b.top);
  }
  // 두 대본에 같은 표시(페이지 → 트랙 순으로)가 있으면 그 사이를 같은 비율로 맞춰요. 없으면 내린 비율로 맞춰요.
  // 글 대본의 줄 위치 목록 (글자 크기·폭·글꼴이 바뀌면 다시 재요)
  function lineTops(p) {
    const key = [p.clientWidth, p.scrollHeight, view.fs, view.font, view.lh].join('|');
    if (p._lt?.key !== key) p._lt = { key, tops: [...p.querySelectorAll('.sc-txt .ln')].map((e) => e.offsetTop) };
    return p._lt.tops;
  }
  const firstAtOrAfter = (arr, v) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < v) lo = m + 1; else hi = m; } return lo; };
  const readLine = (p) => p.scrollTop + (p.querySelector('.sc-lab')?.offsetHeight || 0) + 8; // 맨 위 이름표 아래 첫 줄
  // 구간 [s, e) 안에서 y가 어디쯤인지 0~1로: 글 대본은 '몇 번째 줄인지', PDF는 높이 비율
  function relIn(p, s, e, y) {
    if (!p._pdf) {
      const t = lineTops(p), a = firstAtOrAfter(t, s), b = firstAtOrAfter(t, e);
      if (b > a) {
        const j = Math.min(b - 1, Math.max(a, firstAtOrAfter(t, y + 1) - 1));
        const next = j + 1 < b ? t[j + 1] : e;
        const f = Math.min(1, Math.max(0, (y - t[j]) / Math.max(1, next - t[j])));
        return (j - a + (y < t[a] ? 0 : f)) / (b - a);
      }
    }
    if (p._pdf?.vertical) return 0;
    return Math.min(1, Math.max(0, (y - s) / Math.max(1, e - s)));
  }
  function posIn(o, s, e, r) {
    if (o._pdf?.vertical) return s;
    if (!o._pdf) {
      const t = lineTops(o), a = firstAtOrAfter(t, s), b = firstAtOrAfter(t, e);
      if (b > a) {
        const x = a + r * (b - a), k = Math.min(b - 1, Math.floor(x));
        const next = k + 1 < b ? t[k + 1] : e;
        return t[k] + (x - k) * (next - t[k]);
      }
    }
    return s + r * (e - s);
  }
  // 두 대본에 같은 표시(쪽 → 트랙 → 장)가 있으면 그 사이에서, 없으면 처음부터 끝까지를 한 구간으로 맞춰요.
  function syncTo(p, o, gentle) {
    const A = anchors(p), B = anchors(o);
    const bTop = new Map(B.filter((x) => x.key).map((x) => [x.key, x.top]));
    const common = (t) => A.filter((x) => x.key[0] === t && bTop.has(x.key));
    const T = common('p').length >= 2 ? 'p' : common('t').length >= 1 ? 't' : common('c').length >= 1 ? 'c' : '';
    const a = T ? common(T) : [];
    const y = readLine(p);
    let i = -1; for (let j = 0; j < a.length; j++) if (a[j].top <= y + 1) i = j;
    const s1 = i < 0 ? 0 : a[i].top, e1 = a[i + 1]?.top ?? p.scrollHeight;
    const s2 = i < 0 ? 0 : bTop.get(a[i].key), e2 = a[i + 1] ? bTop.get(a[i + 1].key) : o.scrollHeight;
    // gentle: 보기를 바꿀 때 — 다른 쪽이 이미 같은 쪽(구간) 안에 있으면 그대로 둬요.
    if (gentle && T) { const yo = readLine(o); if (yo >= s2 - 2 && yo < e2) return; }
    const target = posIn(o, s2, e2, relIn(p, s1, e1, y));
    const maxO = o.scrollHeight - o.clientHeight;
    setTop(o, Math.min(maxO, Math.max(0, target - (readLine(o) - o.scrollTop))));
  }
  const ratio = (p) => (p.scrollHeight > p.clientHeight ? p.scrollTop / (p.scrollHeight - p.clientHeight) : 0);
  // 코드로 옮긴 스크롤은 '함께 스크롤'을 다시 일으키지 않게 표시해 둬요. (값이 같으면 스크롤 알림이 안 와서 표시하지 않아요)
  const setTop = (p, t) => { if (Math.abs(p.scrollTop - t) > 1) { p._quiet = true; p.scrollTop = t; } };
  let posTimer, syncFrame;
  function onScroll(e) {
    const p = e.target;
    if (p._quiet) { p._quiet = false; return; } // 함께 스크롤로 따라 움직인 쪽
    cancelPress(); closeMenu();
    if (view.sync !== false && dlg.querySelector('#scPanes').dataset.l === 'ab') {
      const o = panes().find((x) => x !== p);
      cancelAnimationFrame(syncFrame);
      syncFrame = requestAnimationFrame(() => { if (o.scrollHeight > o.clientHeight) syncTo(p, o); });
    }
    clearTimeout(posTimer); posTimer = setTimeout(savePos, 1500);
  }
  function savePos() {
    clearTimeout(posTimer);
    if (!V) return;
    const at = (k) => (shown(pane(k)) && pane(k).childElementCount > 1 ? +ratio(pane(k)).toFixed(4) : V.pos[k] || 0);
    const pos = { a: at('a'), b: at('b'), ia: V.pick.a, ib: V.pick.b };
    if (['a', 'b', 'ia', 'ib'].every((k) => pos[k] === (V.pos[k] ?? 0)) && (POS?.[V.id]?.g || OLD_GID) === V.g) return;
    V.pos = pos;
    putPos({ [V.id + '__' + V.g]: pos, [V.id]: { ...pos, g: V.g } });
  }
  const jump = (p, top) => { p.scrollTop = Math.max(0, top - 8); };

  /* ---------- 목차 · 보기 설정 ---------- */
  const closePops = () => dlg.querySelectorAll('.sc-pop').forEach((x) => (x.hidden = true));
  function openToc() {
    const el = dlg.querySelector('#scToc');
    let html = '';
    for (const k of ['a', 'b']) {
      const p = pane(k);
      if (!shown(p) || p.childElementCount < 2) continue;
      const all = anchors(p);
      const pages = p._pdf ? p._pdf.pages.length : Math.max(0, ...all.filter((x) => x.key[0] === 'p').map((x) => +x.key.slice(1)));
      const list = all.filter((x) => x.key[0] !== 'p');
      html += `<h4>${kindLabel(k)}</h4>`;
      if (pages) html += `<div class="row"><span>${L('쪽으로 가기')} (1–${pages})</span><input type="number" min="1" max="${pages}" inputmode="numeric" data-goto="${k}" aria-label="${L('쪽 번호')}"><button type="button" class="ghost-btn" data-v="goto" data-k="${k}">${L('이동')}</button></div>`;
      html += list.length ? list.map((x) => `<button type="button" class="it" data-jk="${k}" data-top="${Math.round(x.top)}"><span>${esc(x.label)}</span>${x.page ? `<small>${L('{n}쪽', { n: x.page })}</small>` : ''}</button>`).join('')
        : pages ? '' : `<div class="empty">${L('소제목이 없어요.')}</div>`;
    }
    const qs = V.quotes();
    if (qs.length) html += `<h4>${L('명대사')} ${qs.length}</h4>` + qs.map((q, i) => `<button type="button" class="it" data-jq="${i}"><span>${esc(q.text)}</span></button>`).join('');
    el.innerHTML = html || `<div class="empty">${L('아직 불러오는 중이에요.')}</div>`;
    dlg.querySelector('#scOpt').hidden = true; dlg.querySelector('#scFind').hidden = true;
    el.hidden = false;
  }
  function openOpt() {
    const el = dlg.querySelector('#scOpt');
    const seg = (key, opts) => `<div class="seg">${opts.map(([v, t]) => `<button type="button" data-set="${key}" data-val="${v}" class="${String(view[key]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    el.innerHTML = `
      <div class="row"><span>${L('글자 크기')}</span><div class="seg"><button type="button" data-v="fs-" aria-label="${L('작게')}">가−</button></div><span class="fsn">${view.fs}</span><div class="seg"><button type="button" data-v="fs+" aria-label="${L('크게')}">가+</button></div></div>
      <div class="row"><span>${L('배경')}</span>${seg('bg', [['', L('기본')], ['paper', L('종이')], ['night', L('밤')]])}</div>
      <div class="row"><span>${L('글꼴')}</span>${seg('font', [['theme', L('테마')], ['sans', L('고딕')], ['serif', L('명조')], ['gangwon', L('강원')]])}</div>
      <div class="row"><span>${L('줄 간격')}</span>${seg('lh', [['n', L('보통')], ['w', L('넓게')]])}</div>
      <div class="row"><span>${L('함께 스크롤')}</span>${seg('sync', [[true, L('켜기')], [false, L('끄기')]])}</div>
      <div class="row"><span>${L('PDF 여백 자르기')}</span>${seg('crop', [[true, L('켜기')], [false, L('끄기')]])}</div>
      <div class="row"><span>${L('화면 꺼짐 막기')}</span>${seg('wake', [[true, L('켜기')], [false, L('끄기')]])}</div>`;
    dlg.querySelector('#scToc').hidden = true; dlg.querySelector('#scFind').hidden = true;
    el.hidden = false;
  }
  function setOpt(key, raw) {
    const val = raw === 'true' ? true : raw === 'false' ? false : raw;
    if (key === 'font' || key === 'lh') keepPlace(() => { view[key] = val; keep(); applyView(); });
    else { view[key] = val; keep(); applyView(); }
    if (key === 'crop' && V) { savePos(); for (const k of ['a', 'b']) if (V.files[k][V.pick[k]]?.type === 'pdf') fill(k, V.pos[k] || 0); }
    if (key === 'wake') { if (val) requestWake(); else releaseWake(); }
    openOpt();
  }
  function onClick(e) {
    if (pressFired) { pressFired = false; return; }
    const b = e.target.closest('button');
    const inPop = e.target.closest('.sc-pop, .sc-menu');
    if (!b && !inPop && e.target.closest('.sc-panes')) {
      if (e.target.closest('select, input, textarea, .sc-ed')) return;
      // 본문을 한 번 탭: 열린 창이 있으면 닫고, 없으면 몰입 모드를 켜고 꺼요.
      if (menuEl || !dlg.querySelector('#scToc').hidden || !dlg.querySelector('#scOpt').hidden || !dlg.querySelector('#scFind').hidden) { closeMenu(); closePops(); return; }
      dlg.classList.toggle('imm');
      return;
    }
    if (!inPop) closeMenu();
    if (!b) return;
    const v = b.dataset.v;
    if (b.closest('.sc-bar') && v !== 'toc' && v !== 'opt' && v !== 'find') closePops();
    if (b.dataset.l && b.closest('.sc-bar')) setLayout(b.dataset.l, true);
    if (b.dataset.gtab && b.dataset.gtab !== V.g) openGroup(b.dataset.gtab);
    if (v === 'close') dlg.close();
    if (v === 'toc') { const t = dlg.querySelector('#scToc'); if (t.hidden) openToc(); else t.hidden = true; }
    if (v === 'opt') { const t = dlg.querySelector('#scOpt'); if (t.hidden) openOpt(); else t.hidden = true; }
    if (v === 'fs-') setFs(view.fs - 1);
    if (v === 'fs+') setFs(view.fs + 1);
    if (b.dataset.set) setOpt(b.dataset.set, b.dataset.val);
    if (b.dataset.jk) { jump(pane(b.dataset.jk), +b.dataset.top); closePops(); }
    if (v === 'goto') {
      const k = b.dataset.k, p = pane(k), n = +dlg.querySelector(`[data-goto="${k}"]`).value;
      const el = p._pdf ? p._pdf.box.querySelectorAll('.sc-pg')[n - 1] : p.querySelector(`h3[data-k="p${n}"]`);
      if (el) { jump(p, el.offsetTop); closePops(); } else toast(L('그 쪽을 찾지 못했어요.'));
    }
    if (b.dataset.jq) {
      const q = V.quotes()[+b.dataset.jq];
      const p = q && pane(q.kind);
      const ln = p && [...p.querySelectorAll('.ln')].find((x) => x.textContent.trim() === q.text);
      if (ln) {
        if (!shown(p)) setLayout(q.kind);
        closePops();
        requestAnimationFrame(() => { jump(p, ln.offsetTop - 60); ln.classList.add('flash'); setTimeout(() => ln.classList.remove('flash'), 1400); });
      } else toast(L('이 대본에서 그 줄을 찾지 못했어요.'));
    }
    if (b.dataset.mq) toggleQuote();
    if (b.dataset.me) { const ln = menuLine; closeMenu(); if (ln) editLine(ln); }
    if (v === 'dl') downloadFile(V.files[b.dataset.k][V.pick[b.dataset.k]], pane(b.dataset.k)._blob);
    if (v === 'undo') undoEdit(b.dataset.k);
    if (v === 'find') { const t = dlg.querySelector('#scFind'); if (t.hidden) openFind(); else t.hidden = true; }
    if (v === 'fnext') findNext();
    if (v === 'frep') replaceAll(b);
    if (b.dataset.fk) { find.k = b.dataset.fk; openFind(); }
    if (v === 'edsave') saveLine(b);
    if (v === 'edcancel') closeEdit();
    if (b.dataset.mc) {
      const t = menuLine?.textContent.trim() || '';
      closeMenu();
      Promise.resolve(navigator.clipboard?.writeText(t)).then(() => toast(L('복사했어요.')), () => toast(L('복사하지 못했어요.'), true));
    }
  }

  /* ---------- 명대사: 줄을 길게 눌러 담기 ---------- */
  let pressTimer = null, pressStart = null, pressFired = false, menuEl = null, menuLine = null;
  function cancelPress() { clearTimeout(pressTimer); pressTimer = null; pressStart?.el.classList.remove('press'); pressStart = null; }
  function bindPress() {
    dlg.addEventListener('pointerdown', (e) => {
      const ln = e.target.closest('.sc-txt .ln');
      if (!ln || e.button > 0) return;
      cancelPress();
      pressStart = { x: e.clientX, y: e.clientY, el: ln };
      ln.classList.add('press');
      pressTimer = setTimeout(() => {
        const el = pressStart?.el; cancelPress();
        if (!el) return;
        pressFired = true; setTimeout(() => (pressFired = false), 700);
        navigator.vibrate?.(15);
        openMenu(el);
      }, 520);
    });
    dlg.addEventListener('pointermove', (e) => { if (pressStart && Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y) > 10) cancelPress(); });
    dlg.addEventListener('pointerup', cancelPress);
    dlg.addEventListener('pointercancel', cancelPress);
    // PC는 오른쪽 클릭, 안드로이드는 길게 누르기에서도 이 메뉴가 떠요.
    dlg.addEventListener('contextmenu', (e) => { const ln = e.target.closest('.sc-txt .ln'); if (!ln) return; e.preventDefault(); cancelPress(); if (menuLine !== ln) openMenu(ln); });
  }
  function openMenu(ln) {
    closeMenu();
    const kind = ln.closest('.sc-txt').dataset.kind;
    const has = V.quotes().some((q) => q.kind === kind && q.text === ln.textContent.trim());
    menuLine = ln;
    menuEl = document.createElement('div');
    menuEl.className = 'sc-menu';
    menuEl.innerHTML = `<button type="button" data-mq="1">${has ? L('명대사에서 빼기') : L('명대사로 담기')}</button><button type="button" data-mc="1">${L('복사')}</button><button type="button" data-me="1">${L('이 줄 고치기')}</button>`;
    dlg.appendChild(menuEl);
    const r = ln.getBoundingClientRect(), d = dlg.getBoundingClientRect();
    const mw = menuEl.offsetWidth, mh = menuEl.offsetHeight;
    menuEl.style.left = Math.max(8, Math.min(d.width - mw - 8, r.left - d.left + 8)) + 'px';
    menuEl.style.top = (r.top - d.top - mh - 8 > 60 ? r.top - d.top - mh - 8 : r.bottom - d.top + 8) + 'px';
  }
  function closeMenu() { menuEl?.remove(); menuEl = null; menuLine = null; }
  async function toggleQuote() {
    const ln = menuLine;
    closeMenu();
    if (!ln || !V) return;
    const kind = ln.closest('.sc-txt').dataset.kind, text = ln.textContent.trim();
    const qs = V.quotes();
    const i = qs.findIndex((q) => q.kind === kind && q.text === text);
    const from = (V.groups.length > 1 || V.group.title ? groupLabel(V.group) + ' · ' : '') + kindLabel(kind);
    const next = i >= 0 ? qs.filter((_, j) => j !== i) : [...qs, { text, kind, at: new Date().toISOString(), from }];
    ln.classList.toggle('q', i < 0);
    const r = await save(V.id, { quotes: next });
    if (r) toast(i >= 0 ? L('명대사에서 뺐어요.') : L('명대사로 담았어요. 작품 상세에서 감상에 넣을 수 있어요.'));
    else ln.classList.toggle('q', i >= 0);
  }

  /* ---------- 내려받기 ---------- */
  // 폰: 공유 창(파일에 저장·다른 앱으로) · PC: 다운로드 폴더로. 이름은 올릴 때 이름(깨진 %E5… 는 읽을 수 있게).
  function fileName(x) {
    let n = niceName(x.name).trim() || L('대본');
    n = n.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 120);
    return /\.(pdf|txt|md)$/i.test(n) ? n : n + (x.type === 'pdf' ? '.pdf' : '.txt');
  }
  async function downloadFile(x, ready) {
    if (!x) return;
    try {
      const blob = ready || (await fileBlob(x.src));
      const type = x.type === 'pdf' ? 'application/pdf' : 'text/plain';
      const file = new File([blob], fileName(x), { type });
      if (window.VB_MOBILE && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; }
        catch (e) { if (e.name === 'AbortError') return; }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file); a.download = file.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (e) { toast(L('내려받지 못했어요: ') + (e.message || e), true); }
  }

  /* ---------- 글 고치기 (텍스트 파일만) ---------- */
  // 고친 글은 새 파일로 올리고 작품의 파일을 바꿔 달아요. 고치기 전 파일은 '쓰지 않는 이미지 정리' 전까지 남아서,
  // 뷰어를 닫기 전까지 ↶ 되돌리기로 돌아갈 수 있어요. 읽던 위치·명대사는 그대로예요.
  async function swapSrc(x, src, size) {
    const cur = workOf(V.id)?.scripts || [];
    const i = cur.findIndex((s) => s.src === x.src && s.kind === x.kind);
    if (i < 0) { toast(L('이 파일을 작품에서 찾지 못했어요.'), true); return false; }
    if (cur[i].src !== src) {
      const r = await save(V.id, { scripts: cur.map((s, j) => (j === i ? { ...s, src, size } : s)) });
      if (!r) return false;
    }
    x.src = src; x.size = size;
    return true;
  }
  function showText(k, text) {
    const p = pane(k), d = p.querySelector('.sc-txt');
    if (!d) return;
    const loc = getLoc(p);
    p._text = text;
    d.innerHTML = textHtml(text, k);
    p._blob = new Blob([text], { type: 'text/plain' });
    p.querySelector('[data-v="undo"]').hidden = !p._undo.length;
    requestAnimationFrame(() => setLoc(p, loc));
  }
  let busy = false;
  async function commitText(k, text) {
    const p = pane(k), x = V.files[k][V.pick[k]];
    if (!x || x.type !== 'text' || p._text == null || busy) return false;
    if (text === p._text) return true;
    busy = true;
    try {
      const blob = new Blob([text], { type: 'text/plain' });
      const r = await api('api/script-upload?work=' + encodeURIComponent(V.id), { body: blob, raw: true, type: blob.type });
      const prev = { src: x.src, size: x.size, text: p._text };
      if (!(await swapSrc(x, r.src, r.size || blob.size))) return false;
      p._undo.push(prev);
      showText(k, text);
      return true;
    } catch (e) { toast(L('고치지 못했어요: ') + (e.message || e), true); return false; }
    finally { busy = false; }
  }
  async function undoEdit(k) {
    const p = pane(k), x = V.files[k][V.pick[k]], prev = p._undo[p._undo.length - 1];
    if (!prev || busy) return;
    busy = true;
    try {
      if (await swapSrc(x, prev.src, prev.size)) { p._undo.pop(); showText(k, prev.text); toast(L('되돌렸어요.')); }
    } finally { busy = false; }
  }
  // 줄 바로 고치기: 길게 누른 줄이 입력 칸으로 바뀌어요. (줄 앞 번호 0001 은 그대로 두고 글만 고쳐요)
  let edit = null;
  const lineNoOf = (p, raw) => (hasLineNos(p._text.split('\n')) ? (raw.match(/^\s*\d{1,4}\s+(?=\S)/) || [''])[0] : '');
  function editLine(ln) {
    closeEdit();
    const k = ln.closest('.sc-txt').dataset.kind, p = pane(k), r = +ln.dataset.r;
    if (p._text == null) return toast(L('PDF는 글을 고칠 수 없어요. 텍스트 파일만 고칠 수 있어요.'));
    const raw = p._text.split('\n')[r] ?? '';
    const pre = lineNoOf(p, raw);
    const box = document.createElement('div');
    box.className = 'sc-ed';
    box.innerHTML = `<textarea rows="2" aria-label="${L('이 줄 고치기')}"></textarea><div class="sc-edb"><span>${L('줄을 나누려면 줄바꿈')}</span><button type="button" class="ghost-btn" data-v="edcancel">${L('취소')}</button><button type="button" class="primary-btn" data-v="edsave">${L('저장')}</button></div>`;
    const ta = box.querySelector('textarea');
    ta.value = raw.slice(pre.length);
    const fit = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 2 + 'px'; };
    ta.addEventListener('input', fit);
    ta.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeEdit(); } if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); saveLine(box.querySelector('[data-v="edsave"]')); } });
    ln.after(box); ln.hidden = true;
    edit = { k, r, raw, pre, ln, box };
    fit(); ta.focus({ preventScroll: true });
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }
  function closeEdit() {
    if (!edit) return;
    edit.box.remove(); edit.ln.hidden = false; edit = null;
  }
  async function saveLine(btn) {
    if (!edit) return;
    const { k, r, raw, pre, box } = edit, p = pane(k);
    const val = box.querySelector('textarea').value.replace(/\r/g, '');
    if (pre + val === raw) return closeEdit();
    const lines = p._text.split('\n');
    if (lines[r] !== raw) { closeEdit(); return toast(L('글이 바뀌어서 고치지 못했어요. 다시 해 주세요.'), true); }
    lines.splice(r, 1, ...(pre + val).split('\n'));
    btn.disabled = true;
    const ok = await commitText(k, lines.join('\n'));
    if (ok) { edit = null; toast(L('고쳤어요.')); }
    else btn.disabled = false;
  }

  /* ---------- 찾아 바꾸기 ---------- */
  const find = { k: '', at: -1 };
  const textKinds = () => ['a', 'b'].filter((k) => pane(k)._text != null);
  const countOf = (text, q) => (q ? text.split(q).length - 1 : 0);
  function openFind() {
    const el = dlg.querySelector('#scFind');
    const ks = textKinds();
    if (!ks.includes(find.k)) find.k = ks.find((k) => shown(pane(k))) || ks[0] || '';
    const q = el.querySelector('#scFq')?.value || '', r = el.querySelector('#scFr')?.value || '';
    el.innerHTML = ks.length ? `
      ${ks.length > 1 ? `<div class="row"><span>${L('어디서')}</span><div class="seg">${ks.map((k) => `<button type="button" data-fk="${k}" class="${find.k === k ? 'on' : ''}">${kindLabel(k)}</button>`).join('')}</div></div>` : ''}
      <div class="sc-fd"><input id="scFq" placeholder="${L('찾을 말')}" autocomplete="off"><input id="scFr" placeholder="${L('바꿀 말 (비우면 지워요)')}" autocomplete="off"></div>
      <div class="row"><span class="sc-fc" id="scFc"></span><button type="button" class="ghost-btn" data-v="fnext">${L('다음 찾기')}</button><button type="button" class="primary-btn" data-v="frep">${L('모두 바꾸기')}</button></div>
      <p class="sc-fh">${L('글자 그대로 찾아요. 바꾼 뒤에도 ↶ 되돌리기로 돌아갈 수 있어요.')}</p>`
      : `<div class="empty">${L('PDF는 글을 고칠 수 없어요. 텍스트 파일만 고칠 수 있어요.')}</div>`;
    const fq = el.querySelector('#scFq'), fr = el.querySelector('#scFr');
    if (fq) { fq.value = q; fr.value = r; }
    dlg.querySelector('#scToc').hidden = true; dlg.querySelector('#scOpt').hidden = true;
    el.hidden = false;
    find.at = -1;
    countFind();
    if (fq && !q && !window.VB_MOBILE) fq.focus();
  }
  function countFind() {
    const c = dlg.querySelector('#scFc'), q = dlg.querySelector('#scFq')?.value || '';
    if (!c) return;
    const p = find.k && pane(find.k);
    c.textContent = !q || !p ? '' : L('{n}곳', { n: countOf(p._text || '', q) });
  }
  function findNext() {
    const q = dlg.querySelector('#scFq')?.value || '';
    const p = find.k && pane(find.k);
    if (!q || !p) return;
    const lns = [...p.querySelectorAll('.sc-txt .ln')].filter((x) => x.textContent.includes(q));
    if (!lns.length) return toast(L('찾는 말이 없어요.'));
    if (!shown(p)) setLayout(find.k);
    find.at = (find.at + 1) % lns.length;
    const ln = lns[find.at];
    requestAnimationFrame(() => { jump(p, ln.offsetTop - 80); ln.classList.add('flash'); setTimeout(() => ln.classList.remove('flash'), 1400); });
    const c = dlg.querySelector('#scFc'); if (c) c.textContent = `${find.at + 1} / ${lns.length}`;
  }
  async function replaceAll(btn) {
    const q = dlg.querySelector('#scFq')?.value || '', r = dlg.querySelector('#scFr')?.value ?? '';
    const k = find.k, p = k && pane(k);
    if (!q || !p || p._text == null) return;
    const n = countOf(p._text, q);
    if (!n) return toast(L('찾는 말이 없어요.'));
    closeEdit();
    btn.disabled = true;
    const ok = await commitText(k, p._text.split(q).join(r));
    btn.disabled = false;
    if (ok) { toast(L('{n}곳을 바꿨어요.', { n })); find.at = -1; countFind(); }
  }

  /* ---------- 화면 꺼짐 막기 ---------- */
  let wake = null;
  async function requestWake() {
    if (!view.wake || !navigator.wakeLock || document.visibilityState !== 'visible' || wake) return;
    try { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } catch { wake = null; }
  }
  function releaseWake() { try { wake?.release(); } catch {} wake = null; }
  document.addEventListener('visibilitychange', () => { if (!V) return; if (document.visibilityState === 'visible') requestWake(); else savePos(); });

  window.VBScripts = { section, homeCard };
  refreshResume();
})();
