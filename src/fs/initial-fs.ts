import { FS_FOLDER_ID, type FsNode, type FsSnapshot } from './types'

const README_TEXT = `Welcome to Windows 95.

This Readme.txt file was created by Setup.
`

const WELCOME_KO = `Windows 95에 오신 것을 환영합니다.

이 문서는 가상 파일 시스템에 저장됩니다.
메모장이나 워드패드에서 편집한 뒤 저장해 보세요.
`

function folder(
  id: string,
  parentId: string | null,
  name: string,
  createdAt: number,
): FsNode {
  return {
    id,
    parentId,
    name,
    kind: 'folder',
    content: '',
    createdAt,
    updatedAt: createdAt,
    size: 0,
  }
}

function file(
  id: string,
  parentId: string,
  name: string,
  kind: FsNode['kind'],
  content: string,
  createdAt: number,
): FsNode {
  const size = new TextEncoder().encode(content).length
  return {
    id,
    parentId,
    name,
    kind,
    content,
    createdAt,
    updatedAt: createdAt,
    size,
  }
}

export function createInitialFsSnapshot(): FsSnapshot {
  const t = Date.UTC(1995, 7, 24, 12, 0, 0)

  const nodes: Record<string, FsNode> = {
    [FS_FOLDER_ID.TRASH]: folder(FS_FOLDER_ID.TRASH, null, 'Recycle Bin', t),
    [FS_FOLDER_ID.C_DRIVE]: folder(FS_FOLDER_ID.C_DRIVE, null, 'C:', t),
    [FS_FOLDER_ID.WINDOWS]: folder(FS_FOLDER_ID.WINDOWS, FS_FOLDER_ID.C_DRIVE, 'Windows', t),
    [FS_FOLDER_ID.MY_DOCUMENTS]: folder(
      FS_FOLDER_ID.MY_DOCUMENTS,
      FS_FOLDER_ID.C_DRIVE,
      'My Documents',
      t,
    ),
    [FS_FOLDER_ID.DESKTOP]: folder(FS_FOLDER_ID.DESKTOP, FS_FOLDER_ID.C_DRIVE, 'Desktop', t),
    'fs:c:windows:readme': file(
      'fs:c:windows:readme',
      FS_FOLDER_ID.WINDOWS,
      'Readme.txt',
      'text',
      README_TEXT,
      t,
    ),
    'fs:c:my-documents:welcome': file(
      'fs:c:my-documents:welcome',
      FS_FOLDER_ID.MY_DOCUMENTS,
      '환영합니다.txt',
      'text',
      WELCOME_KO,
      t,
    ),
    'fs:c:my-documents:letter': file(
      'fs:c:my-documents:letter',
      FS_FOLDER_ID.MY_DOCUMENTS,
      'Letter.txt',
      'text',
      'Dear friend,\r\n\r\nEdit and save me in Notepad.\r\n',
      t,
    ),
  }

  return { version: 1, nodes }
}