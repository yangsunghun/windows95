# Windows 95 React

브라우저에서 돌아가는 Windows 95 데스크톱입니다.

창, 버튼, 메뉴는 `src/styles/`의 순수 CSS이고, 아이콘, 카드, 그림판 도구, WAV는 Windows 95 바이너리에서 추출한 비트맵입니다.

## 들어 있는 것

- 환영 화면, 부팅 로고, 시스템 종료, 다시 시작, MS-DOS 모드
- 시작 메뉴, 작업 표시줄, 시계, 볼륨
- 창 드래그, 크기 조절, 최소화, 최대화, `Alt+Tab` 전환, `Alt+F4`로 닫기, `Ctrl+Esc`로 시작 메뉴
- 내 컴퓨터, 휴지통, 찾기, 실행
- 메모장, 워드패드, 그림판, 계산기
- 지뢰찾기, 카드놀이 (`CARDS.DLL` 카드, 승리 시 카드 폭포)
- MS-DOS 프롬프트. `dir`, `cd`, `type`, `copy` 등으로 `C:\`를 다루고, `notepad`, `mspaint`, `sol`, `iexplore`로 앱을 엽니다
- 한국어 MS-DOS에서 `hitel`, `chollian`, `nownuri`, `01410`으로 이야기 7.3 터미널에 접속합니다. 모뎀 소리, 게시판, 자료실이 있고 받은 파일은 가상 드라이브에 저장됩니다
- Internet Explorer 4.01. 1997년 시점의 오프라인 페이지, 주소창, 즐겨찾기, 방문 기록, 회전 지구본
- 제어판: 디스플레이(배경, 배색, 화면 보호기), 마우스, 키보드, 사운드, 날짜/시간, 국가별 설정, 시스템, 네트워크, 프린터, 작업 표시줄
- 가상 `C:\`. 저장한 글과 그림은 새로고침 후에도 남고, 삭제한 항목은 휴지통에서 복원할 수 있습니다

사운드 구성표는 Windows 기본값, Utopia, Musica, Robotz, Jungle입니다. 한국어 화면은 Gulim계 비트맵, 도스 화면은 `HBIOS-SYS`를 씁니다. PC통신은 한국 서비스라 한국어로 고정되어 있습니다.

## 기술

- React 19, TypeScript, Vite
- 스타일은 순수 CSS. `@react95/core`를 의존성에 두지 않습니다
- 사용자 상태는 `localStorage`의 `w95.*` 키에 저장합니다

## 실행

```bash
pnpm install
pnpm dev
```

```bash
pnpm run lint
pnpm run build
pnpm preview
```

## 앱을 더할 때

1. `src/apps/<app-id>/`에 `<app-id>-app.tsx`와 `defineApp(...)`을 내보내는 `index.ts`를 둡니다.
2. `src/apps/registry.ts`의 `APP_MODULES`에 그 모듈을 한 줄 추가합니다.
3. 화면에 보이는 문장은 `src/i18n/translations.ts`에 `en` / `ko`로 넣습니다.

파일, 폴더 이름은 `kebab-case`입니다. `main.tsx`만 예외입니다.

## 디렉터리

- `public/icons`, `public/cursors`, `public/sounds`, `public/wallpapers` — 아이콘, 커서, WAV, 배경
- `public/fonts` — MS Sans Serif, Limgul12, `HBIOS-SYS`
- `public/solitaire`, `public/minesweeper`, `public/paint`, `public/wordpad`, `public/ie` — 앱 스프라이트
- `src/styles/` — 셸, 컨트롤, 앱별 CSS
- `src/components/` — 창, 시작 메뉴, 파일 대화상자, 부팅, 종료 화면, 화면 보호기
- `src/hooks/use-window-manager.ts` — 여러 창, Z 순서, 최소화, 최대화
- `src/fs/` — 가상 드라이브 (`w95.fs.v1`)
- `src/apps/` — 앱 모듈과 `registry.ts`

## 참고한 웹 데스크톱

- [windows95 emulator](https://www.pcjs.org/software/pcx86/sys/windows/win95/4.00.950/) — 브라우저에서 Windows 95 4.00.950을 실행하는 PCjs 에뮬레이터
- [98.js](https://github.com/1j01/98) — Windows 98
- [window98-html-css-js](https://github.com/lolstring/window98-html-css-js) — [rahul.io](https://rahul.io)
- [winXP](https://github.com/ShizukuIchi/winXP) — Windows XP

전반적인 UI는 [React95 Storybook](https://react95.github.io/React95/)을 참고했습니다.

## 라이선스

직접 작성한 소스는 [MIT 라이선스](LICENSE)로 공개합니다. MIT는 `src/`와 이 저장소의 설정 파일에만 적용됩니다.

Windows에서 추출한 아이콘, 비트맵, 배경, 커서, 소리, `MS Sans Serif` 파일에는 라이선스를 부여하지 않습니다. 림굴과 M갈무리는 SIL Open Font License 1.1이고, `HBIOS-SYS`는 Creative Commons 저작자표시-동일조건변경허락 4.0입니다. 목록은 [NOTICE](NOTICE)에 있습니다.

Copyright (c) 2026 yangsunghun
