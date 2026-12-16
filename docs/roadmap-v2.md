# Windows 95 2차 고도화 로드맵 (Phase 7 ~ Phase 10)

1차 로드맵([roadmap.md](./roadmap.md))의 Phase 1~6 완료 이후, **실제 Windows 95 OS에 가까운 셸 상호작용·클래식 앱 확장·감성 연출·번들 성능 최적화**를 진행하기 위한 2차 마스터 로드맵입니다.

---

## 0. 공통 설계 원칙 & 현재 기준선

### 설계 원칙

- **무의존성 원칙**: 외부 UI·3D 라이브러리 없이 순수 CSS, Canvas 2D, WebGL1, Web Audio API로 구현합니다.
- **정품 리소스 우선**: 아이콘·비트맵·커서·사운드는 Windows 95 정품 리소스 추출물과 1995~1997년 고증을 우선 적용합니다.
- **네이밍 & 구조**: 파일·폴더는 `kebab-case`, 앱은 `src/apps/<app-id>/` + `defineApp(...)`으로 작성해 `src/apps/registry.ts`에 등록합니다.
- **다국어(i18n) 완결성**: 모든 사용자 대면 문자열은 `src/i18n/translations.ts`에 `en` / `ko` 쌍으로 정의합니다(한국 전용 PC통신 제외, UI에 `React` 문구 및 em dash `—` 미사용).
- **영속성 (`localStorage`)**: 사용자 상태는 `w95.<feature>.v1` 네임스페이스 키로 저장합니다.

### 현재 완료 기준선 (v1 + 추가 폴리싱)

- ✅ **Phase 1~6 완료**: 시스템 셸, 디스플레이 등록 정보, 가상 FS(`C:\`), 제어판 전체(날짜/시간·디스플레이·키보드·마우스·네트워크·프린터·국가별 설정·소리·시스템·작업 표시줄), 지뢰 찾기, 카드놀이(`CARDS.DLL`), 그림판, 워드패드, 메모장, 계산기(일반), MS-DOS(`HBIOS-SYS`) + 도스 내장 한국 PC통신(`이야기 7.3`), IE 4.01(1997), `WINHLP32.EXE` 도움말
- ✅ **화면 보호기 9종**: 빈 화면, 별 우주, 날아다니는 창(`WINGDING.TTF`), 신비의 회오리, 곡선 및 색, 움직이는 글자, **3차원 파이프**(WebGL1 + 모자이크 디졸브 + 유타 주전자), **3차원 꽃피는 상자**(WebGL1 + 설정 대화상자), **3차원 미로**(WebGL1 + 정품 텍스처 + 미니맵 설정)
- ✅ **셸 픽셀 고증**: `explorer.exe` 정품 내 컴퓨터 아이콘 & `sysdm.cpl` 시스템 아이콘 분리, 작업 표시줄 시작 버튼 옆 구분선/그립 핸들, 바탕화면 `ILD_BLEND50` 디더 선택 및 `LVIS_FOCUSED` 점선 포커스

---

## 전체 구현 순서

| 단계         | 주제                                 | 핵심 산출물                                                                                          |      상태       |
| :----------- | :----------------------------------- | :--------------------------------------------------------------------------------------------------- | :-------------: |
| **Phase 7**  | OS 셸 · 탐색기 손맛 완성             | 드래그 다중 선택, 휴지통 드래그 삭제, 시스템 메뉴/줌 애니메이션, 2단 Windows 탐색기, 탐색기 클립보드 |     ✅ 완료     |
| **Phase 8**  | 클래식 앱 · 보조프로그램 확장        | 계산기 공학용 모드, 프리셀(`FreeCell`), 매체 재생기/CD 플레이어(Web Audio FM/MIDI)                   |     ⬜ 대기     |
| **Phase 9**  | 레트로 부팅 · 이스터에그 · 설정 확장 | BIOS POST 풀 부팅, BSOD(`C:\con\con`), 3차원 파이프 & 움직이는 글자 설정 대화상자                    |     ⬜ 대기     |
| **Phase 10** | 성능 최적화 · 접근성 · 최종 점검     | 코드 스플리팅(메인 번들 < 500 kB), 키보드 네비게이션 점검, 문서 동기화                               |     ⬜ 대기     |

---

## Phase 7. OS 셸 · 탐색기 손맛 완성

정품 Windows 95 데스크톱에서 가장 자주 체감되는 마우스·창·파일 조작 디테일을 끌어올리는 단계입니다.

### 7.1 바탕화면 / 탐색기 마키 드래그 다중 선택 & 휴지통 드래그 삭제 ✅

- **수정 파일**: `src/app.tsx`, `src/components/desktop-icon.tsx`, `src/apps/computer/computer-app.tsx`, `src/styles/shell.css`
- **세부 기능**:
  - 바탕화면 및 `내 컴퓨터` 빈 공간에서 마우스 드래그 시 정품 **1px 점선 선택 사각형(Marquee)** 표시 및 영역에 걸친 여러 아이콘 동시 선택
  - 선택된 파일/폴더 아이콘을 바탕화면의 **휴지통 아이콘 위로 드래그 앤 드롭**하면 휴지통 아이콘이 하이라이트되고, 놓을 때 실제 `moveToTrash` + 휴지통 사운드 재생
  - 다중 선택 상태에서 `Delete` 일괄 삭제 및 `Enter` 일괄 열기 지원

### 7.2 창 시스템 메뉴 & 최소화/복원 제목 표시줄 줌 애니메이션 ✅

- **신규 파일**: `src/components/window-system-menu.tsx`, `src/components/window-zoom-rect.tsx`
- **수정 파일**: `src/components/win95-window.tsx`, `src/app.tsx`, `src/styles/shell.css`
- **세부 기능**:
  - 창 왼쪽 위 아이콘 클릭(또는 `Alt+Space`), 작업 표시줄 창 버튼 우클릭 시 정품 시스템 메뉴(`복원(R) / 이동(M) / 크기(S) / 최소화(N) / 최대화(X) / 닫기(C) Alt+F4`) 표시
  - 창 아이콘 더블클릭 시 창 닫기(정품 Win95 동작)
  - 창 최소화/복원 시 창의 **제목 표시줄 캡션 바(`IDANI_CAPTION`)**가 작업 표시줄 버튼까지 축소·확대되며 날아가는 정품 애니메이션

### 7.3 Windows 탐색기 (`EXPLORER.EXE` 2단 트리 뷰) & 파일 클립보드 ✅

- **신규 파일**: `src/apps/explorer/explorer-app.tsx`, `src/apps/explorer/index.ts`, `src/fs/fs-clipboard.ts`, `src/styles/apps/explorer-tree.css`
- **수정 파일**: `src/apps/registry.ts`, `src/apps/computer/computer-app.tsx`, `src/fs/fs-provider.tsx`
- **세부 기능**:
  - `시작 → 프로그램 → Windows 탐색기` 등록: 좌측 `바탕 화면 → 내 컴퓨터 → C:\` 접기/펼치기(`+`/`-` 점선 트리) + 우측 파일 목록 + 리사이즈 가능한 중앙 분할바
  - `내 컴퓨터` 및 `Windows 탐색기`에서 `잘라내기(Ctrl+X) / 복사(Ctrl+C) / 붙여넣기(Ctrl+V)` 지원 (잘라내기 대기 중인 아이콘은 반투명 표시, 같은 폴더 붙여넣기 시 `복사본 - ...` 자동 명명)
- **수용 기준 (DoD)**:
  - 드래그 선택 사각형으로 아이콘 여러 개를 선택해 휴지통으로 끌어다 놓아 삭제할 수 있다.
  - 작업 표시줄 버튼 우클릭과 창 아이콘 클릭으로 시스템 메뉴가 열리고 최소화/복원 줌 애니메이션이 동작한다.
  - Windows 탐색기 좌측 트리에서 폴더를 전환하고 `Ctrl+C / Ctrl+V`로 파일을 다른 폴더에 복사할 수 있다.

---

## Phase 8. 클래식 앱 · 보조프로그램 확장

기존에 비활성화되어 있던 메뉴를 완성하고, Windows 95의 대표적인 즐길 거리 2종을 추가합니다.

### 8.1 계산기 공학용(`Scientific`) 모드 완성

- **수정 파일**: `src/apps/calculator/calculator-app.tsx`, `src/apps/calculator/engine.ts`, `src/styles/apps/calculator.css`, `src/i18n/translations.ts`
- **세부 기능**:
  - `보기 → 공학용(S)` 메뉴 활성화 및 창 크기 자동 전환(`일반용` ↔ `공학용`)
  - 진법 전환(`Hex / Dec / Oct / Bin`) 및 각도 단위(`Degrees / Radians / Grads`), `Inv` / `Hyp` 토글
  - 공학용 함수 버튼: `sin / cos / tan`, `ln / log`, `x^y / x^2 / x^3 / n!`, `pi`, `Exp`, 괄호 `(` `)`, 비트 연산(`And / Or / Xor / Lsh / Not / Mod`)

### 8.2 프리셀 (`FreeCell`) — `CARDS.DLL` 정품 리소스 재사용

- **신규 파일**: `src/apps/freecell/freecell-app.tsx`, `src/apps/freecell/engine.ts`, `src/apps/freecell/index.ts`, `src/styles/apps/freecell.css`
- **수정 파일**: `src/apps/registry.ts`, `src/i18n/translations.ts`
- **세부 기능**:
  - `시작 → 프로그램 → 게임 → 프리셀` 등록 (`startMenuGroup: 'games'`)
  - 이미 추출된 `public/solitaire/` 정품 `CARDS.DLL` 52장 카드 비트맵 그대로 활용
  - 상단 좌측 4개 프리셀 + 중앙 킹 아이콘(마우스 방향을 쳐다보는 정품 디테일) + 우측 4개 홈셀 + 하단 8열 캐스케이드
  - 정품 MS LCG 딜러 시드(`#1 ~ #32000` 게임 선택 대화상자), 슈퍼무브(빈 셀 수에 따른 다중 카드 이동), 자동 홈셀 올리기, 전적 저장(`w95.freecell.stats.v1`)

### 8.3 매체 재생기 / CD 플레이어 (`MPLAYER.EXE` / `CDPLAYER.EXE`)

- **신규 파일**: `src/apps/media-player/media-player-app.tsx`, `src/apps/media-player/synth-tracks.ts`, `src/apps/media-player/index.ts`, `src/styles/apps/media-player.css`
- **수정 파일**: `src/apps/registry.ts`, `src/i18n/translations.ts`
- **세부 기능**:
  - `시작 → 프로그램 → 보조프로그램 → 멀티미디어 → 매체 재생기` 등록
  - Web Audio API 기반 90년대 레트로 FM/MIDI 신스 트랙 내장(`Canyon` 스타일 업비트 트랙, `Passport` 스타일 재즈 트랙, 내장 Win95 WAV 효과음 팩 재생)
  - 정품 LCD 시간 표시(`00:00`), 재생/일시정지/정지/이전·다음 트랙/반복 버튼, 시크바, 사용자 로컬 `.mp3/.wav` 파일 열기 지원
- **수용 기준 (DoD)**:
  - 계산기 공학용 모드에서 16진수 변환(`Dec 255 → Hex FF`)과 삼각·로그·괄호 수식이 정확히 계산된다.
  - 프리셀에서 게임 번호 지정, 합법 수 검증, 자동 홈셀 이동, 승리 처리가 동작한다.
  - 매체 재생기에서 내장 신스 트랙과 로컬 오디오 파일을 재생·일시정지·탐색할 수 있다.

---

## Phase 9. 레트로 부팅 · 이스터에그 · 화면 보호기 설정 확장

90년대 PC 사용자가 겪었던 추억의 디테일을 완성하는 단계입니다.

### 9.1 Award BIOS POST → Windows 95 풀 부팅 시퀀스

- **신규 파일**: `src/components/bios-post-screen.tsx`
- **수정 파일**: `src/components/boot-screen.tsx`, `src/components/power-screen.tsx`, `src/app.tsx`
- **세부 기능**:
  - `전원 다시 켜기` 또는 시스템 재시작 시 짧은 **Award Modular BIOS v4.51PG** POST 화면(Energy Star 로고, Pentium 133MHz, 32768K RAM 카운트업, IDE 드라이브 감지) → `Starting Windows 95...` → 반응형 구름 부팅 화면으로 자연스럽게 연결
  - 아무 키나 클릭으로 즉시 건너뛰기 가능(반복 사용 시 번거로움 방지)

### 9.2 정품 Windows 95 블루스크린(BSOD) 이스터에그

- **신규 파일**: `src/components/bsod-screen.tsx`
- **수정 파일**: `src/apps/run/run-app.tsx`, `src/apps/msdos/dos-engine.ts`, `src/app.tsx`
- **세부 기능**:
  - `실행` 대화상자 또는 `MS-DOS 프롬프트`에서 유명한 Windows 95 치명적 버그 경로(`C:\con\con`, `con\con`) 입력 시 정품 파란색(`#0000aa`) + 회색 배지 `Windows` 치명적 예외 `0E` 블루스크린 표시
  - `계속하려면 아무 키나 누르십시오` 입력 시 `chord` 사운드와 함께 데스크톱으로 안전하게 복귀

### 9.3 화면 보호기 설정 대화상자 확장

- **신규 파일**: `src/apps/display-properties/pipes-settings-dialog.tsx`, `src/apps/display-properties/marquee-settings-dialog.tsx`
- **수정 파일**: `src/lib/pipes-3d-webgl.ts`, `src/lib/screensaver-engine.ts`, `src/apps/display-properties/display-properties-app.tsx`
- **세부 기능**:
  - **`3차원 파이프 설정`**(`w95.pipes.v1`): 파이프 개수(단일/다중), 조인트 스타일(혼합/원형/곡선/자동 순환), 표면(단색/캔디케인), 유타 주전자 빈도 옵션
  - **`움직이는 글자 설정`**(`w95.marquee.v1`): 표시 문구 직접 입력, 글자 색·배경 색, 속도 조절

---

## Phase 10. 성능 최적화 · 접근성 · 최종 점검

앱이 28개 이상으로 확장된 만큼 로딩 속도와 코드 품질을 프로덕션 수준으로 다듬는 단계입니다.

### 10.1 코드 스플리팅 & 초기 번들 경량화

- **수정 파일**: `src/apps/registry.ts`, `src/lib/screensaver-engine.ts`, `vite.config.ts`
- **세부 기능**:
  - WebGL 3D 화면 보호기 3종(`pipes-3d-webgl.ts`, `flower-box-webgl.ts`, `maze-3d-webgl.ts`)을 선택 시점에 동적 `import()`로 로드
  - 대형 앱(`internet-explorer`, `solitaire`, `freecell`, `paint`, `help`, `pc-comm`, `media-player`)을 `React.lazy` + `Suspense`로 분리해 초기 메인 청크를 **500 kB 미만**(Vite 청크 경고 0건)으로 축소

### 10.2 키보드 네비게이션 & 최종 문서 동기화

- **수정 파일**: `src/app.tsx`, `README.md`, `docs/roadmap.md`, `docs/roadmap-v2.md`
- **체크리스트**:
  - [ ] 바탕화면 아이콘 방향키(`↑↓←→`) 포커스 이동 및 `Space` / `Enter` / `F2` / `Delete` 일관 동작 확인
  - [ ] 모든 모달·설정 대화상자 `Esc` 닫기 및 `Enter` 기본 버튼 확인
  - [ ] `pnpm run lint` 오류 0건, `pnpm run build` 청크 경고 포함 0건 확인
  - [ ] `README.md` 기능 목록 및 스크린샷/실행 안내 최신화

---

## 추천 진행 순서

1. **체감 완성도 우선**: `Phase 7.1 (드래그 다중 선택 + 휴지통 드래그)` → `Phase 7.2 (시스템 메뉴 + 줌 애니메이션)`
2. **볼거리·놀거리 우선**: `Phase 8.2 (프리셀)` → `Phase 8.1 (공학용 계산기)` → `Phase 8.3 (매체 재생기)`
3. **성능·마무리**: `Phase 10.1 (코드 스플리팅)`은 어느 시점에 먼저 적용해도 독립적으로 안전합니다.
