// OMA-StickyMemo v2 - split from the BuffloALL v11 memo module.
// Square post-it cards, 12 colors (random on add, saved), add/edit/delete
// (confirm), search, pin, color change, copy. Auto-saves locally on every
// change; a status line + completion toast report every result.
"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const COLORS = ["#fff59d","#ffccbc","#f8bbd0","#e1bee7","#d1c4e9","#c5cae9","#bbdefb","#b2ebf2","#b2dfdb","#c8e6c9","#dcedc8","#ffe0b2"];
const THEMES = [["caramel","Cafe Caramel"],["beige-pink","Beige Pink"],["lavender","Lavender"],["clean-white","Clean White"],["light-gray","Light Gray"],["slate","Slate Blue"],["black","Black"],["dark-green","Dark Green"],["navy","Navy"],["dark-gray","Dark Gray"]];

const I18N = {
  en: { menuFile:"File", menuEdit:"Edit", menuTools:"Tools", menuHelp:"Help", theme:"Theme",
    newPh:"One line memo / linux command…  (Enter to add)", add:"＋ Add", newMemo:"New memo…", searchPh:"Search",
    empty:"No memos. Type one line above and press Enter.", noMatch:"No memos match the search.",
    copy:"Copy", pin:"Pin", unpin:"Unpin", edit:"Edit", del:"Delete", color:"Change color",
    copied:"Copied.", added:"Memo added and saved.", saved:"Saved.", deleted:"Memo deleted.",
    pinnedMsg:"Pinned to the top.", unpinnedMsg:"Unpinned.", colorMsg:"Color changed and saved.",
    editTitle:"Edit memo", newTitle:"New memo", save:"Save", cancel:"Cancel", close:"Close",
    delTitle:"Delete this memo?", delBody:"This memo will be deleted. This cannot be undone.",
    colorTitle:"Pick a color",
    count:(n,t)=> t===n ? `${n} memo${n===1?"":"s"}` : `${n} of ${t} memos`,
    ready:"Ready. Changes save automatically to the local file.",
    saving:"Saving…", savedAt:t=>`Auto-saved ${t}`,
    mNew:"New memo…", mFocusSearch:"Search memos", mImport:"Import from BuffloALL…", mExport:"Export backup…",
    cardSize:"Card size", undo:"Undo", restored:"Memo restored and saved.",
    exportTitle:"Export backup?", exportBody:n=>`All ${n} memos will be copied to a backup file in your Downloads folder. Your memos stay as they are.`,
    exportBtn:"Export", exported:(n,p)=>`Backup saved: ${n} memos → ${p}`,
    mDataFile:"Show data file path", mAbout:"About", mHow:"How to use",
    importTitle:"Import from BuffloALL?",
    importBody:"Memos from BuffloALL (~/.local/share/buffloall/memos.json) will be merged in. Duplicates are skipped and BuffloALL's file is not changed.",
    importBtn:"Import", imported:n=>`Imported ${n} memo${n===1?"":"s"} from BuffloALL.`,
    importNone:"No BuffloALL memo file found, or nothing new to import.",
    dataTitle:"Data file", about:"OMA-StickyMemo v2 · v0.3.0\nSquare post-it memos split from BuffloALL.\n12 colors, pin, search, auto-save to a local file.\nNothing runs automatically. MIT License.",
    how:"Type one line and press Enter, or use New memo… for several lines.\nDouble-click a card to edit. 📌 pins it to the top, 🎨 changes its color, 📋 copies it, 🗑 deletes after a preview (Undo brings it back).\nSearch filters as you type. Every change auto-saves. Tools → Export backup… copies all memos to Downloads.",
    err:e=>"Failed: "+e },
  ko: { menuFile:"파일", menuEdit:"편집", menuTools:"도구", menuHelp:"도움말", theme:"테마",
    newPh:"한 줄 메모 / 리눅스 명령어… (Enter로 추가)", add:"＋ 추가", newMemo:"새 메모…", searchPh:"검색",
    empty:"메모가 없어요. 위에 한 줄 적고 Enter를 누르세요.", noMatch:"검색과 맞는 메모가 없어요.",
    copy:"복사", pin:"고정", unpin:"고정 해제", edit:"수정", del:"삭제", color:"색 바꾸기",
    copied:"복사했어요.", added:"메모를 추가하고 저장했어요.", saved:"저장했어요.", deleted:"메모를 지웠어요.",
    pinnedMsg:"맨 위에 고정했어요.", unpinnedMsg:"고정을 풀었어요.", colorMsg:"색을 바꾸고 저장했어요.",
    editTitle:"메모 수정", newTitle:"새 메모", save:"저장", cancel:"취소", close:"닫기",
    delTitle:"이 메모를 지울까요?", delBody:"이 메모가 삭제됩니다. 되돌릴 수 없어요.",
    colorTitle:"색 고르기",
    count:(n,t)=> t===n ? `메모 ${n}개` : `메모 ${t}개 중 ${n}개`,
    ready:"준비됐어요. 바꾼 내용은 로컬 파일에 자동 저장됩니다.",
    saving:"저장 중…", savedAt:t=>`자동 저장 ${t}`,
    mNew:"새 메모…", mFocusSearch:"메모 검색", mImport:"BuffloALL에서 가져오기…", mExport:"백업 내보내기…",
    cardSize:"카드 크기", undo:"되돌리기", restored:"메모를 되돌리고 저장했어요.",
    exportTitle:"백업을 내보낼까요?", exportBody:n=>`메모 ${n}개 전부를 다운로드 폴더에 백업 파일로 복사해요. 지금 메모는 그대로예요.`,
    exportBtn:"내보내기", exported:(n,p)=>`백업 저장했어요: 메모 ${n}개 → ${p}`,
    mDataFile:"데이터 파일 경로 보기", mAbout:"정보", mHow:"사용법",
    importTitle:"BuffloALL에서 가져올까요?",
    importBody:"BuffloALL 메모(~/.local/share/buffloall/memos.json)를 합칩니다. 중복은 건너뛰고 BuffloALL 파일은 바꾸지 않아요.",
    importBtn:"가져오기", imported:n=>`BuffloALL에서 메모 ${n}개를 가져왔어요.`,
    importNone:"BuffloALL 메모 파일이 없거나 새로 가져올 게 없어요.",
    dataTitle:"데이터 파일", about:"OMA-StickyMemo v2 · v0.3.0\nBuffloALL에서 분리한 정사각 포스트잇 메모.\n12색, 고정, 검색, 로컬 파일 자동 저장.\n자동으로 실행되는 것은 없습니다. MIT 라이선스.",
    how:"한 줄 적고 Enter를 누르거나, 새 메모…로 여러 줄을 적으세요.\n카드를 두 번 누르면 수정, 📌 고정, 🎨 색 바꾸기, 📋 복사, 🗑 미리보기 확인 후 삭제(되돌리기로 복구).\n검색은 입력하는 대로 걸러지고, 모든 변경은 자동 저장됩니다. 도구 → 백업 내보내기…로 전부 다운로드 폴더에 복사할 수 있어요.",
    err:e=>"실패: "+e },
};
let lang = "en";
const t = () => I18N[lang];
let memos = [];

// ---- backend: Tauri invoke, with a localStorage fallback for browser preview ----
const tauriInvoke = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke;
function localLoad() { try { return JSON.parse(localStorage.getItem("omastickymemo") || "[]"); } catch { return []; } }
function localSave(v) { localStorage.setItem("omastickymemo", JSON.stringify(v)); }
function sortLocal(v) { v.sort((a,b)=> (b.pinned-a.pinned) || (b.created_at-a.created_at) || (b.id-a.id)); return v; }
async function invoke(cmd, args = {}) {
  if (tauriInvoke) return tauriInvoke(cmd, args);
  let v = localLoad();
  const now = Math.floor(Date.now()/1000);
  if (cmd === "memo_list") return sortLocal(v);
  if (cmd === "load_settings") { try { return JSON.parse(localStorage.getItem("omastickymemo-settings") || "{}"); } catch { return {}; } }
  if (cmd === "save_settings") { localStorage.setItem("omastickymemo-settings", JSON.stringify(args.settings)); return null; }
  if (cmd === "data_file_path") return "(browser preview: localStorage)";
  if (cmd === "memory_usage") return 0;
  if (cmd === "memo_import_buffloall") return { memos: sortLocal(v), added: 0, found: false };
  if (cmd === "memo_export_backup") return { path: "(browser preview)", count: v.length };
  if (cmd === "memo_restore") { const m = args.memo; if (!v.some(x=>x.id===m.id)) v.push(m); localSave(v); return sortLocal(v); }
  if (cmd === "memo_add") {
    const avoid = v.length ? sortLocal([...v])[0].color : "";
    let color = COLORS[Math.floor(Math.random()*COLORS.length)];
    if (color === avoid) color = COLORS[(COLORS.indexOf(color)+1)%COLORS.length];
    v.push({ id: Math.max(0,...v.map(m=>m.id))+1, text: args.text.trim(), created_at: now, pinned:false, color, updated_at: now });
  } else if (cmd === "memo_update") { const m=v.find(m=>m.id===args.id); if(m){m.text=args.text.trim(); m.updated_at=now;} }
  else if (cmd === "memo_delete") v = v.filter(m=>m.id!==args.id);
  else if (cmd === "memo_toggle_pin") { const m=v.find(m=>m.id===args.id); if(m) m.pinned=!m.pinned; }
  else if (cmd === "memo_set_color") { const m=v.find(m=>m.id===args.id); if(m) m.color = args.color || COLORS[(COLORS.indexOf(m.color)+1)%COLORS.length]; }
  localSave(v);
  return sortLocal(v);
}

// ---- status window line + completion toast ----
let toastTimer = null;
function setStatus(msg) { $("#status-line").textContent = msg; }
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>el.classList.add("hidden"), 2600);
}
function toastUndo(msg, onUndo) {
  const el = $("#toast"); el.innerHTML = "";
  el.appendChild(document.createTextNode(msg));
  const b = document.createElement("button"); b.textContent = t().undo;
  b.onclick = () => { el.classList.add("hidden"); onUndo(); };
  el.appendChild(b); el.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>el.classList.add("hidden"), 8000);
}
function done(msg) {
  setStatus(msg); toast(msg);
  const d = new Date(), p = n => String(n).padStart(2,"0");
  $("#save-state").textContent = t().savedAt(`${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`);
}
async function run(action, okMsg) {
  $("#save-state").textContent = t().saving;
  try { memos = await action(); render(); done(typeof okMsg === "function" ? okMsg() : okMsg); }
  catch (e) { const m = t().err(e); setStatus(m); toast(m); $("#save-state").textContent = ""; }
}

function fmtDate(ts) {
  const d = new Date(ts*1000), p = n => String(n).padStart(2,"0");
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function render() {
  const q = $("#search").value.trim().toLowerCase();
  const list = memos.filter(m => !q || m.text.toLowerCase().includes(q));
  $("#count-label").textContent = t().count(list.length, memos.length);
  const box = $("#list"); box.innerHTML = "";
  if (!list.length) {
    box.innerHTML = `<div class="empty">${esc(memos.length ? t().noMatch : t().empty)}</div>`;
    return;
  }
  for (const m of list) {
    const div = document.createElement("div");
    div.className = "memo" + (m.pinned ? " pinned" : "");
    if (m.color) div.style.background = m.color;
    div.innerHTML = `${m.pinned ? '<div class="pin-mark">📌</div>' : ""}
      <div class="text" title="${esc(t().edit)}"><code>${esc(m.text)}</code></div>
      <div class="foot"><div class="date">${fmtDate(m.created_at)}</div>
      <div class="acts">
        <button data-a="copy" title="${esc(t().copy)}">📋</button>
        <button data-a="pin" title="${esc(m.pinned ? t().unpin : t().pin)}">${m.pinned ? "📌" : "📍"}</button>
        <button data-a="color" title="${esc(t().color)}">🎨</button>
        <button data-a="edit" title="${esc(t().edit)}">✏️</button>
        <button data-a="del" title="${esc(t().del)}">🗑</button>
      </div></div>`;
    div.querySelector(".text").addEventListener("dblclick", () => openEditor(m));
    div.querySelectorAll("button").forEach(b => b.onclick = async () => {
      const a = b.dataset.a;
      if (a === "copy") {
        try { await navigator.clipboard.writeText(m.text); b.textContent = "✓"; setTimeout(()=>b.textContent="📋", 900); done(t().copied); }
        catch { openInfo(t().copy, m.text); }
      } else if (a === "pin") run(()=>invoke("memo_toggle_pin",{id:m.id}), m.pinned ? t().unpinnedMsg : t().pinnedMsg);
      else if (a === "color") openPalette(m);
      else if (a === "edit") openEditor(m);
      else if (a === "del") openConfirm(t().delTitle, `${t().delBody}\n\n${m.text}`, t().del, true, async () => {
          const gone = { ...m };
          await run(()=>invoke("memo_delete",{id:m.id}), t().deleted);
          toastUndo(t().deleted, () => run(()=>invoke("memo_restore",{memo:gone}), t().restored));
        });
    });
    box.appendChild(div);
  }
}

// ---- modal helpers ----
function closeModal() { $("#modal").classList.add("hidden"); }
function openModal(title, bodyHtml, buttons) {
  $("#modal-title").textContent = title;
  $("#modal-body").innerHTML = bodyHtml;
  const btns = $("#modal-btns"); btns.innerHTML = "";
  for (const [label, cls, fn] of buttons) {
    const b = document.createElement("button"); b.textContent = label; if (cls) b.className = cls;
    b.onclick = fn; btns.appendChild(b);
  }
  $("#modal").classList.remove("hidden");
}
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeModal(); closeMenus(); } });

function openInfo(title, body) { openModal(title, esc(body), [[t().close, "primary", closeModal]]); }
function openConfirm(title, body, okLabel, danger, onOk) {
  openModal(title, esc(body), [[t().cancel, "", closeModal],
    [okLabel, danger ? "danger" : "primary", () => { closeModal(); onOk(); }]]);
}
function openEditor(memo) {
  openModal(memo ? t().editTitle : t().newTitle,
    `<textarea id="edit-text" spellcheck="false"></textarea>`,
    [[t().cancel, "", closeModal], [t().save, "primary", () => {
      const text = $("#edit-text").value.trim(); if (!text) return;
      closeModal();
      if (memo) run(()=>invoke("memo_update",{id:memo.id, text}), t().saved);
      else run(()=>invoke("memo_add",{text}), t().added);
    }]]);
  const ta = $("#edit-text"); ta.value = memo ? memo.text : ""; ta.focus();
  ta.setSelectionRange(ta.value.length, ta.value.length);
  ta.addEventListener("keydown", e => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("#modal-btns").lastChild.click();
  });
}
function openPalette(memo) {
  const sw = COLORS.map(c =>
    `<button class="swatch${c===memo.color?" current":""}" data-c="${c}" style="background:${c}" title="${c}"></button>`).join("");
  openModal(t().colorTitle, `<div class="palette">${sw}</div>`, [[t().cancel, "", closeModal]]);
  document.querySelectorAll(".swatch").forEach(b => b.onclick = () => {
    closeModal();
    run(()=>invoke("memo_set_color",{id:memo.id, color:b.dataset.c}), t().colorMsg);
  });
}

// ---- add / search ----
async function add() {
  const text = $("#new-text").value.trim(); if (!text) return;
  $("#new-text").value = "";
  await run(()=>invoke("memo_add",{text}), t().added);
  $("#new-text").focus();
}
$("#add-btn").onclick = add;
$("#new-btn").onclick = () => openEditor(null);
$("#new-text").addEventListener("keydown", e => { if (e.key === "Enter") add(); });
$("#search").addEventListener("input", render);

// ---- menus ----
function closeMenus() { document.querySelectorAll(".menu-pop").forEach(p=>p.classList.add("hidden")); }
const MENUS = {
  file: () => [[t().mNew, ()=>openEditor(null)],
               [t().mDataFile, async ()=>openInfo(t().dataTitle, await invoke("data_file_path"))]],
  edit: () => [[t().mFocusSearch, ()=>{ $("#search").focus(); $("#search").select(); }],
               [t().mNew, ()=>openEditor(null)]],
  tools: () => [[t().mExport, () => openConfirm(t().exportTitle, t().exportBody(memos.length), t().exportBtn, false, async () => {
                  $("#save-state").textContent = t().saving;
                  try { const r = await invoke("memo_export_backup"); done(t().exported(r.count, r.path)); }
                  catch (e) { const m=t().err(e); setStatus(m); toast(m); }
                })],
               [t().mImport, () => openConfirm(t().importTitle, t().importBody, t().importBtn, false, async () => {
                  $("#save-state").textContent = t().saving;
                  try {
                    const r = await invoke("memo_import_buffloall");
                    memos = r.memos; render();
                    done(r.found && r.added ? t().imported(r.added) : t().importNone);
                  } catch (e) { const m=t().err(e); setStatus(m); toast(m); }
                })]],
  help: () => [[t().mHow, ()=>openInfo(t().mHow, t().how)], [t().mAbout, ()=>openInfo(t().mAbout, t().about)]],
};
document.querySelectorAll(".menu").forEach(menu => {
  menu.querySelector(".menu-btn").onclick = e => {
    e.stopPropagation();
    const pop = menu.querySelector(".menu-pop");
    const wasHidden = pop.classList.contains("hidden");
    closeMenus();
    if (!wasHidden) return;
    pop.innerHTML = "";
    for (const [label, fn] of MENUS[menu.dataset.menu]()) {
      const b = document.createElement("button"); b.textContent = label;
      b.onclick = () => { closeMenus(); fn(); };
      pop.appendChild(b);
    }
    pop.classList.remove("hidden");
  };
});
document.addEventListener("click", closeMenus);

// ---- theme / language (saved) ----
let settings = {};
async function saveSettings() { try { await invoke("save_settings", { settings }); } catch {} }
function applyI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = t()[el.dataset.i18n]);
  document.querySelectorAll("[data-i18n-ph]").forEach(el => el.placeholder = t()[el.dataset.i18nPh]);
  $("#lang-btn").textContent = lang === "ko" ? "English" : "한국어";
  render();
}
$("#theme-sel").innerHTML = THEMES.map(([v,n])=>`<option value="${v}">${n}</option>`).join("");
$("#theme-sel").onchange = e => {
  document.documentElement.dataset.theme = e.target.value;
  settings.theme = e.target.value; saveSettings();
};
function applyCardSize(px) {
  document.documentElement.style.setProperty("--card-min", px + "px");
  $("#size-sel").value = String(px);
}
$("#size-sel").onchange = e => { applyCardSize(e.target.value); settings.cardSize = e.target.value; saveSettings(); };
$("#lang-btn").onclick = () => { lang = lang === "ko" ? "en" : "ko"; settings.lang = lang; saveSettings(); applyI18n(); setStatus(t().ready); };

(async () => {
  try {
    settings = await invoke("load_settings") || {};
    if (THEMES.some(([v])=>v===settings.theme)) {
      document.documentElement.dataset.theme = settings.theme;
      $("#theme-sel").value = settings.theme;
    }
    if (settings.lang === "ko") lang = "ko";
    if (["150","185","230"].includes(String(settings.cardSize))) applyCardSize(settings.cardSize);
    memos = await invoke("memo_list");
  } catch (e) { setStatus(t().err(e)); }
  applyI18n();
  setStatus(t().ready);
  $("#new-text").focus();
  try {
    const mb = await invoke("memory_usage");
    if (mb) $("#version").textContent = `omastickymemo-v3 · v0.3.0 · ${mb} MB`;
  } catch {}
})();
