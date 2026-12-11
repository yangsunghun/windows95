# Windows 95 React 고도화 마스터 로드맵

현재 프로젝트(`d:\mydev\pub\windows95-react`)의 순수 CSS + React + TypeScript 아키텍처를 유지하면서, **정품 Windows 95(한국어/영어)** 수준의 완성도로 끌어올리기 위한 단계별 설계 문서입니다.

---

## 0. 공통 설계 원칙

- **무의존성 원칙**: `@react95/core` 등 외부 UI 라이브러리 없이 순수 CSS(`src/styles/win95.css`)와 SVG/Canvas로 구현합니다.
- **네이밍 컨벤션**: 모든 파일·폴더명은 `kebab-case`(`main.tsx` 제외), 심볼은 `PascalCase` / `camelCase`를 유지합니다.
- **다국어(i18n) 완결성**: 새로 추가되는 모든 UI 문자열은 `src/i18n/translations.ts`에 `en` / `ko` 쌍으로 정의합니다.
- **모듈 레지스트리 준수**: 새 앱은 `src/apps/<app-id>/` + `defineApp(...)`으로 작성하고 `src/apps/registry.ts`에만 등록합니다.
- **영속성 (`localStorage`)**: 모든 사용자 상태는 `w95.*` 네임스페이스 키로 저장하고, 스키마 변경에 대비해 버전 필드를 둡니다.

---

## 전체 구현 순서 (의존성 기준)

| 단계 | 주제 | 핵심 산출물 | 예상 규모 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | 시스템 셸 · 트레이 · 전원/부팅 · 사운드 | 단축키, `Alt+Tab`, 종료/부팅 화면, 날짜/시간, 볼륨 & 사운드 | ✅ 완료 |
| **Phase 2** | 디스플레이 등록 정보 | 배경·패턴, 화면 배색 테마, Canvas 화면 보호기 + CRT 미리보기 | ✅ 완료 |
| **Phase 3** | 가상 파일 시스템 (Virtual FS) | `C:\` 탐색, 휴지통, 공용 열기/저장 대화상자, 메모장·워드패드·그림판·찾기 연동 | ✅ 완료 |
| **Phase 4** | 지뢰찾기 고도화 & 제어판 완성 | 최고 기록, 사용자 지정, Chord 3×3 눌림, 마우스·소리·시스템 제어판 | ✅ 완료 |
| **Phase 5** | 클래식 앱 확장 | MS-DOS 프롬프트(`command.com`), 카드놀이(Solitaire), 레트로 PC통신/브라우저 | 대 |
| **Phase 6** | 품질 점검 & 최종 폴리싱 | 한/영 레이아웃 점검, 반응형/경계 클램핑, 빌드·린트·브라우저 검증 | 소 |

---

## Phase 1. 시스템 셸 · 트레이 · 종료/부팅 · 사운드

OS의 기본 손맛과 시그니처 연출을 완성하는 단계입니다. 다른 Phase와 의존성이 적어 가장 먼저 착수하기 좋습니다.

### 1.1 전역 단축키 & 창 전환기 (`Alt+Tab`)
- **수정 파일**: `src/app.tsx`, `src/hooks/use-window-manager.ts`, `src/components/win95-window.tsx`, `src/styles/win95.css`
- **신규 파일**: `src/components/window-switcher.tsx`
- **세부 기능**:
  - `Alt+F4` (또는 웹 브라우저 충돌 대비 `Alt+W`): 현재 활성 창 닫기
  - `Ctrl+Esc`: 시작 메뉴 열기/닫기
  - `Alt+Tab` (또는 `Alt+Q` 보조 바인딩): 화면 중앙에 정품 회색 3D 패널 창 전환기 표시, 열려 있는 창 아이콘 순환 후 키를 떼면 포커스/복원
  - 창 드래그 시 작업 표시줄 아래나 화면 밖으로 제목 표시줄이 완전히 사라지지 않도록 경계 클램핑(`y <= workspaceHeight - 24`, `x` 최소 가시 영역 보장)

### 1.2 시스템 종료 대화상자 & 종료/부팅 화면
- **신규 파일**:
  - `src/components/shutdown-dialog.tsx`
  - `src/components/power-screen.tsx`
  - `src/components/boot-screen.tsx`
- **세부 기능**:
  - `시작 → 시스템 종료` 클릭 시 기존 `Win95Alert` 대신 정품 라디오 대화상자 표시:
    1. `시스템 종료(S)` → 검은 화면 + 주황색 비트맵 문구 **"이제 컴퓨터 전원을 끄셔도 됩니다."** (+ 하단 `전원 다시 켜기` 버튼)
    2. `시스템 다시 시작(R)` → 종료 전환 후 Windows 95 부팅 로고(하단 파란 진행 바 애니메이션) → 데스크톱 복귀
    3. `MS-DOS 모드로 다시 시작(M)` → Phase 5의 MS-DOS 전체화면(또는 즉시 실행)과 연동 (Phase 5 전까지는 안내/미니 DOS 셸)
  - 부팅 시 시작음(옵션) 재생 및 세션 재시작

### 1.3 시스템 트레이 (`날짜/시간` & `볼륨/사운드`)
- **신규 파일**:
  - `src/lib/sound-engine.ts` (Web Audio API 기반 레트로 신스 사운드: 시작음, 띵동/경고, 오류, 메뉴 클릭, 휴지통 비우기 — 음소거/볼륨 `localStorage` 키 `w95.audio.v1`)
  - `src/components/volume-popover.tsx` (트레이 스피커 클릭 시 정품 세로 볼륨 슬라이더 + 음소거 체크박스)
  - `src/apps/date-time/date-time-app.tsx`, `src/apps/date-time/index.ts` (트레이 시계 더블클릭 & 제어판 `날짜/시간` 연결: 월 달력 + SVG 아날로그 시계 + 시간/표준시간대 탭)
- **수용 기준 (DoD)**:
  - 트레이 스피커 클릭 시 볼륨 조절·음소거가 동작하고, Alert/종료 시 사운드가 재생된다.
  - 트레이 시계 더블클릭 시 달력과 아날로그 시계가 실시간 동작한다.
  - 시스템 종료 → 전원 끄기 화면 → 다시 켜기(부팅 로고) 흐름이 끊김 없이 동작한다.

---

## Phase 2. 디스플레이 등록 정보 (테마 · 배경 · 화면 보호기) ✅

제어판 `디스플레이`와 바탕화면 우클릭 `등록 정보`를 실제 동작하는 정품 3탭 대화상자로 구현합니다.

### 2.1 디스플레이 설정 상태 & 테마 시스템
- **신규 파일**:
  - `src/theme/display-settings.ts` (타입, 프리셋 정의, `localStorage` 키 `w95.display.v1`)
  - `src/theme/display-provider.tsx`, `src/theme/use-display.ts`
- **데이터 모델**:
  ```ts
  export type ColorSchemeId = 'standard' | 'desert' | 'dusk' | 'rainy-day' | 'high-contrast-black'
  export type WallpaperId = 'none' | 'clouds' | 'tiles' | 'bricks' | 'waves'
  export type ScreensaverId = 'none' | 'starfield' | 'flying-windows' | 'mystify'

  export type DisplaySettings = {
    scheme: ColorSchemeId
    wallpaper: WallpaperId
    wallpaperMode: 'tile' | 'center'
    desktopColor: string
    screensaver: ScreensaverId
    screensaverTimeoutSec: number
  }
  ```
- **CSS 변수 연동**: `document.documentElement.dataset.scheme` 또는 CSS 커스텀 프로퍼티(`--w95-desktop`, `--w95-face`, `--w95-title`, `--w95-title-text`, `--w95-highlight`, `--w95-shadow`, `--w95-dark`)를 실시간 교체.

### 2.2 디스플레이 등록 정보 앱 (`display-properties`)
- **신규 파일**:
  - `src/apps/display-properties/display-properties-app.tsx`
  - `src/apps/display-properties/crt-preview.tsx` (상단 베이지색 CRT 모니터 일러스트 + 미니 창/배경 실시간 미리보기)
  - `src/apps/display-properties/index.ts`
  - `src/components/screensaver-overlay.tsx` (Canvas 기반 `별빛 여행`, `날아다니는 창`, `미스터리 선(Mystify)` — 마우스 이동/키 입력 시 즉시 해제)
- **연결 지점**:
  - `src/app.tsx`: 바탕화면 우클릭 `등록 정보` → `openApp('display-properties')`
  - `src/apps/control-panel/control-panel-app.tsx`: `디스플레이` 아이콘 → `targetAppId: 'display-properties'`
- **수용 기준 (DoD)**:
  - 3개 탭(`배경`, `화면 보호기`, `화면 배색`)에서 `적용` / `확인` / `취소`가 정품처럼 동작하고, 새로고침 후에도 유지된다.
  - 화면 보호기 `미리 보기` 버튼과 유휴 타이머 자동 실행이 정상 동작한다.

---

## Phase 3. 가상 파일 시스템 (Virtual FS) & 탐색기/앱 전면 연동

단순 UI 데모를 넘어 **진짜 파일이 만들어지고 저장·삭제·복원되는 OS**로 업그레이드하는 핵심 단계입니다.

### 3.1 가상 파일 시스템 코어 (`src/fs/`) ✅
- **신규 파일**:
  - `src/fs/types.ts`
  - `src/fs/initial-fs.ts` (기본 시드 트리: `C:\`, `C:\Windows\Readme.txt`, `C:\My Documents\환영합니다.txt`, `C:\Desktop\...`)
  - `src/fs/fs-storage.ts` (`localStorage` 키 `w95.fs.v1`, 직렬화/초기화)
  - `src/fs/fs-provider.tsx`, `src/fs/use-fs.ts`
- **노드 모델**:
  ```ts
  export type FsNodeKind = 'folder' | 'text' | 'rtf-html' | 'image'

  export type FsNode = {
    id: string
    parentId: string | null // 'trash'면 휴지통에 있음
    originalParentId?: string // 휴지통 복원용
    name: string
    kind: FsNodeKind
    content: string // text, wordpad HTML, paint dataURL
    createdAt: number
    updatedAt: number
    size: number
  }
  ```
- **핵심 API**: `listChildren(folderId)`, `createFile(...)`, `createFolder(...)`, `readNode(id)`, `updateContent(id, content)`, `renameNode(id, name)`, `moveToTrash(id)`, `restoreFromTrash(id)`, `emptyTrash()`, `searchNodes(query)`

### 3.2 창 실행 인자 전달 (`launchParams`) ✅
- **수정 파일**: `src/hooks/use-window-manager.ts`, `src/apps/types.ts`, `src/app.tsx`
- `openApp(appId, params?: { fileId?: string; folderId?: string })` 형태로 확장하여:
  - 탐색기/바탕화면에서 `.txt` 더블클릭 → `notepad`가 해당 `fileId`를 로드해 열림
  - `.html`/문서 더블클릭 → `wordpad`가 해당 `fileId`를 로드해 열림
  - `.png`/그림 더블클릭 → `paint`가 해당 이미지를 캔버스에 로드해 열림

### 3.3 공용 파일 대화상자 & 각 앱 연동 ✅
- **신규 파일**: `src/components/win95-file-dialog.tsx` (정품 `열기` / `다른 이름으로 저장` 모달 — 상위 폴더 이동, 폴더 선택, 파일 이름 입력, 확장자 필터)
- **수정 파일**:
  - `src/apps/computer/computer-app.tsx`: `C:\` 더블클릭 시 폴더 내부 탐색, 툴바/메뉴의 `상위 폴더`, `새 폴더`, `이름 바꾸기(F2)`, `삭제(Delete → 휴지통)` 지원
  - `src/apps/recycle/recycle-app.tsx`: 삭제된 항목 목록 표시, `복원`, `휴지통 비우기`, 상태바 실제 파일 수·바이트 수 표시 + 바탕화면 휴지통 아이콘 비움/채움 동적 전환
  - `src/apps/notepad/notepad-app.tsx`, `src/apps/wordpad/wordpad-app.tsx`, `src/apps/paint/paint-app.tsx`: `열기`, `저장(Ctrl+S)`, `다른 이름으로 저장`(가상 FS 저장 + PC로 다운로드 옵션 병행)
  - `src/apps/find/find-app.tsx`: 설치된 앱뿐 아니라 가상 FS의 파일명·내용 검색 결과 표시 및 더블클릭 실행
  - `src/app.tsx` & `src/hooks/use-desktop-icons.ts`: 바탕화면 `새로 만들기 → 텍스트 문서 / 폴더`가 실제 `C:\Desktop`에 아이콘을 생성
- **수용 기준 (DoD)**:
  - 메모장/워드패드/그림판에서 저장한 파일이 `내 컴퓨터 → C:\My Documents`에 나타나고, 더블클릭으로 다시 열린다.
  - 파일을 삭제하면 휴지통 아이콘이 채워지고, 휴지통에서 복원하거나 비울 수 있다.

---

## Phase 4. 지뢰찾기 고도화 & 제어판 완성

기존 앱들의 빈틈을 메우고 완성도를 극대화하는 단계입니다.

### 4.1 지뢰찾기 프로 디테일 ✅
- **수정 파일**: `src/apps/minesweeper/minesweeper-app.tsx`, `src/apps/minesweeper/engine.ts`
- **신규 파일**:
  - `src/apps/minesweeper/best-times-dialog.tsx` (초급/중급/고급 최고 기록 `localStorage` 키 `w95.minesweeper.records.v1`, 신기록 달성 시 이름 입력 대화상자, `기록 지우기` 버튼)
  - `src/apps/minesweeper/custom-dialog.tsx` (`게임 → 사용자 지정...`: 높이 8~24, 너비 8~30, 지뢰 10~최대치)
- **조작 디테일**:
  - 열린 숫자 칸을 누르고 있을 때(좌클릭 홀드 또는 양클릭) 주변 3×3 미개봉 칸이 함께 평평하게 눌리는 정품 Chord 미리보기 연출
  - `게임 → 물음표 표시(?)` 토글 옵션 (끄면 우클릭이 깃발 ↔ 해제만 순환)

### 4.2 제어판 미연결 항목 구현 ✅
- **신규 파일**:
  - `src/apps/mouse-properties/` (`마우스`: 더블클릭 속도 테스트 상자 — 잭인더박스 아이콘, 포인터 스킴 선택)
  - `src/apps/sounds-properties/` (`소리`: 이벤트 목록별 사운드 미리듣기 `▶` 및 소리 스킴 ON/OFF)
  - `src/apps/system-properties/` (`시스템`: Windows 95 로고 + 가상 CPU/RAM/브라우저 정보 표시 탭)
- **수정 파일**: `src/apps/control-panel/control-panel-app.tsx` (모든 주요 아이콘이 실제 창으로 연결)

---

## Phase 5. 클래식 앱 확장

Windows 95의 추억을 완성하는 킬러 앱들을 추가합니다.

### 5.1 MS-DOS 프롬프트 (`src/apps/msdos/`) ✅
- **특징**: Phase 3 가상 FS와 100% 연동, 한국어 모드에서는 `LimgulMono12` 비트맵 고정폭 폰트 사용
- **지원 명령어**:
  - 파일/디렉터리: `dir`, `cd`, `md`/`mkdir`, `rd`, `type`, `del`, `ren`, `tree`
  - 시스템/유틸: `cls`, `ver`, `date`, `time`, `echo`, `help`, `color`, `exit`
  - 앱 실행 연동: `notepad <file>`, `wordpad`, `mspaint`, `calc`, `winmine`
- **편의 기능**: 명령어 히스토리(`↑`/`↓`), `Tab` 자동완성, `Ctrl+C` 취소

### 5.2 카드놀이 — Solitaire (`src/apps/solitaire/`) ✅
- **메뉴 위치**: `시작 → 프로그램 → 게임 → 카드놀이` (`startMenuGroup: 'games'`)
- **핵심 구현**:
  - `engine.ts`: 정통 클론다이크 룰(7열 태블로, 4개 파운데이션, 스톡/웨이스트, 1장/3장 뽑기, 점수 계산, 자동 완성)
  - 픽셀아트 카드 덱 & Win95 클래식 카드 뒷면 선택(`게임 → 카드 뒷면...`)
  - 드래그 앤 드롭(단일 카드 + 스택 이동) 및 더블클릭 파운데이션 자동 이동
  - 승리 시 정품 **카드 폭포(Bouncing Cards)** Canvas 잔상 애니메이션

### 5.3 레트로 인터넷 익스플로러 / PC통신 터미널 (택1 또는 둘 다)
- **옵션 A — PC통신 터미널 (`하이텔 / 천리안` 감성)**:
  - 파란 배경(`#000080`) + 흰색/노란색 `LimgulMono12` 80×24 터미널, 모뎀 접속음 시뮬레이션, 번호 입력 게시판 탐색(`1. 공지사항`, `2. 자유게시판`, `3. 자료실` 등)
- **옵션 B — Internet Explorer 3.0**:
  - 95년 스타일 내장 오프라인 레트로 웹페이지들(`welcome.htm`, `yahoo95`, `guestbook` 등) + 뒤로/앞으로/주소창/즐겨찾기 + 지구본 회전 애니메이션

---

## Phase 6. 최종 품질 점검 체크리스트

각 Phase 완료 시 및 전체 완료 시 아래 항목을 검증합니다.

- [ ] **정적 검증**: `pnpm run lint` 및 `pnpm run build` 경고/오류 0건
- [ ] **다국어 검증**: `지역 설정`에서 `English ↔ 한국어` 전환 시 모든 신규 창·메뉴·대화상자 텍스트 잘림/줄바꿈 깨짐 없음
- [ ] **비트맵 픽셀 정합성**: 한국어 모드 `Limgul12` / `LimgulMono12`, 영어 모드 `MS Sans Serif` 및 SVG `crispEdges` 선명도 확인
- [ ] **영속성 검증**: 새로고침 후 디스플레이 설정, 가상 FS 파일/휴지통, 지뢰찾기 최고 기록, 바탕화면 아이콘 위치 정상 복원
- [ ] **브라우저 검증**: 각 Phase마다 실제 로컬 서버(`http://localhost:5174/`)에서 주요 시나리오 동작 및 스크린샷 확인

---

## 추천 진행 방식

1. **Phase 1 → Phase 2**를 먼저 완료하면 부팅/종료·사운드·테마·화면 보호기까지 갖춰져 **시각적·청각적 완성도**가 즉시 극대화됩니다.
2. 이어서 **Phase 3 (가상 FS)**를 구축하면, 그 위에 **Phase 5 (MS-DOS 프롬프트)**와 기존 메모장·워드패드·그림판·탐색기·휴지통이 유기적으로 연결됩니다.
3. **Phase 4 (지뢰찾기 프로 & 제어판)**와 **Phase 5 (카드놀이 / PC통신)**는 독립성이 높아 원하는 순서로 병행하거나 바로 추가할 수 있습니다.
