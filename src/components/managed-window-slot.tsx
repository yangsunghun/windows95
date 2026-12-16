import { Suspense } from 'react'
import { INSTALLED_APPS, type AppId } from '../apps/registry'
import type { AppLaunchParams, AppModule } from '../apps/types'
import type { ManagedWindow } from '../hooks/use-window-manager'
import { Win95Window } from './win95-window'

export type ManagedWindowKeyboardAction = {
  windowId: string
  kind: 'move' | 'size'
  token: number
}

type Props = {
  win: ManagedWindow
  app: AppModule<AppId>
  title: string
  active: boolean
  keyboardAction: ManagedWindowKeyboardAction | null
  onFocusWindow: (windowId: string) => void
  onCloseWindow: (windowId: string) => void
  onMinimizeWindow: (windowId: string) => void
  onToggleMaximizeWindow: (windowId: string) => void
  onMoveWindow: (windowId: string, x: number, y: number) => void
  onResizeWindowRect: (windowId: string, x: number, y: number, w: number, h: number) => void
  onOpenSystemMenuForWindow: (
    windowId: string,
    pos: { x: number; y: number; source: 'icon' | 'titlebar' },
  ) => void
  onCloseSystemMenu: () => void
  onKeyboardActionDoneForWindow: (windowId: string) => void
  openApp: (appId: string, params?: AppLaunchParams) => void
  openFsNode: (nodeId: string) => void
  setWindowTitle: (windowId: string, title: string) => void
  resizeWindow: (windowId: string, width: number, height: number) => void
}

export function ManagedWindowSlot({
  win,
  app,
  title,
  active,
  keyboardAction,
  onFocusWindow,
  onCloseWindow,
  onMinimizeWindow,
  onToggleMaximizeWindow,
  onMoveWindow,
  onResizeWindowRect,
  onOpenSystemMenuForWindow,
  onCloseSystemMenu,
  onKeyboardActionDoneForWindow,
  openApp,
  openFsNode,
  setWindowTitle,
  resizeWindow,
}: Props) {
  const { windowId } = win
  const AppWindow = app.Window
  const smallIcon = app.smallIconSrc ?? app.iconSrc

  return (
    <Win95Window
      windowId={windowId}
      title={title}
      iconSrc={app.hideTitleIcon ? undefined : smallIcon}
      x={win.x}
      y={win.y}
      width={win.width}
      height={win.height}
      zIndex={win.zIndex}
      active={active}
      maximized={win.maximized}
      resizable={app.resizable}
      minWidth={app.minWidth}
      minHeight={app.minHeight}
      noBodyPadding={app.noBodyPadding}
      hideMinMax={app.hideMinMax}
      keyboardAction={keyboardAction}
      onFocus={() => onFocusWindow(windowId)}
      onClose={() => onCloseWindow(windowId)}
      onMinimize={() => onMinimizeWindow(windowId)}
      onToggleMaximize={() => onToggleMaximizeWindow(windowId)}
      onMove={(x, y) => onMoveWindow(windowId, x, y)}
      onResize={(x, y, w, h) => onResizeWindowRect(windowId, x, y, w, h)}
      onOpenSystemMenu={(pos) => onOpenSystemMenuForWindow(windowId, pos)}
      onCloseSystemMenu={onCloseSystemMenu}
      onKeyboardActionDone={() => onKeyboardActionDoneForWindow(windowId)}
    >
      <Suspense fallback={null}>
        <AppWindow
          windowId={windowId}
          appId={win.appId}
          launchParams={win.launchParams}
          close={() => onCloseWindow(windowId)}
          openApp={openApp}
          openFsNode={openFsNode}
          setTitle={(nextTitle) => setWindowTitle(windowId, nextTitle)}
          resize={(w, h) => resizeWindow(windowId, w, h)}
          installedApps={INSTALLED_APPS}
        />
      </Suspense>
    </Win95Window>
  )
}
