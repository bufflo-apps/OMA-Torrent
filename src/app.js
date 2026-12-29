"use strict";
/* OMA-Torrent v3 frontend.
   Engine (aria2c) is off by default and only starts from the button.
   List rows are keyed by gid and updated cell by cell (no full redraw
   every second), so checkboxes/hover/focus survive polling.
   Removing removes from the list only, unless the user separately
   checks "also delete files" and confirms the exact paths. */
const invoke = (cmd, args) => window.__TAURI__.core.invoke(cmd, args || {});
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const THEMES = [
  ["black", "Black"], ["dark-green", "Dark Green"], ["navy", "Navy"],
  ["dark-gray", "Dark Gray"], ["caramel", "Cafe Caramel"],
  ["light-gray", "Light Gray"], ["slate", "Slate Blue"],
  ["beige-pink", "Beige Pink"], ["lavender", "Lavender"],
  ["clean-white", "Clean White"],
];

const I18N = {
  en: {
    menuFile: "File", menuEdit: "Edit", menuTools: "Tools", menuHelp: "Help",
    theme: "Theme",
    engineOff: "Engine is off", engineOn: (v) => `Engine running (aria2 ${v})`,
    engineStarting: "Starting engine…", engineStopping: "Stopping engine…",
    engineStart: "▶ Start engine", engineStop: "■ Stop engine",
    magnetPh: "Paste a magnet link (magnet:?xt=urn:btih:…)",
    addMagnet: "＋ Add magnet", addFile: "📄 Add .torrent files…",
    addThis: "Add this", dismiss: "Dismiss",
    pendingFile: (p) => `Opened torrent file: ${p} — press Add to start it.`,
    pendingMagnet: "Magnet link filled in — press Add magnet to start it.",
    saveFolder: "Save folder", browse: "Browse…",
    downLimit: "Down limit", upLimit: "Up limit",
    applyLimits: "Apply limits", limitHint: "0 = unlimited",
    searchPh: "Search name or folder…",
    fAll: "All", fActive: "Downloading", fWaiting: "Waiting",
    fPaused: "Paused", fComplete: "Complete", fError: "Error",
    batchPause: "⏸ Pause selected", batchResume: "▶ Resume selected",
    batchRemove: "✕ Remove selected",
    notifyDone: "Notify when done",
    selCount: (n) => n ? `${n} selected` : "",
    selectAllShown: "Select all shown",
    colName: "Name", colSize: "Size", colProgress: "Progress",
    colSpeed: "Speed ↓ / ↑", colEta: "Time left", colStatus: "Status",
    stActive: "Downloading", stSeeding: "Seeding", stWaiting: "Waiting",
    stPaused: "Paused", stError: "Error", stComplete: "Complete",
    stRemoved: "Removed", fetching: "(fetching info…)",
    pause: "Pause", resume: "Resume", openFolder: "Open folder", remove: "Remove",
    detail: "Details",
    emptyOff: "The engine is off — nothing is downloading.<br>Press <b>▶ Start engine</b>, then add a magnet link or a .torrent file.",
    emptyOn: "No torrents yet.<br>Paste a magnet link above, or add a .torrent file.",
    emptyFilter: "Nothing matches this search / filter.",
    summary: (a, w, c, shown, total) =>
      `${a} active · ${w} waiting/paused · ${c} complete` +
      (shown !== total ? ` · showing ${shown} of ${total}` : ""),
    globalSpeed: (d, u) => `↓ ${d}   ↑ ${u}`,
    restored: (n) => `${n} torrent(s) restored, paused. Press Resume on the ones you want.`,
    engineStarted: "Engine started", engineStopped: "Engine stopped",
    engineDied: "The engine stopped unexpectedly. Press Start engine to try again.",
    needEngine: "Start the engine first (▶ Start engine).",
    badMagnet: "That is not a valid magnet link.",
    added: (name) => name ? `Added: ${name}` : "Torrent added",
    adding: "Adding torrent…",
    addingN: (i, n, name) => `Adding ${i}/${n}: ${name}`,
    addedN: (ok, fail) => `Added ${ok} torrent(s)` + (fail ? `, ${fail} failed/skipped` : ""),
    limitsApplied: "Speed limits applied",
    limitsSavedOff: "Limits saved — they apply when the engine starts.",
    folderChanged: "Save folder saved (applies to new torrents)",
    noDialog: "No file dialog found (install kdialog or zenity), or type the path directly.",
    aria2Missing: "aria2 is not installed. Run ./build-appimage.sh --install-deps --install, or: sudo apt install aria2",
    pickFilesTitle: (name) => `Choose files — ${name}`,
    pickFilesBody: (n, total) => `<p>${n} files, ${total} in total. Unchecked files are not downloaded.</p>`,
    pickAll: "Select all", pickNone: "Select none",
    pickSelected: (n, size) => `${n} file(s) selected · ${size}`,
    pickNeedOne: "Select at least one file.",
    addSelected: "Add with selected files", skipFile: "Skip this torrent",
    removeTitle: "Remove torrent?",
    removeBody: (name, size, dir) =>
      `<p><b>${esc(name)}</b> (${esc(size)})</p><p class="muted">Saved in: ${esc(dir)}</p>` +
      `<p>By default this only removes it from the list. Downloaded files stay on disk.</p>`,
    batchRemoveTitle: (n) => `Remove ${n} torrent(s)?`,
    batchRemoveBody: (names) =>
      `<ul>` + names.map((x) => `<li>${esc(x)}</li>`).join("") + `</ul>` +
      `<p>By default this only removes them from the list. Downloaded files stay on disk.</p>`,
    alsoDelete: "Also delete the downloaded files from disk",
    alsoDeleteHint: "You will see the exact paths and confirm once more before anything is deleted.",
    cancel: "Cancel", removeFromList: "Remove from list", continueBtn: "Continue…",
    deleteTitle: "Delete these files?",
    deleteBody: (files, folders) =>
      `<p class="warn">These files will be permanently deleted:</p><ul>` +
      files.map((f) => `<li>${esc(f)}</li>`).join("") + `</ul>` +
      (folders.length ? `<p class="muted">Empty folders left behind will also be removed: ${folders.map(esc).join(", ")}</p>` : "") +
      `<p>This cannot be undone.</p>`,
    noFiles: "No downloaded files found on disk — only the list entry will be removed.",
    deleteConfirm: "Delete files and remove",
    removedOnly: (name) => `Removed from list: ${name} (files kept)`,
    removedDeleted: (n) => `Removed. Deleted ${n} file(s) from disk.`,
    deleteFailed: (list) => `Some files could not be deleted: ${list}`,
    batchDone: (verb, ok, fail) => `${verb}: ${ok} done` + (fail ? `, ${fail} failed` : ""),
    verbPause: "Pause", verbResume: "Resume", verbRemove: "Remove",
    needSelection: "Select torrents with the checkboxes first.",
    doneTitle: "Done ✓", failedTitle: "Failed",
    completed: (name) => `Download complete: ${name}`,
    errored: (name, err) => `${name}${err ? " — " + err : ""}`,
    working: "Working…",
    dStatus: "Status", dSize: "Size", dDone: "Downloaded", dUploaded: "Uploaded",
    dRatio: "Ratio", dSpeed: "Speed ↓ / ↑", dEta: "Time left",
    dPeers: "Connections / seeders", dDir: "Save folder", dHash: "Info hash",
    dFiles: (n) => `Files (${n})`, dSelected: "selected", dNotSelected: "not selected",
    dNoFiles: "File list appears once torrent info is fetched.",
    mAddMagnet: "Add magnet link", mAddFile: "Add .torrent files…",
    mOpenSave: "Open save folder", mQuit: "Quit",
    mPaste: "Paste magnet link", mClearBox: "Clear magnet box",
    mSearch: "Search", mSelectAll: "Select all shown", mClearSel: "Clear selection",
    mEngine: "Start / stop engine", mLimits: "Apply speed limits",
    mBatchPause: "Pause selected", mBatchResume: "Resume selected",
    about: "About", howTitle: "How it works",
    aboutBody: "<p><b>OMA-Torrent</b> v0.3.0 — simple torrent downloads, OneMoreApp.</p>" +
      "<p>The engine is aria2, running only on this computer. It never starts by itself: " +
      "press <b>▶ Start engine</b> when you want it, and it shuts down when the app closes.</p>" +
      "<p>Search and status filters sit above the list; checkboxes run pause/resume/remove " +
      "on many torrents at once. Adding a multi-file .torrent lets you pick which files to " +
      "download first. Click a row's ⓘ for details and its file list.</p>" +
      "<p>Removing a torrent only removes it from the list, unless you check the delete box " +
      "and confirm the exact file paths.</p>",
    closeBtn: "Close",
    errEngineOff: "The engine is off.", errNotTorrent: "That is not a .torrent file.",
    errGeneric: (e) => `Error: ${e}`,
  },
  ko: {
    menuFile: "파일", menuEdit: "편집", menuTools: "도구", menuHelp: "도움말",
    theme: "테마",
    engineOff: "엔진 꺼짐", engineOn: (v) => `엔진 실행 중 (aria2 ${v})`,
    engineStarting: "엔진 시작 중…", engineStopping: "엔진 중지 중…",
    engineStart: "▶ 엔진 시작", engineStop: "■ 엔진 중지",
    magnetPh: "마그넷 링크를 붙여넣으세요 (magnet:?xt=urn:btih:…)",
    addMagnet: "＋ 마그넷 추가", addFile: "📄 .torrent 파일 추가…",
    addThis: "추가하기", dismiss: "닫기",
    pendingFile: (p) => `열린 토렌트 파일: ${p} — 추가하기를 눌러야 시작됩니다.`,
    pendingMagnet: "마그넷 링크를 채워 넣었습니다 — 마그넷 추가를 눌러야 시작됩니다.",
    saveFolder: "저장 폴더", browse: "찾기…",
    downLimit: "다운 제한", upLimit: "업 제한",
    applyLimits: "제한 적용", limitHint: "0 = 제한 없음",
    searchPh: "이름이나 폴더 검색…",
    fAll: "전체", fActive: "다운로드 중", fWaiting: "대기",
    fPaused: "일시정지", fComplete: "완료", fError: "오류",
    batchPause: "⏸ 선택 일시정지", batchResume: "▶ 선택 재개",
    batchRemove: "✕ 선택 제거",
    notifyDone: "완료 시 알림",
    selCount: (n) => n ? `${n}개 선택` : "",
    selectAllShown: "보이는 것 모두 선택",
    colName: "이름", colSize: "크기", colProgress: "진행율",
    colSpeed: "속도 ↓ / ↑", colEta: "남은 시간", colStatus: "상태",
    stActive: "다운로드 중", stSeeding: "시딩 중", stWaiting: "대기",
    stPaused: "일시정지", stError: "오류", stComplete: "완료",
    stRemoved: "제거됨", fetching: "(정보 가져오는 중…)",
    pause: "일시정지", resume: "재개", openFolder: "폴더 열기", remove: "제거",
    detail: "상세",
    emptyOff: "엔진이 꺼져 있어 아무것도 받지 않습니다.<br><b>▶ 엔진 시작</b>을 누른 뒤 마그넷 링크나 .torrent 파일을 추가하세요.",
    emptyOn: "아직 토렌트가 없습니다.<br>위에 마그넷 링크를 붙여넣거나 .torrent 파일을 추가하세요.",
    emptyFilter: "검색/필터에 맞는 토렌트가 없습니다.",
    summary: (a, w, c, shown, total) =>
      `진행 ${a} · 대기/정지 ${w} · 완료 ${c}` +
      (shown !== total ? ` · 전체 ${total}개 중 ${shown}개 표시` : ""),
    globalSpeed: (d, u) => `↓ ${d}   ↑ ${u}`,
    restored: (n) => `토렌트 ${n}개를 복원했습니다(일시정지 상태). 원하는 것만 재개를 누르세요.`,
    engineStarted: "엔진 시작됨", engineStopped: "엔진 중지됨",
    engineDied: "엔진이 예기치 않게 멈췄습니다. 엔진 시작을 눌러 다시 시도하세요.",
    needEngine: "먼저 엔진을 시작하세요 (▶ 엔진 시작).",
    badMagnet: "올바른 마그넷 링크가 아닙니다.",
    added: (name) => name ? `추가됨: ${name}` : "토렌트 추가됨",
    adding: "토렌트 추가 중…",
    addingN: (i, n, name) => `추가 중 ${i}/${n}: ${name}`,
    addedN: (ok, fail) => `토렌트 ${ok}개 추가됨` + (fail ? `, ${fail}개 실패/건너뜀` : ""),
    limitsApplied: "속도 제한 적용됨",
    limitsSavedOff: "제한을 저장했습니다 — 엔진 시작 때 적용됩니다.",
    folderChanged: "저장 폴더 저장됨 (새 토렌트부터 적용)",
    noDialog: "파일 선택창이 없습니다 (kdialog 또는 zenity 설치), 경로를 직접 입력해도 됩니다.",
    aria2Missing: "aria2가 설치되어 있지 않습니다. ./build-appimage.sh --install-deps --install 을 실행하거나: sudo apt install aria2",
    pickFilesTitle: (name) => `파일 선택 — ${name}`,
    pickFilesBody: (n, total) => `<p>파일 ${n}개, 전체 ${total}. 체크를 푼 파일은 받지 않습니다.</p>`,
    pickAll: "모두 선택", pickNone: "모두 해제",
    pickSelected: (n, size) => `${n}개 파일 선택 · ${size}`,
    pickNeedOne: "파일을 하나 이상 선택하세요.",
    addSelected: "선택한 파일로 추가", skipFile: "이 토렌트 건너뛰기",
    removeTitle: "토렌트를 제거할까요?",
    removeBody: (name, size, dir) =>
      `<p><b>${esc(name)}</b> (${esc(size)})</p><p class="muted">저장 위치: ${esc(dir)}</p>` +
      `<p>기본은 목록에서만 제거합니다. 받은 파일은 디스크에 그대로 남습니다.</p>`,
    batchRemoveTitle: (n) => `토렌트 ${n}개를 제거할까요?`,
    batchRemoveBody: (names) =>
      `<ul>` + names.map((x) => `<li>${esc(x)}</li>`).join("") + `</ul>` +
      `<p>기본은 목록에서만 제거합니다. 받은 파일은 디스크에 그대로 남습니다.</p>`,
    alsoDelete: "받은 파일도 디스크에서 삭제",
    alsoDeleteHint: "삭제 전에 정확한 경로를 보여주고 한 번 더 확인받습니다.",
    cancel: "취소", removeFromList: "목록에서 제거", continueBtn: "계속…",
    deleteTitle: "이 파일들을 삭제할까요?",
    deleteBody: (files, folders) =>
      `<p class="warn">아래 파일이 영구 삭제됩니다:</p><ul>` +
      files.map((f) => `<li>${esc(f)}</li>`).join("") + `</ul>` +
      (folders.length ? `<p class="muted">비게 되는 폴더도 함께 제거합니다: ${folders.map(esc).join(", ")}</p>` : "") +
      `<p>되돌릴 수 없습니다.</p>`,
    noFiles: "디스크에서 받은 파일을 찾지 못했습니다 — 목록에서만 제거합니다.",
    deleteConfirm: "파일 삭제하고 제거",
    removedOnly: (name) => `목록에서 제거됨: ${name} (파일 유지)`,
    removedDeleted: (n) => `제거 완료. 파일 ${n}개를 디스크에서 삭제했습니다.`,
    deleteFailed: (list) => `일부 파일을 삭제하지 못했습니다: ${list}`,
    batchDone: (verb, ok, fail) => `${verb}: ${ok}개 완료` + (fail ? `, ${fail}개 실패` : ""),
    verbPause: "일시정지", verbResume: "재개", verbRemove: "제거",
    needSelection: "먼저 체크박스로 토렌트를 선택하세요.",
    doneTitle: "완료 ✓", failedTitle: "실패",
    completed: (name) => `다운로드 완료: ${name}`,
    errored: (name, err) => `${name}${err ? " — " + err : ""}`,
    working: "작업 중…",
    dStatus: "상태", dSize: "크기", dDone: "받은 양", dUploaded: "올린 양",
    dRatio: "비율", dSpeed: "속도 ↓ / ↑", dEta: "남은 시간",
    dPeers: "연결 / 시더", dDir: "저장 폴더", dHash: "인포 해시",
    dFiles: (n) => `파일 (${n})`, dSelected: "선택됨", dNotSelected: "선택 안 됨",
    dNoFiles: "토렌트 정보를 가져오면 파일 목록이 나옵니다.",
    mAddMagnet: "마그넷 링크 추가", mAddFile: ".torrent 파일 추가…",
    mOpenSave: "저장 폴더 열기", mQuit: "종료",
    mPaste: "마그넷 링크 붙여넣기", mClearBox: "마그넷 칸 비우기",
    mSearch: "검색", mSelectAll: "보이는 것 모두 선택", mClearSel: "선택 해제",
    mEngine: "엔진 시작 / 중지", mLimits: "속도 제한 적용",
    mBatchPause: "선택 일시정지", mBatchResume: "선택 재개",
    about: "정보", howTitle: "동작 방식",
    aboutBody: "<p><b>OMA-Torrent</b> v0.3.0 — 간단한 토렌트 다운로드, OneMoreApp.</p>" +
      "<p>엔진은 aria2이며 이 컴퓨터 안에서만 동작합니다. 스스로 시작하지 않습니다: " +
      "<b>▶ 엔진 시작</b>을 눌러야 켜지고, 앱을 닫으면 함께 종료됩니다.</p>" +
      "<p>목록 위에서 검색·상태 필터를 쓰고, 체크박스로 여러 토렌트를 한 번에 " +
      "일시정지/재개/제거합니다. 파일이 여러 개인 .torrent는 추가 전에 받을 파일을 " +
      "고를 수 있습니다. 줄의 ⓘ를 누르면 상세와 파일 목록이 나옵니다.</p>" +
      "<p>토렌트 제거는 기본적으로 목록에서만 지웁니다. 파일까지 지우려면 삭제 칸을 체크하고 " +
      "정확한 경로를 확인해야 합니다.</p>",
    closeBtn: "닫기",
    errEngineOff: "엔진이 꺼져 있습니다.", errNotTorrent: ".torrent 파일이 아닙니다.",
    errGeneric: (e) => `오류: ${e}`,
  },
};

let settings = { theme: "caramel", lang: "en", downloadDir: "~/Downloads",
  downLimitKb: 0, upLimitKb: 0, notifyDone: true };
let engineRunning = false;
let engineBusy = false;
let engineVersion = "";
let items = [];
let prevState = new Map();   // gid -> {status, finished}
let notified = new Set();    // gids already completion/error-notified
let firstList = true;
let pendingFile = null;
let query = "";
let filter = "all";
const selected = new Set();
let detailGid = null;
let pollBusy = false;

const t = (key, ...a) => {
  const v = (I18N[settings.lang] || I18N.en)[key] ?? I18N.en[key] ?? key;
  return typeof v === "function" ? v(...a) : v;
};

function fmtBytes(n) {
  const u = ["B", "KB", "MB", "GB", "TB", "PB"];
  let v = Number(n) || 0, i = 0;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return i === 0 ? `${v} B` : `${v >= 100 ? v.toFixed(0) : v.toFixed(1)} ${u[i]}`;
}
const fmtSpeed = (n) => fmtBytes(n) + "/s";
function fmtEta(s) {
  if (s == null) return "—";
  s = Number(s);
  if (s < 60) return s + "s";
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
}
const isFinished = (item) =>
  item.status === "complete" ||
  (item.status === "active" && item.total > 0 && item.percentX10 >= 1000);

function errText(e) {
  const s = String(e);
  if (s === "aria2-missing") return t("aria2Missing");
  if (s === "engine-off") return t("errEngineOff");
  if (s === "bad-magnet") return t("badMagnet");
  if (s === "not-torrent-file") return t("errNotTorrent");
  if (s === "no-dialog") return t("noDialog");
  return t("errGeneric", s);
}

/* ---------- toast + common progress status card ---------- */
let toastTimer = null;
function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 3200);
}
let cardTimer = null;
function card(title, body, pct, state) {
  const wrap = $("progress-wrap");
  wrap.className = state || "";
  $("progress-title").textContent = title;
  $("progress-text").textContent = body || "";
  const fill = $("progress-fill");
  if (pct == null) { fill.className = "indet"; fill.style.width = ""; }
  else { fill.className = ""; fill.style.width = Math.min(100, Math.max(0, pct)) + "%"; }
  $("progress-close").classList.toggle("hidden", state !== "error");
  clearTimeout(cardTimer);
  if (state === "done") cardTimer = setTimeout(() => wrap.classList.add("hidden"), 4500);
}
function cardDone(body) { card(t("doneTitle"), body, 100, "done"); }
function cardError(body) { card(t("failedTitle"), body, 100, "error"); }
$("progress-close").onclick = () => $("progress-wrap").classList.add("hidden");

function notify(title, body) {
  if (settings.notifyDone === false) return;
  invoke("notify_desktop", { title, body }).catch(() => {});
}

/* ---------- modal ---------- */
function modal(title, bodyHtml, buttons) {
  $("modal-title").textContent = title;
  $("modal-body").innerHTML = bodyHtml;
  const box = $("modal-btns");
  box.innerHTML = "";
  for (const b of buttons) {
    const btn = document.createElement("button");
    btn.textContent = b.label;
    if (b.cls) btn.className = b.cls;
    btn.onclick = () => { if (!b.keepOpen) closeModal(); if (b.onClick) b.onClick(); };
    box.appendChild(btn);
  }
  $("modal").classList.remove("hidden");
}
function closeModal() { $("modal").classList.add("hidden"); }
$("modal").addEventListener("click", (e) => { if (e.target === $("modal")) closeModal(); });

/* ---------- settings / theme / language ---------- */
function saveSettings() { invoke("save_settings", { settings }).catch(() => {}); }
function applyTheme() {
  document.documentElement.dataset.theme = settings.theme;
  $("theme-sel").value = settings.theme;
}
function applyLang() {
  document.documentElement.lang = settings.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPh);
  });
  $("lang-btn").textContent = settings.lang === "ko" ? "English" : "한국어";
  $("select-all").title = t("selectAllShown");
  renderEngine();
  renderList(true);
  buildMenus();
}
$("theme-sel").innerHTML = THEMES.map(([v, label]) =>
  `<option value="${v}">${label}</option>`).join("");
$("theme-sel").onchange = (e) => { settings.theme = e.target.value; applyTheme(); saveSettings(); };
$("lang-btn").onclick = () => {
  settings.lang = settings.lang === "ko" ? "en" : "ko";
  applyLang(); saveSettings();
};
$("notify-done").onchange = (e) => {
  settings.notifyDone = e.target.checked;
  saveSettings();
};

/* ---------- menus ---------- */
const MENUS = {
  file: () => [
    { label: t("mAddMagnet"), fn: () => $("magnet").focus() },
    { label: t("mAddFile"), fn: addFileFlow },
    { label: t("mOpenSave"), fn: () => invoke("open_folder", { path: settings.downloadDir }).catch((e) => toast(errText(e))) },
    { sep: true },
    { label: t("mQuit"), fn: () => window.__TAURI__.window.getCurrentWindow().close() },
  ],
  edit: () => [
    { label: t("mPaste"), fn: async () => {
        try { $("magnet").value = (await navigator.clipboard.readText()).trim(); }
        catch { $("magnet").focus(); }
        $("magnet").focus();
      } },
    { label: t("mClearBox"), fn: () => { $("magnet").value = ""; $("magnet").focus(); } },
    { sep: true },
    { label: t("mSearch"), fn: () => $("search").focus() },
    { label: t("mSelectAll"), fn: selectAllShown },
    { label: t("mClearSel"), fn: () => { selected.clear(); renderList(); } },
  ],
  tools: () => [
    { label: t("mEngine"), fn: toggleEngine },
    { label: t("mLimits"), fn: applyLimits },
    { sep: true },
    { label: t("mBatchPause"), fn: () => batchFlow("pause") },
    { label: t("mBatchResume"), fn: () => batchFlow("resume") },
  ],
  help: () => [
    { label: t("howTitle"), fn: () => modal(t("howTitle"), t("aboutBody"),
        [{ label: t("closeBtn"), cls: "primary" }]) },
    { label: t("about"), fn: () => modal(t("about"), t("aboutBody"),
        [{ label: t("closeBtn"), cls: "primary" }]) },
  ],
};
function buildMenus() {
  document.querySelectorAll(".menu").forEach((menu) => {
    const pop = menu.querySelector(".menu-pop");
    pop.innerHTML = "";
    for (const item of MENUS[menu.dataset.menu]()) {
      if (item.sep) { const d = document.createElement("div"); d.className = "sep"; pop.appendChild(d); continue; }
      const b = document.createElement("button");
      b.textContent = item.label;
      b.onclick = () => { pop.classList.add("hidden"); item.fn(); };
      pop.appendChild(b);
    }
    menu.querySelector(".menu-btn").onclick = (e) => {
      e.stopPropagation();
      const was = pop.classList.contains("hidden");
      document.querySelectorAll(".menu-pop").forEach((p) => p.classList.add("hidden"));
      if (was) pop.classList.remove("hidden");
    };
  });
}
document.addEventListener("click", () =>
  document.querySelectorAll(".menu-pop").forEach((p) => p.classList.add("hidden")));

/* ---------- engine ---------- */
function renderEngine() {
  const dot = $("engine-dot"), btn = $("engine-btn");
  dot.className = "dot" + (engineBusy ? " busy" : engineRunning ? " on" : " off");
  btn.textContent = engineRunning ? t("engineStop") : t("engineStart");
  btn.disabled = engineBusy;
  btn.className = engineRunning ? "danger" : "primary";
  $("engine-text").textContent = engineBusy
    ? (engineRunning ? t("engineStopping") : t("engineStarting"))
    : engineRunning ? t("engineOn", engineVersion) : t("engineOff");
  if (!engineRunning) $("global-speed").textContent = "";
}
async function toggleEngine() {
  if (engineBusy) return;
  engineBusy = true; renderEngine();
  try {
    if (engineRunning) {
      card(t("working"), t("engineStopping"), null, "");
      await invoke("engine_stop");
      engineRunning = false; engineVersion = "";
      items = []; prevState.clear(); notified.clear(); selected.clear();
      firstList = true; closeDetail();
      cardDone(t("engineStopped"));
    } else {
      card(t("working"), t("engineStarting"), null, "");
      const r = await invoke("engine_start", {
        downloadDir: settings.downloadDir,
        downLimitKb: Number(settings.downLimitKb) || 0,
        upLimitKb: Number(settings.upLimitKb) || 0,
      });
      engineRunning = true; engineVersion = r.version || ""; firstList = true;
      cardDone(t("engineStarted") + (r.restored ? " — " + t("restored", r.restored) : ""));
      await poll();
    }
  } catch (e) {
    cardError(errText(e));
  } finally {
    engineBusy = false; renderEngine(); renderList();
  }
}
$("engine-btn").onclick = toggleEngine;

function needEngine() {
  if (engineRunning) return false;
  toast(t("needEngine"));
  $("engine-btn").focus();
  return true;
}

/* ---------- add ---------- */
async function addMagnet() {
  const magnet = $("magnet").value.trim();
  if (!magnet) { $("magnet").focus(); return; }
  if (!magnet.startsWith("magnet:?")) { toast(t("badMagnet")); return; }
  if (needEngine()) return;
  card(t("working"), t("adding"), null, "");
  try {
    const r = await invoke("add_magnet", { magnet, dir: settings.downloadDir });
    $("magnet").value = "";
    cardDone(t("added", r.name));
    await poll();
  } catch (e) { cardError(errText(e)); }
}
$("add-magnet-btn").onclick = addMagnet;
$("magnet").addEventListener("keydown", (e) => { if (e.key === "Enter") addMagnet(); });

/* File selection before adding a multi-file .torrent.
   Resolves to a select-file string, "" for all files, or null to skip. */
function chooseFiles(meta) {
  return new Promise((resolve) => {
    const rows = meta.files.map((f) =>
      `<label class="file-pick"><input type="checkbox" class="pick-file" value="${f.index}" checked>
         <span class="fp-path" title="${esc(f.path)}">${esc(f.path)}</span>
         <span class="muted">${fmtBytes(f.length)}</span></label>`).join("");
    modal(t("pickFilesTitle", meta.name || ""),
      t("pickFilesBody", meta.files.length, fmtBytes(meta.total)) +
      `<div class="pick-tools">
         <button id="pick-all" type="button">${t("pickAll")}</button>
         <button id="pick-none" type="button">${t("pickNone")}</button>
         <span id="pick-sum" class="muted"></span></div>
       <div class="pick-list">${rows}</div>`,
      [
        { label: t("skipFile"), onClick: () => resolve(null) },
        { label: t("addSelected"), cls: "primary", keepOpen: true, onClick: () => {
            const chosen = [...document.querySelectorAll(".pick-file:checked")]
              .map((c) => Number(c.value));
            if (!chosen.length) { toast(t("pickNeedOne")); return; }
            closeModal();
            resolve(chosen.length === meta.files.length ? "" : chosen.join(","));
          } },
      ]);
    const update = () => {
      const chosen = [...document.querySelectorAll(".pick-file:checked")];
      const size = chosen.reduce((sum, c) =>
        sum + (meta.files.find((f) => f.index === Number(c.value))?.length || 0), 0);
      $("pick-sum").textContent = t("pickSelected", chosen.length, fmtBytes(size));
    };
    document.querySelectorAll(".pick-file").forEach((c) => c.onchange = update);
    $("pick-all").onclick = () => {
      document.querySelectorAll(".pick-file").forEach((c) => c.checked = true); update();
    };
    $("pick-none").onclick = () => {
      document.querySelectorAll(".pick-file").forEach((c) => c.checked = false); update();
    };
    update();
  });
}

async function addTorrentPath(path) {
  if (needEngine()) return false;
  let selectedFiles = "";
  try {
    const meta = await invoke("inspect_torrent_file", { path });
    if (meta && meta.files && meta.files.length > 1) {
      const choice = await chooseFiles(meta);
      if (choice === null) return false; // skipped by user
      selectedFiles = choice;
    }
  } catch { /* unreadable metainfo: let aria2 judge it on add */ }
  card(t("working"), t("adding"), null, "");
  try {
    await invoke("add_torrent_file", {
      path, dir: settings.downloadDir,
      selected: selectedFiles || null,
    });
    cardDone(t("added", path.split("/").pop()));
    await poll();
    return true;
  } catch (e) { cardError(errText(e)); return false; }
}

async function addFileFlow() {
  if (needEngine()) return;
  let paths;
  try {
    paths = await invoke("pick_torrent_files");
  } catch (e) { toast(errText(e)); return; }
  if (!paths || !paths.length) return;
  if (paths.length === 1) { await addTorrentPath(paths[0]); return; }
  let ok = 0, fail = 0;
  for (let i = 0; i < paths.length; i++) {
    card(t("working"), t("addingN", i + 1, paths.length, paths[i].split("/").pop()),
      Math.round((i / paths.length) * 100), "");
    if (await addTorrentPath(paths[i])) ok++; else fail++;
  }
  cardDone(t("addedN", ok, fail));
  await poll();
}
$("add-file-btn").onclick = addFileFlow;

$("pending-add").onclick = async () => {
  if (pendingFile && await addTorrentPath(pendingFile)) {
    pendingFile = null;
    $("pendingbar").classList.add("hidden");
  }
};
$("pending-dismiss").onclick = () => {
  pendingFile = null;
  $("pendingbar").classList.add("hidden");
};

/* ---------- save folder + limits ---------- */
$("save-dir").addEventListener("change", (e) => {
  settings.downloadDir = e.target.value.trim() || "~/Downloads";
  e.target.value = settings.downloadDir;
  saveSettings(); toast(t("folderChanged"));
});
$("browse-btn").onclick = async () => {
  try {
    const picked = await invoke("pick_folder", { start: settings.downloadDir });
    if (picked) {
      settings.downloadDir = picked;
      $("save-dir").value = picked;
      saveSettings(); toast(t("folderChanged"));
    }
  } catch (e) { toast(errText(e)); }
};
async function applyLimits() {
  settings.downLimitKb = Math.max(0, Number($("down-limit").value) || 0);
  settings.upLimitKb = Math.max(0, Number($("up-limit").value) || 0);
  $("down-limit").value = settings.downLimitKb;
  $("up-limit").value = settings.upLimitKb;
  saveSettings();
  if (!engineRunning) { toast(t("limitsSavedOff")); return; }
  try {
    await invoke("set_limits", {
      downLimitKb: settings.downLimitKb, upLimitKb: settings.upLimitKb,
    });
    toast(t("limitsApplied"));
  } catch (e) { cardError(errText(e)); }
}
$("limits-btn").onclick = applyLimits;

/* ---------- search / filter / selection ---------- */
$("search").addEventListener("input", (e) => { query = e.target.value; renderList(); });
document.querySelectorAll("#filter-chips .chip").forEach((chip) => {
  chip.onclick = () => { filter = chip.dataset.filter; renderList(); };
});
function matches(item) {
  const byFilter =
    filter === "all" ? true :
    filter === "complete" ? isFinished(item) :
    item.status === filter;
  if (!byFilter) return false;
  const q = query.trim().toLowerCase();
  return !q ||
    (item.name || "").toLowerCase().includes(q) ||
    (item.dir || "").toLowerCase().includes(q) ||
    item.status.includes(q);
}
function shownItems() { return items.filter(matches); }
function selectAllShown() {
  for (const item of shownItems()) selected.add(item.gid);
  renderList();
}
$("select-all").onchange = (e) => {
  if (e.target.checked) selectAllShown();
  else { for (const item of shownItems()) selected.delete(item.gid); renderList(); }
};

/* ---------- list: keyed rows, cell-level updates ---------- */
function statusBadge(item) {
  const pct = item.percentX10 / 10;
  if (item.status === "active" && pct >= 100) return ["complete", t("stSeeding")];
  const map = {
    active: ["active", t("stActive")], waiting: ["", t("stWaiting")],
    paused: ["", t("stPaused")], error: ["error", t("stError")],
    complete: ["complete", t("stComplete")], removed: ["", t("stRemoved")],
  };
  return map[item.status] || ["", item.status];
}

const rowEls = new Map(); // gid -> {root, cells...}
function setText(el, text) {
  if (el._last !== text) { el._last = text; el.textContent = text; }
}
function makeRow(gid) {
  const root = document.createElement("div");
  root.className = "row item";
  root.dataset.gid = gid;
  root.innerHTML =
    `<span><input type="checkbox" class="row-check"></span>
     <span class="tname"><span class="tname-main"></span><span class="terr hidden"></span></span>
     <span class="tsize"></span>
     <span><span class="pbar"><span class="pfill"></span></span>
       <span class="pct"></span></span>
     <span class="tspeed"></span>
     <span class="teta"></span>
     <span><span class="badge"></span></span>
     <span class="actions"></span>`;
  const cells = {
    root,
    check: root.querySelector(".row-check"),
    name: root.querySelector(".tname"),
    nameMain: root.querySelector(".tname-main"),
    err: root.querySelector(".terr"),
    size: root.querySelector(".tsize"),
    fill: root.querySelector(".pfill"),
    pct: root.querySelector(".pct"),
    speed: root.querySelector(".tspeed"),
    eta: root.querySelector(".teta"),
    badge: root.querySelector(".badge"),
    actions: root.querySelector(".actions"),
    actSig: "",
  };
  cells.check.onchange = () => {
    if (cells.check.checked) selected.add(gid); else selected.delete(gid);
    renderSelection();
  };
  root.addEventListener("dblclick", () => openDetail(gid));
  return cells;
}
function updateRow(cells, item, force) {
  const pct = item.percentX10 / 10;
  const [cls, label] = statusBadge(item);
  const name = item.name || t("fetching");
  if (cells.check.checked !== selected.has(item.gid))
    cells.check.checked = selected.has(item.gid);
  setText(cells.nameMain, name);
  if (cells.name.title !== name) cells.name.title = name;
  const err = item.status === "error" && item.error ? item.error : "";
  setText(cells.err, err);
  cells.err.classList.toggle("hidden", !err);
  setText(cells.size, item.total ? fmtBytes(item.total) : "—");
  const width = pct + "%";
  if (cells.fill.style.width !== width) cells.fill.style.width = width;
  cells.fill.classList.toggle("done", pct >= 100);
  setText(cells.pct,
    item.total ? pct.toFixed(1) + "% · " + fmtBytes(item.completed) : "—");
  setText(cells.speed, `↓ ${fmtSpeed(item.downSpeed)}\n↑ ${fmtSpeed(item.upSpeed)}`);
  setText(cells.eta, fmtEta(item.etaSecs));
  setText(cells.badge, label);
  const badgeCls = "badge " + cls;
  if (cells.badge.className !== badgeCls) cells.badge.className = badgeCls;
  cells.root.classList.toggle("is-detail", detailGid === item.gid);
  // Action buttons only rebuilt when availability or language changes.
  const canPause = item.status === "active" || item.status === "waiting";
  const canResume = item.status === "paused";
  const sig = `${canPause}|${canResume}|${settings.lang}`;
  if (force || cells.actSig !== sig) {
    cells.actSig = sig;
    cells.actions.innerHTML =
      (canPause ? `<button data-act="pause" title="${t("pause")}">⏸</button>` : "") +
      (canResume ? `<button data-act="resume" title="${t("resume")}">▶</button>` : "") +
      `<button data-act="detail" title="${t("detail")}">ⓘ</button>` +
      `<button data-act="folder" title="${t("openFolder")}">📁</button>` +
      `<button data-act="remove" class="danger" title="${t("remove")}">✕</button>`;
    cells.actions.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.onclick = () => rowAction(item.gid, btn.dataset.act);
    });
  }
}
function renderSelection() {
  $("sel-count").textContent = t("selCount", selected.size);
  const shown = shownItems();
  const selShown = shown.filter((i) => selected.has(i.gid)).length;
  const all = $("select-all");
  all.checked = shown.length > 0 && selShown === shown.length;
  all.indeterminate = selShown > 0 && selShown < shown.length;
  for (const id of ["batch-pause", "batch-resume", "batch-remove"])
    $(id).disabled = selected.size === 0;
}
function renderChips() {
  const counts = {
    all: items.length,
    active: items.filter((i) => i.status === "active").length,
    waiting: items.filter((i) => i.status === "waiting").length,
    paused: items.filter((i) => i.status === "paused").length,
    complete: items.filter(isFinished).length,
    error: items.filter((i) => i.status === "error").length,
  };
  const labels = { all: "fAll", active: "fActive", waiting: "fWaiting",
    paused: "fPaused", complete: "fComplete", error: "fError" };
  document.querySelectorAll("#filter-chips .chip").forEach((chip) => {
    const key = chip.dataset.filter;
    setText(chip, `${t(labels[key])} ${counts[key]}`);
    chip.classList.toggle("on", filter === key);
  });
}
function renderList(force) {
  const shown = shownItems();
  const rows = $("rows");
  const keep = new Set(shown.map((i) => i.gid));
  for (const [gid, cells] of rowEls) {
    if (!keep.has(gid)) { cells.root.remove(); rowEls.delete(gid); }
  }
  for (const item of shown) {
    let cells = rowEls.get(item.gid);
    if (!cells) { cells = makeRow(item.gid); rowEls.set(item.gid, cells); }
    updateRow(cells, item, force);
    rows.appendChild(cells.root); // moves node: keeps order, keeps state
  }
  const empty = $("empty");
  if (shown.length === 0) {
    empty.innerHTML = items.length ? t("emptyFilter")
      : engineRunning ? t("emptyOn") : t("emptyOff");
    empty.classList.remove("hidden");
  } else empty.classList.add("hidden");

  const active = items.filter((i) => i.status === "active").length;
  const waiting = items.filter((i) => i.status === "waiting" || i.status === "paused").length;
  const complete = items.filter(isFinished).length;
  $("summary").textContent = engineRunning
    ? t("summary", active, waiting, complete, shown.length, items.length) : "";
  renderChips();
  renderSelection();
}

async function rowAction(gid, act) {
  const item = items.find((i) => i.gid === gid);
  try {
    if (act === "pause") { await invoke("pause_torrent", { gid }); await poll(); }
    else if (act === "resume") { await invoke("resume_torrent", { gid }); await poll(); }
    else if (act === "detail") { await openDetail(gid); }
    else if (act === "folder") {
      await invoke("open_folder", { path: item ? item.dir : settings.downloadDir });
    } else if (act === "remove") {
      await removeFlow(gid, item);
    }
  } catch (e) { cardError(errText(e)); }
}

/* ---------- detail panel ---------- */
function closeDetail() {
  detailGid = null;
  $("detail").classList.add("hidden");
  renderList();
}
$("detail-close").onclick = closeDetail;
$("detail-folder").onclick = () => {
  const item = items.find((i) => i.gid === detailGid);
  invoke("open_folder", { path: item ? item.dir : settings.downloadDir })
    .catch((e) => toast(errText(e)));
};
async function openDetail(gid) {
  if (needEngine()) return;
  detailGid = gid;
  await refreshDetail();
  renderList();
}
async function refreshDetail() {
  if (!detailGid || !engineRunning) return;
  let d;
  try {
    d = await invoke("torrent_detail", { gid: detailGid });
  } catch {
    closeDetail();
    return;
  }
  const [, label] = statusBadge(d);
  const ratio = d.completed > 0 ? (d.uploaded / d.completed).toFixed(2) : "—";
  $("detail-title").textContent = d.name || t("fetching");
  const fields = [
    [t("dStatus"), label + ` · ${(d.percentX10 / 10).toFixed(1)}%`],
    [t("dSize"), d.total ? fmtBytes(d.total) : "—"],
    [t("dDone"), fmtBytes(d.completed)],
    [t("dUploaded"), fmtBytes(d.uploaded)],
    [t("dRatio"), ratio],
    [t("dSpeed"), `↓ ${fmtSpeed(d.downSpeed)}  ↑ ${fmtSpeed(d.upSpeed)}`],
    [t("dEta"), fmtEta(d.etaSecs)],
    [t("dPeers"), `${d.connections} / ${d.seeders}`],
    [t("dDir"), d.dir || "—"],
    [t("dHash"), d.infoHash || "—"],
  ];
  if (d.error) fields.push([t("fError"), d.error]);
  $("detail-grid").innerHTML = fields.map(([k, v]) =>
    `<div class="d-field"><span class="muted">${esc(k)}</span><span title="${esc(v)}">${esc(v)}</span></div>`
  ).join("");
  const filesEl = $("detail-files");
  const scroll = filesEl.scrollTop;
  if (!d.files || !d.files.length) {
    filesEl.innerHTML = `<p class="muted">${t("dNoFiles")}</p>`;
  } else {
    filesEl.innerHTML =
      `<div class="d-files-head">${t("dFiles", d.files.length)}</div>` +
      d.files.map((f) => {
        const pct = f.length ? Math.min(100, (f.completed / f.length) * 100) : 0;
        const rel = f.path.startsWith((d.dir || "") + "/")
          ? f.path.slice((d.dir || "").length + 1) : f.path;
        return `<div class="d-file${f.selected ? "" : " unselected"}">
          <span class="fp-path" title="${esc(f.path)}">${esc(rel)}</span>
          <span class="muted">${fmtBytes(f.length)}</span>
          <span class="muted">${pct.toFixed(0)}%</span>
          <span class="muted">${f.selected ? t("dSelected") : t("dNotSelected")}</span>
        </div>`;
      }).join("");
    filesEl.scrollTop = scroll;
  }
  $("detail").classList.remove("hidden");
}

/* ---------- remove (single + batch): preview, then confirm ---------- */
async function removeFlow(gid, item) {
  let preview;
  try {
    preview = await invoke("remove_preview", { gid });
  } catch (e) { cardError(errText(e)); return; }
  const name = preview.name || (item && item.name) || t("fetching");
  modal(t("removeTitle"),
    t("removeBody", name, preview.total ? fmtBytes(preview.total) : "—", preview.dir) +
    `<label class="check"><input type="checkbox" id="also-delete">
       <span><b>${t("alsoDelete")}</b><br><span class="muted">${t("alsoDeleteHint")}</span></span></label>`,
    [
      { label: t("cancel") },
      { label: t("removeFromList"), cls: "primary", keepOpen: true, onClick: async () => {
          const alsoDelete = $("also-delete") && $("also-delete").checked;
          if (!alsoDelete) {
            closeModal();
            await doRemove(gid, false, name);
          } else if (preview.files.length === 0) {
            modal(t("deleteTitle"), `<p>${t("noFiles")}</p>`, [
              { label: t("cancel") },
              { label: t("removeFromList"), cls: "primary",
                onClick: () => doRemove(gid, false, name) },
            ]);
          } else {
            modal(t("deleteTitle"), t("deleteBody", preview.files, preview.folders), [
              { label: t("cancel") },
              { label: t("deleteConfirm"), cls: "danger-solid",
                onClick: () => doRemove(gid, true, name) },
            ]);
          }
        } },
    ]);
}
async function doRemove(gid, deleteFiles, name) {
  card(t("working"), name, null, "");
  try {
    const r = await invoke("remove_torrent", { gid, deleteFiles });
    selected.delete(gid);
    if (detailGid === gid) closeDetail();
    if (deleteFiles) {
      cardDone(t("removedDeleted", r.deleted.length));
      if (r.failed && r.failed.length) cardError(t("deleteFailed", r.failed.join(", ")));
    } else {
      cardDone(t("removedOnly", name));
    }
    prevState.delete(gid); notified.delete(gid);
    await poll();
  } catch (e) { cardError(errText(e)); }
}

async function batchFlow(action) {
  if (needEngine()) return;
  const gids = [...selected].filter((gid) => items.some((i) => i.gid === gid));
  if (!gids.length) { toast(t("needSelection")); return; }
  if (action === "remove") { await batchRemoveFlow(gids); return; }
  const verb = action === "pause" ? t("verbPause") : t("verbResume");
  card(t("working"), `${verb} · ${gids.length}`, null, "");
  try {
    const r = await invoke("batch_action", { gids, action });
    const fail = (r.failed || []).length;
    if (fail) cardError(t("batchDone", verb, r.ok, fail));
    else cardDone(t("batchDone", verb, r.ok, 0));
    await poll();
  } catch (e) { cardError(errText(e)); }
}
async function batchRemoveFlow(gids) {
  let preview;
  try {
    preview = await invoke("batch_remove_preview", { gids });
  } catch (e) { cardError(errText(e)); return; }
  modal(t("batchRemoveTitle", gids.length),
    t("batchRemoveBody", preview.names) +
    `<label class="check"><input type="checkbox" id="also-delete">
       <span><b>${t("alsoDelete")}</b><br><span class="muted">${t("alsoDeleteHint")}</span></span></label>`,
    [
      { label: t("cancel") },
      { label: t("removeFromList"), cls: "primary", keepOpen: true, onClick: async () => {
          const alsoDelete = $("also-delete") && $("also-delete").checked;
          if (!alsoDelete) {
            closeModal();
            await doBatchRemove(gids, false);
          } else if (!preview.files.length) {
            modal(t("deleteTitle"), `<p>${t("noFiles")}</p>`, [
              { label: t("cancel") },
              { label: t("removeFromList"), cls: "primary",
                onClick: () => doBatchRemove(gids, false) },
            ]);
          } else {
            modal(t("deleteTitle"), t("deleteBody", preview.files, preview.folders), [
              { label: t("cancel") },
              { label: t("deleteConfirm"), cls: "danger-solid",
                onClick: () => doBatchRemove(gids, true) },
            ]);
          }
        } },
    ]);
}
async function doBatchRemove(gids, deleteFiles) {
  card(t("working"), `${t("verbRemove")} · ${gids.length}`, null, "");
  try {
    const r = await invoke("batch_remove", { gids, deleteFiles });
    for (const gid of gids) {
      selected.delete(gid); prevState.delete(gid); notified.delete(gid);
      if (detailGid === gid) detailGid = null;
    }
    if (!detailGid) $("detail").classList.add("hidden");
    const fail = (r.failed || []).length;
    if (deleteFiles && !fail) cardDone(t("removedDeleted", (r.deleted || []).length));
    else if (fail) cardError(t("batchDone", t("verbRemove"), r.ok, fail));
    else cardDone(t("batchDone", t("verbRemove"), r.ok, 0));
    await poll();
  } catch (e) { cardError(errText(e)); }
}
$("batch-pause").onclick = () => batchFlow("pause");
$("batch-resume").onclick = () => batchFlow("resume");
$("batch-remove").onclick = () => batchFlow("remove");

/* ---------- polling (only while the engine runs) ---------- */
async function poll() {
  if (!engineRunning || pollBusy) return;
  pollBusy = true;
  try {
    const r = await invoke("list_torrents");
    items = r.items || [];
    $("global-speed").textContent =
      t("globalSpeed", fmtSpeed(r.stat.downSpeed), fmtSpeed(r.stat.upSpeed));
    // Drop selections for torrents that no longer exist.
    const alive = new Set(items.map((i) => i.gid));
    for (const gid of [...selected]) if (!alive.has(gid)) selected.delete(gid);
    // Completion / failure notices on transitions (not on first load,
    // and only once per torrent until it goes unfinished again).
    for (const item of items) {
      const before = prevState.get(item.gid);
      const finished = isFinished(item);
      if (!finished && item.status !== "error") notified.delete(item.gid);
      if (!firstList && before && !notified.has(item.gid)) {
        if (finished && !before.finished) {
          notified.add(item.gid);
          cardDone(t("completed", item.name || item.gid));
          notify(t("completed", item.name || item.gid), fmtBytes(item.total));
        } else if (item.status === "error" && before.status !== "error") {
          notified.add(item.gid);
          cardError(t("errored", item.name || item.gid, item.error));
          notify(t("failedTitle"), t("errored", item.name || item.gid, item.error));
        }
      }
      prevState.set(item.gid, { status: item.status, finished });
    }
    firstList = false;
    renderList();
    if (detailGid) await refreshDetail();
  } catch (e) {
    if (String(e) === "engine-off") {
      engineRunning = false; engineVersion = "";
      items = []; selected.clear(); closeDetail();
      renderEngine(); renderList();
      cardError(t("engineDied"));
    }
  } finally {
    pollBusy = false;
  }
}
setInterval(poll, 1000);

/* ---------- init ---------- */
(async () => {
  try {
    const loaded = await invoke("load_settings");
    if (loaded && typeof loaded === "object") settings = { ...settings, ...loaded };
  } catch { /* defaults */ }
  if (!THEMES.some(([v]) => v === settings.theme)) settings.theme = "caramel";
  if (settings.lang !== "ko") settings.lang = "en";
  if (typeof settings.notifyDone !== "boolean") settings.notifyDone = true;
  $("save-dir").value = settings.downloadDir;
  $("down-limit").value = Number(settings.downLimitKb) || 0;
  $("up-limit").value = Number(settings.upLimitKb) || 0;
  $("notify-done").checked = settings.notifyDone;
  applyTheme();
  applyLang();
  try {
    const st = await invoke("engine_status");
    engineRunning = !!st.running;
    engineVersion = st.version || "";
    renderEngine();
    if (!engineRunning && st.aria2Found === false) toast(t("aria2Missing"));
    if (engineRunning) await poll();
  } catch { renderEngine(); }
  renderList();
  // File association: show it, never auto-add.
  try {
    const pending = await invoke("take_pending_open");
    if (pending) {
      if (pending.startsWith("magnet:?")) {
        $("magnet").value = pending;
        toast(t("pendingMagnet"));
        $("magnet").focus();
      } else {
        pendingFile = pending;
        $("pending-text").textContent = t("pendingFile", pending);
        $("pendingbar").classList.remove("hidden");
      }
    }
  } catch { /* none */ }
})();
