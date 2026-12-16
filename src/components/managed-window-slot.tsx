import { memo, Suspense, useCallback } from 'react'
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

export const ManagedWindowSlot = memo(function ManagedWindowSlot({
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

  const handleFocus = useCallback(() => onFocusWindow(windowId), [onFocusWindow, windowId])
  const handleClose = useCallback(() => onCloseWindow(windowId), [onCloseWindow, windowId])
  const handleMinimize = useCallback(() => onMinimizeWindow(windowId), [onMinimizeWindow, windowId])
  const handleToggleMaximize = useCallback(
    () => onToggleMaximizeWindow(windowId),
    [onToggleMaximizeWindow, windowId],
  )
  const handleMove = useCallback(
    (x: number, y: number) => onMoveWindow(windowId, x, y),
    [onMoveWindow, windowId],
  )
  const handleResizeRect = useCallback(
    (x: number, y: number, w: number, h: number) => onResizeWindowRect(windowId, x, y, w, h),
    [onResizeWindowRect, windowId],
  )
  const handleOpenSysMenu = useCallback(
    (pos: { x: number; y: number; source: 'icon' | 'titlebar' }) =>
      onOpenSystemMenuForWindow(windowId, pos),
    [onOpenSystemMenuForWindow, windowId],
  )
  const handleKbDone = useCallback(
    () => onKeyboardActionDoneForWindow(windowId),
    [onKeyboardActionDoneForWindow, windowId],
  )
  const handleSetTitle = useCallback(
    (nextTitle: string) => setWindowTitle(windowId, nextTitle),
    [setWindowTitle, windowId],
  )
  const handleResize = useCallback(
    (w: number, h: number) => resizeWindow(windowId, w, h),
    [resizeWindow, windowId],
  )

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
      onFocus={handleFocus}
      onClose={handleClose}
      onMinimize={handleMinimize}
      onToggleMaximize={handleToggleMaximize}
      onMove={handleMove}
      onResize={handleResizeRect}
      onOpenSystemMenu={handleOpenSysMenu}
      onCloseSystemMenu={onCloseSystemMenu}
      onKeyboardActionDone={handleKbDone}
    >
      <Suspense fallback={null}>
        <AppWindow
          windowId={windowId}
          appId={win.appId}
          launchParams={win.launchParams}
          close={handleClose}
          openApp={openApp}
          openFsNode={openFsNode}
          setTitle={handleSetTitle}
          resize={handleResize}
          installedApps={INSTALLED_APPS}
        />
      </Suspense>
    </Win95Window>
  )
})
