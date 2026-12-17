import { FS_FOLDER_ID } from './types'

export type FsPointerDrop =
  | { kind: 'recycle' }
  | { kind: 'folder'; id: string }
  | { kind: 'self' }
  | { kind: 'blocked' }
  | { kind: 'none' }

/** Resolves a folder target (desktop or open folder) when dragging non-FS system items outside their window. */
export function readShortcutDropFolder(clientX: number, clientY: number): string | null {
  const drop = readFsPointerDrop(clientX, clientY, '__shortcut_source__')
  if (drop.kind === 'folder') return drop.id
  if (drop.kind === 'recycle' || drop.kind === 'blocked' || drop.kind === 'self') return null
  const hit = document.elementFromPoint(clientX, clientY)
  if (hit?.closest('.w95-workspace') && !hit.closest('.w95-window')) {
    return FS_FOLDER_ID.DESKTOP
  }
  return null
}

function folderIdFromIcon(icon: HTMLElement, dragId: string): FsPointerDrop | null {
  const owner = icon.dataset.fsId
  if (owner === dragId) return null
  if (icon.dataset.desktopDrop === 'recycle') return { kind: 'recycle' }
  if (icon.dataset.desktopDrop === 'folder' && owner) return { kind: 'folder', id: owner }
  return { kind: 'none' }
}

/** What is visually under the pointer, ignoring the icon being dragged. */
export function readFsPointerDrop(clientX: number, clientY: number, dragId: string): FsPointerDrop {
  const hit = document.elementFromPoint(clientX, clientY)
  if (!hit) return { kind: 'none' }

  const icon = hit.closest<HTMLElement>('[data-desktop-drop]')
  if (icon) {
    const fromIcon = folderIdFromIcon(icon, dragId)
    if (fromIcon) return fromIcon
  }

  const openFolder = hit.closest<HTMLElement>('[data-drop-folder]')
  const folderId = openFolder?.getAttribute('data-drop-folder')
  if (folderId === dragId) return { kind: 'self' }
  if (folderId) return { kind: 'folder', id: folderId }

  if (hit.closest('.w95-window')) return { kind: 'blocked' }
  return { kind: 'none' }
}

export function clearFsDropHighlight(): void {
  document
    .querySelectorAll('.w95-shell-app--drop-target, .w95-grid-icon--drop-target')
    .forEach((el) => {
      el.classList.remove('w95-shell-app--drop-target', 'w95-grid-icon--drop-target')
    })
}

export function paintFsDropHighlight(clientX: number, clientY: number, drop: FsPointerDrop): void {
  clearFsDropHighlight()
  if (drop.kind !== 'folder') return
  const hit = document.elementFromPoint(clientX, clientY)
  if (!hit) return

  const grid = hit.closest<HTMLElement>('.w95-grid-icon[data-fs-id]')
  if (grid?.dataset.fsId === drop.id) {
    grid.classList.add('w95-grid-icon--drop-target')
    return
  }

  const shell = hit.closest<HTMLElement>('[data-drop-folder]')
  if (shell?.getAttribute('data-drop-folder') === drop.id) {
    shell.classList.add('w95-shell-app--drop-target')
  }
}
