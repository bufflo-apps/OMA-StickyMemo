// OMA-StickyMemo v4 - split from the BuffloALL v11 memo module.
// Square post-it cards, 12 colors (random on add, saved), add/edit/delete,
// search, pin, color change, copy. v4: #tags with filter chips, checklist
// lines (- [ ] / - [x], click to toggle, progress badge), due dates with
// overdue/today badges, markdown rendering (headings/bold/italic/code/
// lists/links, always escaped first), trash (soft delete, restore,
// permanent delete, empty trash), incremental card refresh (card DOM nodes
// are reused, only changed cards re-render), debounced auto-save (rapid
// changes coalesce into one file write, flushed on hide/close).
"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>\"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const COLORS = ["#fff59d","#ffccbc","#f8bbd0","#e1bee7","#d1c4e9","#c5cae9","#bbdefb","#b2ebf2","#b2dfdb","#c8e6c9","#dcedc8","#ffe0b2"];
const THEMES = [["caramel","Cafe Caramel"],["beige-pink","Beige Pink"],["lavender","Lavender"],["clean-white","Clean White"],["light-gray","Light Gray"],["slate","Slate Blue"],["black","Black"],["dark-green","Dark Green"],["navy","Navy"],["dark-gray","Dark Gray"]];

const I18N = {
  en: { menuFile:"File", menuEdit:"Edit", menuTools:"Tools", menuHelp:"Help", theme:"Theme",
    newPh:"One line memo / linux command…  (Enter to add, #tag works)", add:"＋ Add", newMemo:"New memo…", searchPh:"Search",
    empty:"No memos. Type one line above and press Enter.", noMatch:"No memos match the search.",
    copy:"Copy", pin:"Pin", unpin:"Unpin", edit:"Edit", del:"Move to trash", color:"Change color",
    copied:"Copied.", added:"Memo added.", saved:"Saved.", deleted:"Moved to trash.",
    pinnedMsg:"Pinned to the top.", unpinnedMsg:"Unpinned.", colorMsg:"Color changed.",
    editTitle:"Edit memo", newTitle:"New memo", save:"Save", cancel:"Cancel", close:"Close",
    delTitle:"Move this memo to trash?", delBody:"It goes to the trash, where you can restore it or delete it for good.",
    colorTitle:"Pick a color",
    count:(n,t)=> t===n ? `${n} memo${n===1?"":"s"}` : `${n} of ${t} memos`,
    ready:"Ready. Changes save automatically to the local file.",
    saving:"Saving…", pending:"Unsaved changes…", savedAt:t=>`Auto-saved ${t}`,
    mNew:"New memo…", mFocusSearch:"Search memos", mImport:"Import from BuffloALL…", mExport:"Export backup…",
    cardSize:"Card size", undo:"Undo", restored:"Memo restored.",
    trash:"Trash", emptyTrash:"Empty trash", trashEmpty:"Trash is empty.",
    restore:"Restore", deleteForever:"Delete for good",
    foreverTitle:"Delete for good?", foreverBody:"This memo will be permanently deleted. This cannot be undone.",
    foreverDone:"Permanently deleted.",
    emptyTrashTitle:"Empty the trash?", emptyTrashBody:n=>`${n} memo${n===1?"":"s"} in the trash will be permanently deleted. This cannot be undone.`,
    emptyTrashDone:n=>`Trash emptied (${n} deleted for good).`,
    exportTitle:"Export backup?", exportBody:n=>`All ${n} memos (trash included) will be copied to a backup file in your Downloads folder. Your memos stay as they are.`,
    exportBtn:"Export", exported:(n,p)=>`Backup saved: ${n} memos → ${p}`,
    mDataFile:"Show data file path", mAbout:"About", mHow:"How to use",
    importTitle:"Import from BuffloALL?",
    importBody:"Memos from BuffloALL (~/.local/share/buffloall/memos.json) will be merged in. Duplicates are skipped and BuffloALL's file is not changed.",
    importBtn:"Import", imported:n=>`Imported ${n} memo${n===1?"":"s"} from BuffloALL.`,
    importNone:"No BuffloALL memo file found, or nothing new to import.",
    dataTitle:"Data file",
    due:"Due date", dueClear:"Clear", addCheck:"＋ Checklist item",
    editHint:"Markdown works: # heading, **bold**, *italic*, `code`, - list. Checklist: - [ ] item. Tags: #tag (filter chips appear above the cards).",
    dueBadge:d=> d<0 ? `⚠ ${-d}d overdue` : d===0 ? "Due today" : d===1 ? "Due tomorrow" : `D-${d}`,
    checkMsg:(done,total)=>`Checklist ${done}/${total} done.`,
    linkCopied:"Link copied.",
    about:"OMA-StickyMemo v4 · v0.4.0\nSquare post-it memos split from BuffloALL.\n12 colors, pin, search, #tags, checklist, due dates, markdown, trash, auto-save to a local file.\nNothing runs automatically. MIT License.",
    how:"Type one line and press Enter, or use New memo… for several lines.\nDouble-click a card to edit. 📌 pins it to the top, 🎨 changes its color, 📋 copies it, 🗑 moves it to the trash (restore or delete for good there).\n#tag in a memo makes a filter chip. - [ ] makes a checklist item you can click. Set a due date in the editor; overdue cards get a red badge.\nMarkdown: # heading, **bold**, *italic*, `code`, - list.\nSearch filters as you type. Every change auto-saves. Tools → Export backup… copies all memos to Downloads.",
    err:e=>"Failed: "+e },
  ko: { menuFile:"파일", menuEdit:"편집", menuTools:"도구", menuHelp:"도움말", theme:"테마",
    newPh:"한 줄 메모 / 리눅스 명령어… (Enter로 추가, #태그 가능)", add:"＋ 추가", newMemo:"새 메모…", searchPh:"검색",
    empty:"메모가 없어요. 위에 한 줄 적고 Enter를 누르세요.", noMatch:"검색과 맞는 메모가 없어요.",
    copy:"복사", pin:"고정", unpin:"고정 해제", edit:"수정", del:"휴지통으로", color:"색 바꾸기",
    copied:"복사했어요.", added:"메모를 추가했어요.", saved:"저장했어요.", deleted:"휴지통으로 옮겼어요.",
    pinnedMsg:"맨 위에 고정했어요.", unpinnedMsg:"고정을 풀었어요.", colorMsg:"색을 바꿨어요.",
    editTitle:"메모 수정", newTitle:"새 메모", save:"저장", cancel:"취소", close:"닫기",
    delTitle:"이 메모를 휴지통으로 옮길까요?", delBody:"휴지통에서 되살리거나 완전히 지울 수 있어요.",
    colorTitle:"색 고르기",
    count:(n,t)=> t===n ? `메모 ${n}개` : `메모 ${t}개 중 ${n}개`,
    ready:"준비됐어요. 바꾼 내용은 로컬 파일에 자동 저장됩니다.",
    saving:"저장 중…", pending:"저장 대기 중…", savedAt:t=>`자동 저장 ${t}`,
    mNew:"새 메모…", mFocusSearch:"메모 검색", mImport:"BuffloALL에서 가져오기…", mExport:"백업 내보내기…",
    cardSize:"카드 크기", undo:"되돌리기", restored:"메모를 되살렸어요.",
    trash:"휴지통", emptyTrash:"휴지통 비우기", trashEmpty:"휴지통이 비어 있어요.",
    restore:"되살리기", deleteForever:"완전 삭제",
    foreverTitle:"완전히 지울까요?", foreverBody:"이 메모가 영구 삭제됩니다. 되돌릴 수 없어요.",
    foreverDone:"완전히 지웠어요.",
    emptyTrashTitle:"휴지통을 비울까요?", emptyTrashBody:n=>`휴지통 메모 ${n}개가 영구 삭제됩니다. 되돌릴 수 없어요.`,
    emptyTrashDone:n=>`휴지통을 비웠어요 (${n}개 영구 삭제).`,
    exportTitle:"백업을 내보낼까요?", exportBody:n=>`메모 ${n}개 전부(휴지통 포함)를 다운로드 폴더에 백업 파일로 복사해요. 지금 메모는 그대로예요.`,
    exportBtn:"내보내기", exported:(n,p)=>`백업 저장했어요: 메모 ${n}개 → ${p}`,
    mDataFile:"데이터 파일 경로 보기", mAbout:"정보", mHow:"사용법",
    importTitle:"BuffloALL에서 가져올까요?",
    importBody:"BuffloALL 메모(~/.local/share/buffloall/memos.json)를 합칩니다. 중복은 건너뛰고 BuffloALL 파일은 바꾸지 않아요.",
    importBtn:"가져오기", imported:n=>`BuffloALL에서 메모 ${n}개를 가져왔어요.`,
    importNone:"BuffloALL 메모 파일이 없거나 새로 가져올 게 없어요.",
    dataTitle:"데이터 파일",
    due:"마감일", dueClear:"지우기", addCheck:"＋ 체크 항목",
    editHint:"마크다운 가능: # 제목, **굵게**, *기울임*, `코드`, - 목록. 체크리스트: - [ ] 항목. 태그: #태그 (카드 위에 필터 칩이 생겨요).",
    dueBadge:d=> d<0 ? `⚠ ${-d}일 지남` : d===0 ? "오늘 마감" : d===1 ? "내일 마감" : `D-${d}`,
    checkMsg:(done,total)=>`체크리스트 ${done}/${total} 완료.`,
    linkCopied:"링크를 복사했어요.",
    about:"OMA-StickyMemo v4 · v0.4.0\nBuffloALL에서 분리한 정사각 포스트잇 메모.\n12색, 고정, 검색, #태그, 체크리스트, 마감일, 마크다운, 휴지통, 로컬 파일 자동 저장.\n자동으로 실행되는 것은 없습니다. MIT 라이선스.",
    how:"한 줄 적고 Enter를 누르거나, 새 메모…로 여러 줄을 적으세요.\n카드를 두 번 누르면 수정, 📌 고정, 🎨 색 바꾸기, 📋 복사, 🗑 휴지통으로 이동(거기서 되살리기·완전 삭제).\n메모에 #태그를 쓰면 필터 칩이 생기고, - [ ]는 클릭하는 체크 항목이 됩니다. 마감일은 수정 화면에서 정하고, 지난 카드는 빨간 배지가 붙어요.\n마크다운: # 제목, **굵게**, *기울임*, `코드`, - 목록.\n검색은 입력하는 대로 걸러지고, 모든 변경은 자동 저장됩니다. 도구 → 백업 내보내기…로 전부 다운로드 폴더에 복사할 수 있어요.",
    err:e=>"실패: "+e },
};
let lang = "en";
const t = () => I18N[lang];
let memos = [];
let view = "active";       // "active" | "trash"
let activeTag = null;

// ---- memo helpers (mirror the Rust core) ----
function extractTags(text) {
  const tags = [];
  for (const m of String(text).matchAll(/(?:^|\s)#([\p{L}\p{N}_-]+)/gu)) {
    if (!tags.some(x => x.toLowerCase() === m[1].toLowerCase())) tags.push(m[1]);
  }
  return tags;
}
function normalize(m) {
  m.tags = extractTags(m.text);
  m.due_at = m.due_at || 0; m.trashed_at = m.trashed_at || 0;
  if (!COLORS.includes(m.color)) m.color = COLORS[m.id % COLORS.length];
  return m;
}
function sortLocal(v) {
  v.sort((a,b)=> ((a.trashed_at?1:0)-(b.trashed_at?1:0)) || (b.pinned-a.pinned)
    || (b.trashed_at-a.trashed_at) || (b.created_at-a.created_at) || (b.id-a.id));
  return v;
}
function checklistProgress(text) {
  let done = 0, total = 0;
  for (const line of String(text).split("\n")) {
    const l = line.trimStart();
    if (/^[-*] \[ \]/.test(l)) total++;
    else if (/^[-*] \[[xX]\]/.test(l)) { total++; done++; }
  }
  return [done, total];
}
function toggleChecklist(text, index) {
  let seen = 0, changed = false;
  const out = String(text).split("\n").map(line => {
    const m = line.match(/^(\s*)([-*]) \[([ xX])\](.*)$/);
    if (!m) return line;
    if (seen++ !== index) return line;
    changed = true;
    return `${m[1]}${m[2]} [${m[3] === " " ? "x" : " "}]${m[4]}`;
  });
  return changed ? out.join("\n") : null;
}
const nowSecs = () => Math.floor(Date.now()/1000);
function todayStart() { const d = new Date(); d.setHours(0,0,0,0); return Math.floor(d.getTime()/1000); }
function dueDays(m) { return m.due_at ? Math.round((m.due_at - todayStart()) / 86400) : null; }

// ---- backend: Tauri invoke, with a localStorage fallback for browser preview ----
const tauriInvoke = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke;
function localLoad() { try { return JSON.parse(localStorage.getItem("omastickymemo") || "[]"); } catch { return []; } }
async function invoke(cmd, args = {}) {
  if (tauriInvoke) return tauriInvoke(cmd, args);
  if (cmd === "memo_list") return sortLocal(localLoad().map(normalize));
  if (cmd === "memo_save_all") {
    const v = sortLocal(args.memos.filter(m => m.text.trim()).map(normalize));
    localStorage.setItem("omastickymemo", JSON.stringify(v));
    return v;
  }
  if (cmd === "load_settings") { try { return JSON.parse(localStorage.getItem("omastickymemo-settings") || "{}"); } catch { return {}; } }
  if (cmd === "save_settings") { localStorage.setItem("omastickymemo-settings", JSON.stringify(args.settings)); return null; }
  if (cmd === "data_file_path") return "(browser preview: localStorage)";
  if (cmd === "memory_usage") return 0;
  if (cmd === "memo_import_buffloall") return { memos: sortLocal(localLoad().map(normalize)), added: 0, found: false };
  if (cmd === "memo_export_backup") return { path: "(browser preview)", count: localLoad().length };
  throw new Error("unknown command " + cmd);
}

// ---- debounced auto-save: rapid changes coalesce into one write ----
let saveTimer = null, saveDirty = false, saving = false;
function scheduleSave() {
  saveDirty = true;
  $("#save-state").textContent = t().pending;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 500);
}
async function flushSave() {
  clearTimeout(saveTimer);
  if (!saveDirty || saving) return;
  saving = true; saveDirty = false;
  $("#save-state").textContent = t().saving;
  try {
    const saved = await invoke("memo_save_all", { memos });
    // keep local objects (ids/order identical); only adopt if counts differ
    if (saved.length !== memos.length) { memos = saved.map(normalize); render(); }
    const d = new Date(), p = n => String(n).padStart(2,"0");
    $("#save-state").textContent = t().savedAt(`${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`);
  } catch (e) {
    saveDirty = true;
    const m = t().err(e); setStatus(m); toast(m);
    $("#save-state").textContent = t().pending;
  } finally {
    saving = false;
    if (saveDirty) { clearTimeout(saveTimer); saveTimer = setTimeout(flushSave, 500); }
  }
}
document.addEventListener("visibilitychange", () => { if (document.hidden) flushSave(); });
window.addEventListener("beforeunload", () => { if (saveDirty) flushSave(); });

// ---- status line + completion toast ----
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
function done(msg) { setStatus(msg); toast(msg); }
/// Apply a local change at once, refresh cards, save debounced.
function mutate(fn, msg) {
  fn();
  memos.forEach(normalize); sortLocal(memos);
  render(); scheduleSave();
  if (msg) done(msg);
}

function fmtDate(ts) {
  const d = new Date(ts*1000), p = n => String(n).padStart(2,"0");
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// ---- markdown (subset, escaped first: memo text can never inject HTML) ----
function inlineMd(s) {
  let out = esc(s);
  const codes = [];
  out = out.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return "\u0001" + (codes.length-1) + "\u0001"; });
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    (_, txt, url) => `<a href="#" data-url="${url}" title="${url}">${txt}</a>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(/(^|\s)#([\p{L}\p{N}_-]+)/gu,
    (_, pre, tag) => `${pre}<span class="tag-inline" data-tag="${esc(tag)}">#${tag}</span>`);
  out = out.replace(/\u0001(\d+)\u0001/g, (_, i) => `<code>${codes[+i]}</code>`);
  return out;
}
function renderMd(text) {
  const lines = String(text).split("\n");
  let html = "", checkIdx = 0, inList = false;
  const closeList = () => { if (inList) { html += "</ul>"; inList = false; } };
  for (const line of lines) {
    const check = line.match(/^\s*[-*] \[([ xX])\]\s?(.*)$/);
    const head = line.match(/^(#{1,3})\s+(.*)$/);
    const item = line.match(/^\s*[-*]\s+(.*)$/);
    if (check) {
      closeList();
      const doneBox = check[1] !== " ";
      html += `<label class="check${doneBox ? " done" : ""}"><input type="checkbox" data-check="${checkIdx++}"${doneBox ? " checked" : ""}><span>${inlineMd(check[2])}</span></label>`;
    } else if (head) {
      closeList();
      const lvl = head[1].length;
      html += `<h${lvl}>${inlineMd(head[2])}</h${lvl}>`;
    } else if (item) {
      if (!inList) { html += "<ul>"; inList = true; }
      html += `<li>${inlineMd(item[1])}</li>`;
    } else {
      closeList();
      if (line.trim()) html += `<p>${inlineMd(line)}</p>`;
    }
  }
  closeList();
  return html;
}

// ---- incremental card refresh: reuse DOM nodes, re-render changed only ----
const cardEls = new Map(); // id -> {el, sig}
let tagbarSig = "";
function cardHtml(m) {
  const dd = dueDays(m);
  const [doneN, totalN] = checklistProgress(m.text);
  const dueCls = dd === null ? "" : dd < 0 ? " overdue" : dd === 0 ? " today" : dd <= 3 ? " soon" : "";
  const badges = [
    dd !== null ? `<span class="due${dueCls}">${esc(t().dueBadge(dd))}</span>` : "",
    totalN ? `<span class="progress">☑ ${doneN}/${totalN}</span>` : "",
  ].join("");
  const tagBtns = m.tags.map(tag => `<button class="tag" data-tag="${esc(tag)}">#${esc(tag)}</button>`).join("");
  const tags = (tagBtns || badges) ? `<div class="tags">${tagBtns}${badges}</div>` : "";
  const acts = view === "trash"
    ? `<button data-a="copy" title="${esc(t().copy)}">📋</button>
       <button data-a="restore" title="${esc(t().restore)}">↩</button>
       <button data-a="forever" title="${esc(t().deleteForever)}">🗑</button>`
    : `<button data-a="copy" title="${esc(t().copy)}">📋</button>
       <button data-a="pin" title="${esc(m.pinned ? t().unpin : t().pin)}">${m.pinned ? "📌" : "📍"}</button>
       <button data-a="color" title="${esc(t().color)}">🎨</button>
       <button data-a="edit" title="${esc(t().edit)}">✏️</button>
       <button data-a="del" title="${esc(t().del)}">🗑</button>`;
  return `${m.pinned && view === "active" ? '<div class="pin-mark">📌</div>' : ""}
    <div class="text" title="${esc(t().edit)}">${renderMd(m.text)}</div>
    ${tags}
    <div class="foot"><div class="date">${fmtDate(view === "trash" ? m.trashed_at : m.created_at)}</div>
    <div class="acts">${acts}</div></div>`;
}
function visibleMemos() {
  const q = $("#search").value.trim().toLowerCase();
  const qtag = q.replace(/^#/, "");
  return memos.filter(m => view === "trash" ? m.trashed_at : !m.trashed_at)
    .filter(m => !activeTag || m.tags.some(tag => tag.toLowerCase() === activeTag.toLowerCase()))
    .filter(m => !q || m.text.toLowerCase().includes(q)
      || m.tags.some(tag => tag.toLowerCase().includes(qtag)));
}
function renderTagbar() {
  const counts = new Map();
  for (const m of memos) if (!m.trashed_at)
    for (const tag of m.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
  const tags = [...counts.entries()].sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0]));
  const sig = view + "|" + (activeTag || "") + "|" + tags.map(([n,c])=>n+":"+c).join(",");
  if (sig === tagbarSig) return;
  tagbarSig = sig;
  const bar = $("#tagbar");
  if (!tags.length || view === "trash") { bar.classList.add("hidden"); bar.innerHTML = ""; return; }
  bar.classList.remove("hidden");
  bar.innerHTML = tags.map(([tag, c]) =>
    `<button class="tag-chip${activeTag && activeTag.toLowerCase() === tag.toLowerCase() ? " on" : ""}" data-tag="${esc(tag)}">#${esc(tag)} ${c}</button>`).join("");
}
function render() {
  renderTagbar();
  const list = visibleMemos();
  const total = memos.filter(m => view === "trash" ? m.trashed_at : !m.trashed_at).length;
  $("#count-label").textContent = t().count(list.length, total);
  const trashN = memos.filter(m => m.trashed_at).length;
  $("#trash-count").textContent = trashN ? `(${trashN})` : "";
  $("#trash-btn").classList.toggle("on", view === "trash");
  $("#empty-trash-btn").classList.toggle("hidden", !(view === "trash" && trashN));
  const box = $("#list");
  const seen = new Set();
  let emptyEl = box.querySelector(".empty");
  if (!list.length) {
    for (const [id, rec] of cardEls) { rec.el.remove(); cardEls.delete(id); }
    if (!emptyEl) { emptyEl = document.createElement("div"); emptyEl.className = "empty"; box.appendChild(emptyEl); }
    emptyEl.textContent = view === "trash" ? t().trashEmpty
      : (total || activeTag ? t().noMatch : t().empty);
    return;
  }
  if (emptyEl) emptyEl.remove();
  for (const m of list) {
    seen.add(m.id);
    const sig = [lang, view, todayStart(), m.text, m.color, m.pinned, m.due_at, m.trashed_at, m.created_at].join("|");
    let rec = cardEls.get(m.id);
    if (!rec) {
      const el = document.createElement("div");
      el.dataset.id = m.id;
      rec = { el, sig: "" };
      cardEls.set(m.id, rec);
    }
    if (rec.sig !== sig) {
      rec.sig = sig;
      rec.el.className = "memo" + (m.pinned && view === "active" ? " pinned" : "")
        + (view === "trash" ? " trashed" : "");
      rec.el.style.background = m.color;
      rec.el.innerHTML = cardHtml(m);
    }
    box.appendChild(rec.el); // moves the existing node: scroll/focus kept
  }
  for (const [id, rec] of cardEls) if (!seen.has(id)) { rec.el.remove(); cardEls.delete(id); }
}

// ---- card actions (delegated once; nodes are reused across renders) ----
function memoById(id) { return memos.find(m => m.id === id); }
$("#list").addEventListener("click", async e => {
  const tagEl = e.target.closest("[data-tag]");
  if (tagEl && view === "active") {
    const tag = tagEl.dataset.tag;
    activeTag = activeTag && activeTag.toLowerCase() === tag.toLowerCase() ? null : tag;
    render();
    return;
  }
  const link = e.target.closest("a[data-url]");
  if (link) {
    e.preventDefault();
    try { await navigator.clipboard.writeText(link.dataset.url); done(t().linkCopied); }
    catch { openInfo(t().copy, link.dataset.url); }
    return;
  }
  const btn = e.target.closest("button[data-a]");
  if (!btn) return;
  const card = btn.closest(".memo");
  const m = card && memoById(+card.dataset.id);
  if (!m) return;
  const a = btn.dataset.a;
  if (a === "copy") {
    try { await navigator.clipboard.writeText(m.text); btn.textContent = "✓"; setTimeout(()=>btn.textContent="📋", 900); done(t().copied); }
    catch { openInfo(t().copy, m.text); }
  } else if (a === "pin") mutate(() => { m.pinned = !m.pinned; }, m.pinned ? t().unpinnedMsg : t().pinnedMsg);
  else if (a === "color") openPalette(m);
  else if (a === "edit") openEditor(m);
  else if (a === "del") openConfirm(t().delTitle, `${t().delBody}\n\n${m.text}`, t().del, true, () => {
    mutate(() => { m.trashed_at = nowSecs(); }, t().deleted);
    toastUndo(t().deleted, () => mutate(() => { m.trashed_at = 0; }, t().restored));
  });
  else if (a === "restore") mutate(() => { m.trashed_at = 0; }, t().restored);
  else if (a === "forever") openConfirm(t().foreverTitle, `${t().foreverBody}\n\n${m.text}`, t().deleteForever, true, () => {
    mutate(() => { memos = memos.filter(x => x.id !== m.id); }, t().foreverDone);
  });
});
$("#list").addEventListener("change", e => {
  const box = e.target.closest("input[data-check]");
  if (!box) return;
  const card = box.closest(".memo");
  const m = card && memoById(+card.dataset.id);
  if (!m || view === "trash") { render(); return; }
  const next = toggleChecklist(m.text, +box.dataset.check);
  if (next === null) { render(); return; }
  mutate(() => { m.text = next; m.updated_at = nowSecs(); });
  const [doneN, totalN] = checklistProgress(m.text);
  setStatus(t().checkMsg(doneN, totalN));
});
$("#list").addEventListener("dblclick", e => {
  if (view === "trash" || e.target.closest("button, input, a, .tag, .tag-inline")) return;
  const card = e.target.closest(".memo");
  const m = card && memoById(+card.dataset.id);
  if (m) openEditor(m);
});
$("#tagbar").addEventListener("click", e => {
  const chip = e.target.closest("[data-tag]");
  if (!chip) return;
  const tag = chip.dataset.tag;
  activeTag = activeTag && activeTag.toLowerCase() === tag.toLowerCase() ? null : tag;
  render();
});
$("#trash-btn").onclick = () => { view = view === "trash" ? "active" : "trash"; activeTag = null; render(); };
$("#empty-trash-btn").onclick = () => {
  const n = memos.filter(m => m.trashed_at).length;
  if (!n) return;
  openConfirm(t().emptyTrashTitle, t().emptyTrashBody(n), t().emptyTrash, true, () => {
    mutate(() => { memos = memos.filter(m => !m.trashed_at); }, t().emptyTrashDone(n));
  });
};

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
function dueInputValue(memo) {
  if (!memo || !memo.due_at) return "";
  const d = new Date(memo.due_at*1000), p = n => String(n).padStart(2,"0");
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
}
function openEditor(memo) {
  openModal(memo ? t().editTitle : t().newTitle,
    `<textarea id="edit-text" spellcheck="false"></textarea>
     <div class="edit-row">
       <label>${esc(t().due)} <input type="date" id="edit-due" value="${dueInputValue(memo)}"></label>
       <button type="button" id="due-clear">${esc(t().dueClear)}</button>
       <button type="button" id="add-check">${esc(t().addCheck)}</button>
     </div>
     <div class="edit-hint">${esc(t().editHint)}</div>`,
    [[t().cancel, "", closeModal], [t().save, "primary", () => {
      const text = $("#edit-text").value.trim(); if (!text) return;
      const dueVal = $("#edit-due").value;
      const due_at = dueVal ? Math.floor(new Date(dueVal + "T00:00:00").getTime()/1000) : 0;
      closeModal();
      if (memo) mutate(() => { memo.text = text; memo.due_at = due_at; memo.updated_at = nowSecs(); }, t().saved);
      else addMemo(text, due_at);
    }]]);
  const ta = $("#edit-text"); ta.value = memo ? memo.text : ""; ta.focus();
  ta.setSelectionRange(ta.value.length, ta.value.length);
  ta.addEventListener("keydown", e => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("#modal-btns").lastChild.click();
  });
  $("#due-clear").onclick = () => { $("#edit-due").value = ""; };
  $("#add-check").onclick = () => {
    const sep = ta.value && !ta.value.endsWith("\n") ? "\n" : "";
    ta.value += sep + "- [ ] ";
    ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  };
}
function openPalette(memo) {
  const sw = COLORS.map(c =>
    `<button class="swatch${c===memo.color?" current":""}" data-c="${c}" style="background:${c}" title="${c}"></button>`).join("");
  openModal(t().colorTitle, `<div class="palette">${sw}</div>`, [[t().cancel, "", closeModal]]);
  document.querySelectorAll(".swatch").forEach(b => b.onclick = () => {
    closeModal();
    mutate(() => { memo.color = b.dataset.c; }, t().colorMsg);
  });
}

// ---- add / search (search debounced) ----
function addMemo(text, due_at = 0) {
  const avoid = (memos.find(m => !m.trashed_at) || {}).color || "";
  let color = COLORS[Math.floor(Math.random()*COLORS.length)];
  if (color === avoid) color = COLORS[(COLORS.indexOf(color)+1)%COLORS.length];
  const now = nowSecs();
  mutate(() => {
    memos.push(normalize({ id: Math.max(0, ...memos.map(m=>m.id)) + 1, text: text.trim(),
      created_at: now, pinned: false, color, updated_at: now, tags: [], due_at, trashed_at: 0 }));
  }, t().added);
}
function add() {
  const text = $("#new-text").value.trim(); if (!text) return;
  $("#new-text").value = "";
  if (view === "trash") view = "active";
  addMemo(text);
  $("#new-text").focus();
}
$("#add-btn").onclick = add;
$("#new-btn").onclick = () => openEditor(null);
$("#new-text").addEventListener("keydown", e => { if (e.key === "Enter") add(); });
let searchTimer = null;
$("#search").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(render, 120);
});

// ---- menus ----
function closeMenus() { document.querySelectorAll(".menu-pop").forEach(p=>p.classList.add("hidden")); }
const MENUS = {
  file: () => [[t().mNew, ()=>openEditor(null)],
               [t().mDataFile, async ()=>openInfo(t().dataTitle, await invoke("data_file_path"))]],
  edit: () => [[t().mFocusSearch, ()=>{ $("#search").focus(); $("#search").select(); }],
               [t().mNew, ()=>openEditor(null)]],
  tools: () => [[t().trash, ()=>{ view = view === "trash" ? "active" : "trash"; activeTag = null; render(); }],
                [t().mExport, () => openConfirm(t().exportTitle, t().exportBody(memos.length), t().exportBtn, false, async () => {
                  await flushSave();
                  $("#save-state").textContent = t().saving;
                  try { const r = await invoke("memo_export_backup"); done(t().exported(r.count, r.path)); }
                  catch (e) { const m=t().err(e); setStatus(m); toast(m); }
                })],
               [t().mImport, () => openConfirm(t().importTitle, t().importBody, t().importBtn, false, async () => {
                  await flushSave();
                  $("#save-state").textContent = t().saving;
                  try {
                    const r = await invoke("memo_import_buffloall");
                    memos = r.memos.map(normalize); sortLocal(memos); render();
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

// ---- theme / language (saved, debounced) ----
let settings = {}, settingsTimer = null;
function saveSettings() {
  clearTimeout(settingsTimer);
  settingsTimer = setTimeout(() => { invoke("save_settings", { settings }).catch(()=>{}); }, 400);
}
function applyI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = t()[el.dataset.i18n]);
  document.querySelectorAll("[data-i18n-ph]").forEach(el => el.placeholder = t()[el.dataset.i18nPh]);
  $("#lang-btn").textContent = lang === "ko" ? "English" : "한국어";
  tagbarSig = "";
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
    memos = (await invoke("memo_list")).map(normalize);
    sortLocal(memos);
  } catch (e) { setStatus(t().err(e)); }
  applyI18n();
  setStatus(t().ready);
  $("#new-text").focus();
  try {
    const mb = await invoke("memory_usage");
    if (mb) $("#version").textContent = `omastickymemo-v4 · v0.4.0 · ${mb} MB`;
  } catch {}
})();
