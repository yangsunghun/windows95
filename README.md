# Windows 95 React

Vite + React로 **Windows 95** 바탕화면을 웹에 올린 프로젝트입니다.

- `@react95/core` 등 React95 라이브러리는 **사용하지 않습니다.** ([React95 Storybook](https://react95.github.io/React95/)과 [windows95](../windows95) HTML/CSS 데모를 참고해 순수 CSS로 맞췄습니다.)
- 모든 소스 파일명은 **kebab-case** 컨벤션을 따릅니다.

## 구조

- `public/fonts`, `public/icons` — 형제 폴더 `../windows95`에서 복사한 MS Sans Serif·아이콘
- `public/wallpapers/*.bmp` — Windows 95 기본 배경 비트맵(정품 `Clouds`, `Circles`, `Red Blocks`, `Waves`; © Microsoft)
- `src/styles/win95.css` — Win95 비주얼
- `src/components/` — `win95-window`, `win95-button`, `win95-alert`, `start-menu`, `desktop-icon`
- `src/hooks/use-window-manager.ts` — 다중 창(`windowId`), Z-order, 최소화·최대화, 동적 타이틀 관리
- `src/fs/` — 가상 파일 시스템 코어 (`w95.fs.v1`, `useFs()` · Phase 3.2+ 앱 연동 예정)
- `src/apps/` — 모듈형 앱 구조
  - `types.ts` — `AppModule`, `AppWindowProps`, `defineApp`
  - `registry.ts` — `APP_MODULES`에 모듈을 등록하면 `AppId`, `DESKTOP_APPS`, `START_MENU_APPS` 자동 파생
  - `<app-id>/` — 각 앱의 UI 컴포넌트와 모듈 정의 (`welcome`, `computer`, `recycle`, `notepad`, `help`, `control-panel`)

## 새 앱 모듈 추가하기

1. `src/apps/<app-id>/` 폴더에 컴포넌트(`<app-id>-app.tsx`)와 `index.ts`(`defineApp(...)`) 작성
2. `src/apps/registry.ts`의 `APP_MODULES` 배열에 한 줄 추가

## 실행

```bash
pnpm install
pnpm dev
```

Windows에서 드라이브가 C:와 D:로 나뉘면 pnpm 스토어 경고가 날 수 있습니다. 프로젝트 루트 `.npmrc`에 `store-dir=D:\.pnpm-store\v11`을 두었습니다.
