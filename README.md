# OMA-StickyMemo

Square post-it memo cards for Linux (OneMoreApp), split from the
BuffloALL v11 memo module. Rust + Tauri. Pastel caramel icon and theme
by default, 10 themes, English default / Korean saved. Program name in
the title bar only, version in the bottom corner.

## Build

```sh
./build-appimage.sh --install-deps --install
```

Test environment: Xubuntu 24.04 KDE X11 first, Arch next.

## How it works

- **Add**: type one line (memo or a linux command) and press Enter, or
  **New memo…** for several lines. Each new card gets a random
  background from the 12 post-it colors, saved with the memo.
- **Cards**: square post-it grid, pinned first then newest first.
  📋 copy, 📍/📌 pin to top, 🎨 pick a color, ✏️ edit (or double-click
  the card), 🗑 delete after confirmation.
- **Search** filters as you type (text and #tags).
- **Tags**: write `#tag` in a memo; filter chips appear above the cards
  (click a chip or a tag on a card to filter, click again to clear).
- **Checklist**: `- [ ] item` lines render as checkboxes — click to
  toggle, with a done/total badge on the card. The editor has a
  **＋ Checklist item** button.
- **Due date**: set it in the editor; cards show a badge (red when
  overdue, orange when due today, D-n otherwise).
- **Markdown**: `# heading`, `**bold**`, `*italic*`, `` `code` ``,
  `- list`, `[text](https://…)` (click copies the link). Memo text is
  always escaped first, so it can never inject HTML.
- **Trash**: 🗑 moves a memo to the trash (Undo toast included). The
  **Trash** button opens the trash view: restore ↩, delete for good 🗑
  (confirmation), or **Empty trash** (confirmation with count).
- **Card refresh / saving**: card DOM nodes are reused — only changed
  cards re-render, scroll position is kept. Changes apply at once and
  the file write is debounced (rapid edits coalesce into one save,
  flushed when the window hides/closes). A Content-Security-Policy is
  set in both the Tauri config and the page.
- **Auto-save**: every change is written (debounced) to
  `~/.local/share/omastickymemo/memos.json` (previous copy kept as
  `memos.json.bak`). The status line and a completion notice report
  each add / edit / delete / pin / color change — never silent.
- **Tools → Import from BuffloALL…** merges
  `~/.local/share/buffloall/memos.json` in (duplicates skipped,
  BuffloALL's file untouched). It only runs when you pick it and
  confirm; nothing runs automatically, no password or token.
- **Undo delete**: after moving to trash, an **Undo** button brings the
  memo back exactly as it was for 8 seconds; it also stays restorable
  in the trash view until deleted for good.
- **Tools → Export backup…** copies all memos to a timestamped JSON
  file in your Downloads folder, after showing how many memos and
  asking first. Card size (S/M/L) is saved too.
- Menus File/Edit/Tools/Help. Theme (10: Cafe Caramel default, Beige
  Pink, Lavender, Clean White, Light Gray, Slate Blue, Black, Dark
  Green, Navy, Dark Gray) and language are saved in
  `~/.local/share/omastickymemo/settings.json`.

Version: omastickymemo-v4 · v0.4.0

---

# OMA-StickyMemo (한국어)

리눅스 정사각 포스트잇 메모 프로그램 (OneMoreApp). BuffloALL v11
메모 모듈만 분리했습니다. Rust + Tauri, 파스텔 카라멜 아이콘·테마
기본, 테마 10종, 영어 기본 / 한국어 저장. 프로그램 이름은 타이틀바
에만, 버전은 하단 구석에 표시합니다.

## 빌드

```sh
./build-appimage.sh --install-deps --install
```

테스트 환경: Xubuntu 24.04 KDE X11 먼저, 그다음 Arch.

## 사용법

- **추가**: 한 줄(메모나 리눅스 명령어) 적고 Enter, 또는 **새 메모…**
  로 여러 줄. 새 카드는 포스트잇 12색 중 랜덤 배경을 받아 메모와
  함께 저장됩니다.
- **카드**: 정사각 포스트잇 그리드, 고정 먼저·최신 먼저. 📋 복사,
  📍/📌 맨 위 고정, 🎨 색 고르기, ✏️ 수정(카드 두 번 누르기도 됨),
  🗑 확인 후 휴지통으로 이동.
- **검색**은 입력하는 대로 걸러집니다(내용·#태그).
- **태그**: 메모에 `#태그`를 쓰면 카드 위에 필터 칩이 생깁니다
  (칩이나 카드 태그를 누르면 필터, 다시 누르면 해제).
- **체크리스트**: `- [ ] 항목` 줄은 체크박스로 보이고 눌러서
  토글하며, 카드에 완료/전체 배지가 붙습니다. 수정 화면에
  **＋ 체크 항목** 버튼이 있어요.
- **마감일**: 수정 화면에서 정하면 카드에 배지가 붙습니다
  (지나면 빨강, 오늘 마감이면 주황, 그 외 D-n).
- **마크다운**: `# 제목`, `**굵게**`, `*기울임*`, `` `코드` ``,
  `- 목록`, `[글자](https://…)`(누르면 링크 복사). 메모 내용은
  항상 이스케이프되어 HTML이 주입될 수 없습니다.
- **휴지통**: 🗑는 메모를 휴지통으로 옮깁니다(되돌리기 토스트 포함).
  **휴지통** 버튼에서 되살리기 ↩, 완전 삭제 🗑(확인), **휴지통
  비우기**(개수 확인)를 할 수 있어요.
- **카드 갱신/저장**: 카드 DOM을 재사용해 바뀐 카드만 다시 그리고
  스크롤 위치를 유지합니다. 변경은 즉시 반영되고 파일 저장은
  디바운스되어 빠른 연속 수정이 한 번의 저장으로 합쳐지며, 창을
  숨기거나 닫을 때 밀린 저장을 마칩니다. Tauri 설정과 페이지
  양쪽에 Content-Security-Policy가 걸려 있습니다.
- **자동 저장**: 모든 변경은 디바운스되어
  `~/.local/share/omastickymemo/memos.json`에 저장되고 이전본은
  `memos.json.bak`으로 남습니다. 추가/수정/삭제/고정/색변경마다
  상태줄과 완료 알림으로 알려줍니다.
- **도구 → BuffloALL에서 가져오기…**는 BuffloALL 메모를 합칩니다
  (중복 건너뜀, 원본 파일은 안 바꿈). 직접 고르고 확인할 때만
  실행되며 자동 실행·비밀번호·토큰은 없습니다.
- **삭제 되돌리기**: 휴지통으로 옮긴 뒤 8초 동안 **되돌리기**
  버튼으로 그대로 되살릴 수 있고, 완전 삭제 전까지 휴지통에서도
  되살릴 수 있어요.
- **도구 → 백업 내보내기…**는 개수를 보여주고 확인한 뒤 메모 전부를
  다운로드 폴더에 날짜 붙은 JSON 파일로 복사해요. 카드 크기(S/M/L)도
  저장됩니다.
- 메뉴 파일/편집/도구/도움말. 테마 10종과 언어는
  `~/.local/share/omastickymemo/settings.json`에 저장됩니다.

버전: omastickymemo-v4 · v0.4.0

## License

MIT License. Copyright (c) 2026 Bufflo. See [LICENSE](LICENSE).

## 라이선스

MIT 라이선스. Copyright (c) 2026 Bufflo. [LICENSE](LICENSE) 참고.
