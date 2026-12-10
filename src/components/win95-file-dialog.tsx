import { useMemo, useState } from 'react'
import type { TranslationKey } from '../i18n/translations'
import { FS_FOLDER_ID } from '../fs'
import { formatPathLabel } from '../fs/fs-path'
import { iconSrcForFsNode } from '../fs/fs-launch'
import type { FsNode } from '../fs/types'
import { useFs } from '../fs/use-fs'
import { useI18n } from '../i18n/use-i18n'
import { Win95Button } from './win95-button'
import { CloseGlyph } from './win95-window'

export type FileDialogFilter = {
  labelKey: TranslationKey
  extensions: string[]
}

type BodyProps = {
  mode: 'open' | 'save'
  title: string
  initialFolderId: string
  defaultFileName: string
  filters?: FileDialogFilter[]
  onCancel: () => void
  onOpen: (nodeId: string) => void
  onSave: (folderId: string, fileName: string) => void
}

type Props = Omit<BodyProps, 'initialFolderId' | 'defaultFileName'> & {
  open: boolean
  initialFolderId?: string
  defaultFileName?: string
}

function matchesFilter(name: string, extensions: string[]): boolean {
  const lower = name.toLowerCase()
  return extensions.some((ext) => lower.endsWith(ext.startsWith('.') ? ext : `.${ext}`))
}

function Win95FileDialogBody({
  mode,
  title,
  initialFolderId,
  defaultFileName,
  filters,
  onCancel,
  onOpen,
  onSave,
}: BodyProps) {
  const { t } = useI18n()
  const { listChildren, nodes, readNode } = useFs()
  const [folderId, setFolderId] = useState(initialFolderId)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [fileName, setFileName] = useState(defaultFileName)

  const activeFilter = filters?.[0]

  const showParent = useMemo(() => {
    const folder = readNode(folderId)
    return Boolean(folder?.parentId && folderId !== FS_FOLDER_ID.C_DRIVE)
  }, [folderId, readNode])

  const entries = useMemo(() => {
    return listChildren(folderId).filter((node) => {
      if (node.kind === 'folder') return true
      if (mode === 'save') return true
      if (!activeFilter) return true
      return matchesFilter(node.name, activeFilter.extensions)
    })
  }, [activeFilter, folderId, listChildren, mode])

  const pathLabel = formatPathLabel(folderId, nodes)

  const enterFolder = (node: FsNode) => {
    setFolderId(node.id)
    setSelectedId(null)
  }

  const goParent = () => {
    const parent = readNode(folderId)?.parentId
    if (parent) {
      setFolderId(parent)
      setSelectedId(null)
    }
  }

  const confirm = () => {
    if (mode === 'open') {
      if (!selectedId) return
      const node = readNode(selectedId)
      if (!node || node.kind === 'folder') return
      onOpen(selectedId)
      return
    }
    const trimmed = fileName.trim()
    if (!trimmed) return
    onSave(folderId, trimmed)
  }

  return (
    <div className="w95-shutdown-backdrop" role="presentation" onMouseDown={onCancel}>
      <div
        className="w95-file-dialog w95-window-frame"
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="w95-window__inside">
          <div className="w95-titlebar">
            <div className="w95-titlebar__label">
              <span>{title}</span>
            </div>
            <div className="w95-titlebar__controls">
              <button
                type="button"
                className="w95-titlebtn w95-bevel-out"
                aria-label="close"
                onClick={onCancel}
              >
                <CloseGlyph />
              </button>
            </div>
          </div>

          <div className="w95-body w95-file-dialog__body">
            <div className="w95-file-dialog__path w95-bevel-in">{pathLabel}</div>

            <div className="w95-file-dialog__list w95-bevel-in" role="listbox" aria-label={title}>
              {showParent ? (
                <button
                  type="button"
                  className="w95-file-dialog__row"
                  onDoubleClick={goParent}
                  onClick={() => setSelectedId(null)}
                >
                  <img src="/icons/folder-documents.png" alt="" width={16} height={16} draggable={false} />
                  <span>..</span>
                </button>
              ) : null}
              {entries.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  role="option"
                  aria-selected={selectedId === node.id}
                  className={`w95-file-dialog__row${selectedId === node.id ? ' w95-file-dialog__row--selected' : ''}`}
                  onDoubleClick={() => {
                    if (node.kind === 'folder') enterFolder(node)
                    else if (mode === 'open') onOpen(node.id)
                  }}
                  onClick={() => {
                    setSelectedId(node.id)
                    if (node.kind !== 'folder') setFileName(node.name)
                  }}
                >
                  <img src={iconSrcForFsNode(node)} alt="" width={16} height={16} draggable={false} />
                  <span>{node.name}</span>
                </button>
              ))}
            </div>

            <label className="w95-file-dialog__name-row">
              <span>
                {mode === 'open' ? t('fileDialog.fileNameOpen') : t('fileDialog.fileNameSave')}
              </span>
              <input
                type="text"
                className="w95-input w95-bevel-in"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                readOnly={mode === 'open'}
              />
            </label>

            {activeFilter ? (
              <div className="w95-file-dialog__filter-row">
                <span>{t('fileDialog.filesOfType')}</span>
                <span className="w95-bevel-in w95-file-dialog__filter-value">
                  {t(activeFilter.labelKey)}
                </span>
              </div>
            ) : null}

            <div className="w95-file-dialog__actions">
              <Win95Button className="w95-btn--default" onClick={confirm}>
                {t('common.ok')}
              </Win95Button>
              <Win95Button onClick={onCancel}>{t('common.cancel')}</Win95Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Win95FileDialog({
  open,
  mode,
  title,
  initialFolderId = FS_FOLDER_ID.MY_DOCUMENTS,
  defaultFileName = '',
  filters,
  onCancel,
  onOpen,
  onSave,
}: Props) {
  if (!open) return null

  return (
    <Win95FileDialogBody
      key={`${mode}:${initialFolderId}:${defaultFileName}`}
      mode={mode}
      title={title}
      initialFolderId={initialFolderId}
      defaultFileName={defaultFileName}
      filters={filters}
      onCancel={onCancel}
      onOpen={onOpen}
      onSave={onSave}
    />
  )
}