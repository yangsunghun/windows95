# Windows 95 React

Vite + React로 **Windows 95** 바탕화면을 웹에 올린 프로젝트입니다.

- `@react95/core` 등 React95 라이브러리는 **사용하지 않습니다.** ([React95 Storybook](https://react95.github.io/React95/)과 [windows95](../windows95) HTML/CSS 데모를 참고해 순수 CSS로 맞췄습니다.)
- 모든 소스 파일명은 **kebab-case** 컨벤션을 따릅니다.

## 구조

- `public/fonts` — MS Sans Serif, Limgul12, `HBIOS-SYS` 도스 한글 비트맵 폰트
- `public/icons`, `public/cursors`, `public/sounds`, `public/wallpapers` — Windows 95 정품 리소스 추출 아이콘·커서·WAV 사운드 구성표(`Windows Default`, `Utopia`, `Musica`, `Robotz`, `Jungle`)·배경 비트맵
- `public/solitaire`, `public/minesweeper`, `public/paint`, `public/wordpad`, `public/ie`, `public/mouse`, `public/system` — 정품 바이너리에서 추출한 앱 스프라이트 및 비트맵
- `src/styles/` — 순수 CSS Win95 셸·컨트롤·앱별 스타일
- `src/components/` — `win95-window`, `win95-button`, `win95-alert`, `win95-file-dialog`, `start-menu`, `desktop-icon`, `boot-screen`, `power-screen`, `screensaver-overlay` 등
- `src/hooks/use-window-manager.ts` — 다중 창(`windowId`), Z-order 컴팩션, 최소화·최대화, 동적 타이틀 및 종료 시 세션 초기화
- `src/fs/` — 가상 파일 시스템 코어 (`w95.fs.v1`, `useFs()`) — 탐색기·휴지통·메모장·워드패드·그림판·찾기·MS-DOS·IE·PC통신 PDS 전면 연동
- `src/apps/` — 모듈형 앱 구조 (`types.ts`, `registry.ts` + 20개 내장 앱 + DOS 내장 `pc-comm` 이야기 7.3 터미널)

## 새 앱 모듈 추가하기

1. `src/apps/<app-id>/` 폴더에 컴포넌트(`<app-id>-app.tsx`)와 `index.ts`(`defineApp(...)`) 작성
2. `src/apps/registry.ts`의 `APP_MODULES` 배열에 한 줄 추가

## 실행

```bash
pnpm install
pnpm dev
```

Windows에서 드라이브가 C:와 D:로 나뉘면 pnpm 스토어 경고가 날 수 있습니다. 프로젝트 루트 `.npmrc`에 `store-dir=D:\.pnpm-store\v11`을 두었습니다.
