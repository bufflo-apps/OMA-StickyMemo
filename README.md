# OMA-StickyMemo

![OMA-StickyMemo screenshot](docs/screenshot.png)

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
- **Search** filters as you type.
- **Auto-save**: every change is written immediately to
  `~/.local/share/omastickymemo/memos.json` (previous copy kept as
  `memos.json.bak`). The status line and a completion notice report
  each add / edit / delete / pin / color change — never silent.
- **Tools → Import from BuffloALL…** merges
  `~/.local/share/buffloall/memos.json` in (duplicates skipped,
  BuffloALL's file untouched). It only runs when you pick it and
  confirm; nothing runs automatically, no password or token.
- **Undo delete**: after deleting, an **Undo** button brings the memo
  back exactly as it was (text, date, pin, color) for 8 seconds.
- **Tools → Export backup…** copies all memos to a timestamped JSON
  file in your Downloads folder, after showing how many memos and
  asking first. Card size (S/M/L) is saved too.
- Menus File/Edit/Tools/Help. Theme (10: Cafe Caramel default, Beige
  Pink, Lavender, Clean White, Light Gray, Slate Blue, Black, Dark
  Green, Navy, Dark Gray) and language are saved in
  `~/.local/share/omastickymemo/settings.json`.

Version: omastickymemo-v3 · v0.3.0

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
  🗑 확인 후 삭제.
- **검색**은 입력하는 대로 걸러집니다.
- **자동 저장**: 모든 변경은 즉시
  `~/.local/share/omastickymemo/memos.json`에 저장되고 이전본은
  `memos.json.bak`으로 남습니다. 추가/수정/삭제/고정/색변경마다
  상태줄과 완료 알림으로 알려줍니다.
- **도구 → BuffloALL에서 가져오기…**는 BuffloALL 메모를 합칩니다
  (중복 건너뜀, 원본 파일은 안 바꿈). 직접 고르고 확인할 때만
  실행되며 자동 실행·비밀번호·토큰은 없습니다.
- **삭제 되돌리기**: 지운 뒤 8초 동안 **되돌리기** 버튼으로 메모를
  그대로(내용·날짜·고정·색) 되살릴 수 있어요.
- **도구 → 백업 내보내기…**는 개수를 보여주고 확인한 뒤 메모 전부를
  다운로드 폴더에 날짜 붙은 JSON 파일로 복사해요. 카드 크기(S/M/L)도
  저장됩니다.
- 메뉴 파일/편집/도구/도움말. 테마 10종과 언어는
  `~/.local/share/omastickymemo/settings.json`에 저장됩니다.

버전: omastickymemo-v3 · v0.3.0

## License

MIT License. Copyright (c) 2026 Bufflo. See [LICENSE](LICENSE).

## 라이선스

MIT 라이선스. Copyright (c) 2026 Bufflo. [LICENSE](LICENSE) 참고.
