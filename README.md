# OMA-Torrent

Simple torrent downloads for Linux — magnet links and `.torrent` files,
with a clean list showing progress, speed, and time left.
Part of OneMoreApp (OMA). Rust + Tauri, driving the aria2 engine.

## Build & install

```bash
./build-appimage.sh --install-deps --install
```

`--install-deps` also installs **aria2** (the torrent engine) via apt/pacman.
Target environment: Xubuntu 24.04, KDE, X11 (also works on other Linux desktops).

Then run **OMA-Torrent** from the app menu, or `omatorrent` in a terminal.
Remove with `./install-appimage.sh --uninstall` (your settings and downloads stay).

## How it works

- **Nothing starts by itself.** The engine is off when the app opens.
  Press **▶ Start engine** to turn it on; it shuts down when the app closes.
  Torrents restored from last time come back **paused** — resume the ones you want.
- Add a **magnet link** (paste + Add) or **.torrent files** (file picker,
  several at once). For a multi-file torrent you first **pick which files**
  to download. Double-clicking a `.torrent` file or a magnet link opens the
  app with the item filled in — it only starts when you press Add.
- The list shows name, size, progress %, download/upload speed, time left,
  and status. **Search** and **status filter chips** sit above the list;
  checkboxes **pause/resume/remove many at once**. Each row can also
  pause/resume, open **details** (hash, peers, ratio, file list), open the
  save folder, or remove.
- When a download finishes (including seeding at 100%) or errors, a status
  card shows and, if **Notify when done** is on, a desktop notification.
- **Save folder** and **speed limits** (KB/s, 0 = unlimited) are in the bar
  above the list. The folder applies to newly added torrents.
- **Removing is safe by default:** it only removes the torrent from the list;
  downloaded files stay on disk. Deleting files needs a separate checkbox
  plus a second confirmation that lists the exact paths first.
- 10 themes (Cafe Caramel default), English default / Korean in the top bar.

## Notes

- The engine (aria2c) listens for control commands on `127.0.0.1` only,
  with an app-generated secret kept in a private file
  (`~/.local/share/omatorrent/`, mode 0600). There is no account,
  no password to type, and nothing is exposed to the network.
- Settings: `~/.local/share/omatorrent/settings.json`.
  The torrent list survives restarts via aria2's session file in the same folder.
- If the engine will not start, check `~/.local/share/omatorrent/aria2.log`.

## Version

omatorrent-v3 · v0.3.0 — search + status filters, checkbox batch actions,
file selection before adding, detail panel, completion notifications,
lighter RPC polling (no file lists in the 1s poll, no 200-item cap),
cell-level list updates, restricted CSP. v2 and below: do not build.

---

# OMA-Torrent (한국어)

리눅스용 간단한 토렌트 다운로드 앱입니다. 마그넷 링크와 `.torrent` 파일을
추가하고, 진행율·속도·남은 시간을 목록에서 확인합니다.
OneMoreApp(OMA) 프로그램이며 Rust + Tauri로 만들었고 aria2 엔진을 사용합니다.

## 빌드와 설치

```bash
./build-appimage.sh --install-deps --install
```

`--install-deps`는 토렌트 엔진인 **aria2**도 함께 설치합니다.
기준 환경은 Xubuntu 24.04, KDE, X11입니다.

## 동작 방식

- **스스로 시작하지 않습니다.** 앱을 열면 엔진은 꺼져 있고,
  **▶ 엔진 시작**을 눌러야 켜지며 앱을 닫으면 함께 종료됩니다.
  지난번 토렌트는 **일시정지 상태로 복원**되니 원하는 것만 재개하세요.
- **마그넷 링크**(붙여넣고 추가) 또는 **.torrent 파일**(파일 선택, 여러 개 한 번에)로
  추가합니다. 파일이 여러 개인 토렌트는 먼저 **받을 파일을 고릅니다**.
  `.torrent` 파일이나 마그넷 링크를 더블클릭하면 채워진 상태로 열리고,
  추가 버튼을 눌러야 시작됩니다.
- 목록에는 이름·크기·진행율·다운/업 속도·남은 시간·상태가 나옵니다.
  목록 위에서 **검색**과 **상태 필터**를 쓰고, 체크박스로 여러 개를 한 번에
  **일시정지/재개/제거**합니다. 각 줄에서 **상세**(해시·연결·비율·파일 목록),
  저장 폴더 열기, 제거도 할 수 있습니다.
- 다운로드가 끝나면(100% 시딩 포함)이나 오류가 나면 상태 카드가 뜨고,
  **완료 시 알림**이 켜져 있으면 데스크톱 알림도 옵니다.
- **저장 폴더**와 **속도 제한**(KB/s, 0 = 제한 없음)은 목록 위 칸에서 정합니다.
  저장 폴더는 새로 추가하는 토렌트부터 적용됩니다.
- **제거는 기본적으로 안전합니다:** 목록에서만 지우고 받은 파일은 남습니다.
  파일까지 지우려면 별도 체크 후, 정확한 경로를 확인하는 두 번째 확인이 필요합니다.
- 테마 10종(기본 Cafe Caramel), 영어 기본 / 상단에서 한국어 전환.

## 참고

- 엔진(aria2c)은 제어 명령을 `127.0.0.1`에서만 받고, 앱이 만든 비밀값은
  개인 파일(`~/.local/share/omatorrent/`, 권한 0600)에만 보관합니다.
  계정도, 입력할 비밀번호도 없고, 네트워크에 노출되는 것도 없습니다.
- 설정: `~/.local/share/omatorrent/settings.json`.
  토렌트 목록은 같은 폴더의 aria2 세션 파일로 재시작 후에도 유지됩니다.
- 엔진이 시작되지 않으면 `~/.local/share/omatorrent/aria2.log`를 확인하세요.

## 버전

omatorrent-v3 · v0.3.0 — 검색·상태 필터, 체크박스 일괄 작업, 추가 전 파일 선택,
상세 패널, 완료 알림, 가벼워진 RPC 조회(1초 조회에 파일 목록 제외, 200개 상한 없음),
셀 단위 목록 갱신, CSP 제한. v2 이하는 빌드하지 마세요.
