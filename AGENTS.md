# AGENTS.md

Guidelines for AI agents and contributors working on this Windows 95 recreation (`d:\React\windows95`).

## 1. Tech Stack & Verification

- **Stack**: React 19.3 + TypeScript + Vite 8 (Rolldown) + official **React Compiler** (`babel-plugin-react-compiler`) + Pure CSS (zero external UI or 3D libraries).
- **Commands**:
  - `pnpm run lint` — Full ESLint check (includes `eslint-plugin-react-hooks` v7 React Compiler compatibility rules).
  - `pnpm run build` — TypeScript typecheck (`tsc -b`) + Vite production build with React Compiler.
- Always run `pnpm run lint` and `pnpm run build` after non-trivial changes and verify 0 errors before finishing.
- Never run `git commit` unless explicitly asked.

---

## 2. Modern React 19 & React Compiler Patterns

- **Rely on React Compiler** ([vite.config.ts](vite.config.ts)):
  - Do **not** add boilerplate `React.memo`, `useMemo`, or `useCallback` for routine JSX, derived values, or inline event handlers.
  - Keep render logic pure: never read or write `ref.current` during render, never mutate props/state in place, and never bypass React Compiler ESLint rules with `eslint-disable`.
  - Keep manual `useCallback` / `useMemo` only when required by an explicit non-React boundary or effect dependency invariant.
- **Prefer State Colocation over Lifting State**:
  - Keep high-frequency state (timers like `TaskbarClock`, transient hover/drag/input state) inside the smallest leaf component that owns it—never in root `src/app.tsx`.
- **Use React 19 Native APIs**:
  - Render `<MyContext value={value}>` directly (do not use `<MyContext.Provider>`).
  - Read context with `use(MyContext)` (do not use `useContext`).
  - Pass `ref` directly as a prop (do not use `forwardRef`).
- **Use `useSyncExternalStore` for External Stores**:
  - Any module-level store or `localStorage`-backed subscription (e.g., `src/fs/fs-clipboard.ts`, `src/lib/recent-docs.ts`, `src/lib/taskbar-settings.ts`, `src/lib/sound-engine.ts`) must expose its hook via `useSyncExternalStore(subscribe, getSnapshot)`—never manual `useState + useEffect` listener registration.
- **No-op State Guards**:
  - In state updaters (`setState((prev) => ...)`), return `prev` unchanged if values did not change (e.g., `setWindowTitle`, `resizeWindow`, `moveWindow` in `src/hooks/use-window-manager.ts`) to prevent unnecessary re-renders and effect loops.
- **Globally Unique React Keys**:
  - Never use a bare FS node ID as a React `key` if the same node can appear in multiple tree branches (e.g., `Desktop` vs `C:\Desktop`). Always prefix keys by branch/path.

---

## 3. Code-Splitting & Runtime Efficiency

- **Lazy-load Apps**:
  - Register all on-demand apps in `src/apps/*/index.ts` using `lazyApp()` from `src/apps/types.ts` (keep eager only for boot-critical UI like `welcome`).
  - Render lazy app windows inside `<Suspense fallback={null}>` (`src/components/managed-window-slot.tsx`).
- **Lazy-load Heavy Engines**:
  - Heavy WebGL/canvas engines (such as `src/lib/pipes-3d-webgl.ts`, `flower-box-webgl.ts`, `maze-3d-webgl.ts`) must be loaded via dynamic `import()` with a `cancelled` cleanup guard so rapid unmount/switch cannot leak animations.
- **Debounce Heavy Persistence**:
  - When persisting large `localStorage` snapshots (e.g., virtual filesystem with base64 Paint images in `src/fs/fs-provider.tsx`), skip the initial-mount write, debounce updates (~250ms), and flush synchronously on `beforeunload` and unmount.
- **No Dead Code or Dead CSS**:
  - Every `w95-*` class used in TSX must exist in `src/styles/`. When replacing or unifying UI, delete the obsolete CSS rules and helper functions immediately.

---

## 4. Shared UI Components & Zero Duplication

Always reuse existing shared components instead of hand-rolling markup or duplicating styles:

- **Dialogs & Modals**:
  - Use `Win95Dialog`, `Win95Alert`, and `Win95RenameDialog` (portaled to `document.body`).
  - **Never** use native browser popups (`window.alert`, `window.confirm`, `window.prompt`).
  - **Never** invent ad-hoc modal wrappers or classes (e.g., `.w95-modal-backdrop`).
- **Shell Chrome**:
  - Use `Win95Window` for windows, `Win95Menubar` for menu bars (use `checked: boolean` for checkmarks—never prepend `'✓ '` strings to labels), and `Win95Rebar*` (`src/components/win95-rebar.tsx`, `src/styles/rebar.css`) for IE 4.01 Rebar chrome shared across Internet Explorer, Windows Explorer, and My Computer/Folder windows.
- **Form Controls**:
  - Use `Win95Button`, `Win95Checkbox`, `Win95Radio`, `Win95Select`, `Win95Listbox`, `Win95Tabs`, `Win95PropertySheet`, and `<fieldset className="w95-fieldset">`.
  - Avoid raw `<select>` elements or unstyled native inputs/fieldsets.
- **Crisp Pixel Art Over Blurry Text Glyphs**:
  - Use pixel-exact SVG glyphs (`shapeRendering="crispEdges"`, integer pixel coordinates) or authentic extracted Windows 95 bitmaps (`public/icons/`, `public/explorer/`, `public/ie/`) rather than Unicode text symbols (`▾`, `×`, `•`, `✓`).
- **Single Source of Truth for Domain Helpers**:
  - Put shared formatters/lists in shared modules (e.g., `src/fs/fs-format.ts`, `src/apps/control-panel/applets.ts`) rather than copying them across apps.
- **No Stubbed Menu Items**:
  - Do not wire menu options (such as View modes, Select All, or Undo) without implementing their actual behavior.

---

## 5. Windows 95 Era Consistency & Localization

- **Era Baseline**: Windows 95 with the **1997 Internet Explorer 4.01 Desktop Update** (unified IE/Explorer Rebar toolbar, Quick Launch taskbar).
- **i18n**: Support both English and Korean in `src/i18n/translations.ts` (except historically Korean-only services such as PC-Comm Hitel/Chollian/Nownuri).
- **UI Copy Rules**:
  - Never mention `"React"` in user-facing UI titles or copy.
  - Never use em dashes (`—`) in Windows 95 UI text.
  - Use official Korean 3D screensaver names (`3차원 파이프`, `3차원 꽃피는 상자`, `3차원 미로`) without `(OpenGL)` suffixes.
- **Storage**: Namespace all `localStorage` keys under `w95.*`.
