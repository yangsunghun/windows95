import { useMemo, useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Dialog } from '../../components/win95-dialog'
import { Win95Select } from '../../components/win95-select'
import { Win95UpDown } from '../../components/win95-updown'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import {
  COLOR_SCHEME_OPTIONS,
  deriveBevelFromFace,
  getBaseTokensForScheme,
  isBuiltinColorSchemeId,
  resolveThemeTokens,
  WIN95_APPEARANCE_FONT_SIZES,
  WIN95_APPEARANCE_FONTS,
  type BuiltinColorSchemeId,
  type ColorSchemeId,
  type CustomColorScheme,
  type DisplaySettings,
  type ThemeTokens,
} from '../../theme/display-settings'
import { AppearancePreview, type AppearanceItemId } from './appearance-preview'
import { ColorPickerButton } from './color-picker-button'

const SCHEME_LABEL_KEYS: Record<BuiltinColorSchemeId, TranslationKey> = {
  standard: 'display.scheme.standard',
  brick: 'display.scheme.brick',
  desert: 'display.scheme.desert',
  eggplant: 'display.scheme.eggplant',
  'high-contrast-black': 'display.scheme.highContrast',
  'high-contrast-white': 'display.scheme.highContrastWhite',
  lilac: 'display.scheme.lilac',
  maple: 'display.scheme.maple',
  marine: 'display.scheme.marine',
  plum: 'display.scheme.plum',
  pumpkin: 'display.scheme.pumpkin',
  'rainy-day': 'display.scheme.rainyDay',
  rose: 'display.scheme.rose',
  slate: 'display.scheme.slate',
  spruce: 'display.scheme.spruce',
  storm: 'display.scheme.storm',
  wheat: 'display.scheme.wheat',
}

const APPEARANCE_ITEMS: readonly {
  id: AppearanceItemId
  labelKey: TranslationKey
  sizeRange?: readonly [number, number]
  hasColor: boolean
  hasFont: boolean
  hasFontColor: boolean
}[] = [
  { id: 'desktop', labelKey: 'display.item.desktop', hasColor: true, hasFont: false, hasFontColor: false },
  { id: '3d-objects', labelKey: 'display.item.3dObjects', hasColor: true, hasFont: false, hasFontColor: true },
  {
    id: 'active-title',
    labelKey: 'display.item.activeTitle',
    sizeRange: [16, 28],
    hasColor: true,
    hasFont: true,
    hasFontColor: true,
  },
  {
    id: 'inactive-title',
    labelKey: 'display.item.inactiveTitle',
    sizeRange: [16, 28],
    hasColor: true,
    hasFont: true,
    hasFontColor: true,
  },
  { id: 'window', labelKey: 'display.item.window', hasColor: true, hasFont: false, hasFontColor: true },
  {
    id: 'menu',
    labelKey: 'display.item.menu',
    sizeRange: [16, 26],
    hasColor: true,
    hasFont: true,
    hasFontColor: true,
  },
  {
    id: 'selected-items',
    labelKey: 'display.item.selectedItems',
    sizeRange: [16, 26],
    hasColor: true,
    hasFont: true,
    hasFontColor: true,
  },
  { id: 'message-box', labelKey: 'display.item.messageBox', hasColor: false, hasFont: true, hasFontColor: true },
  {
    id: 'scrollbar',
    labelKey: 'display.item.scrollbar',
    sizeRange: [12, 24],
    hasColor: false,
    hasFont: false,
    hasFontColor: false,
  },
  {
    id: 'active-border',
    labelKey: 'display.item.activeBorder',
    sizeRange: [1, 4],
    hasColor: true,
    hasFont: false,
    hasFontColor: false,
  },
  {
    id: 'inactive-border',
    labelKey: 'display.item.inactiveBorder',
    sizeRange: [1, 4],
    hasColor: true,
    hasFont: false,
    hasFontColor: false,
  },
]

type Props = {
  draft: DisplaySettings
  customSchemes: readonly CustomColorScheme[]
  onSelectScheme: (scheme: ColorSchemeId) => void
  onPatchTokens: (patch: Partial<ThemeTokens>) => void
  onSaveCustomScheme: (name: string, tokens: ThemeTokens) => void
  onDeleteCustomScheme: (schemeId: `custom:${string}`) => void
}

export function DisplayAppearanceTab({
  draft,
  customSchemes,
  onSelectScheme,
  onPatchTokens,
  onSaveCustomScheme,
  onDeleteCustomScheme,
}: Props) {
  const { locale, t } = useI18n()
  const [selectedItem, setSelectedItem] = useState<AppearanceItemId>('desktop')
  const [saveDialogOpen, setSaveDialogOpen] = useState(false)
  const [saveName, setSaveName] = useState('')

  const tokens = useMemo(
    () => resolveThemeTokens(draft, customSchemes),
    [customSchemes, draft],
  )

  const itemSpec = APPEARANCE_ITEMS.find((entry) => entry.id === selectedItem) ?? APPEARANCE_ITEMS[0]

  const schemeOptions = useMemo(() => {
    const builtins = COLOR_SCHEME_OPTIONS.map((id) => ({
      value: id as ColorSchemeId,
      label: t(SCHEME_LABEL_KEYS[id]),
    }))
    const customs = customSchemes.map((entry) => ({
      value: entry.id as ColorSchemeId,
      label: entry.name,
    }))
    return [...builtins, ...customs].sort((a, b) => a.label.localeCompare(b.label, locale))
  }, [customSchemes, locale, t])

  const getItemSize = (): number | null => {
    switch (selectedItem) {
      case 'active-title':
      case 'inactive-title':
        return tokens.titlebarHeight
      case 'menu':
      case 'selected-items':
        return tokens.menuHeight
      case 'scrollbar':
        return tokens.scrollbarSize
      case 'active-border':
      case 'inactive-border':
        return tokens.borderSize
      default:
        return null
    }
  }

  const setItemSize = (nextVal: number) => {
    if (!itemSpec.sizeRange) return
    const [min, max] = itemSpec.sizeRange
    const clamped = Math.max(min, Math.min(max, nextVal))
    switch (selectedItem) {
      case 'active-title':
      case 'inactive-title':
        onPatchTokens({ titlebarHeight: clamped })
        break
      case 'menu':
      case 'selected-items':
        onPatchTokens({ menuHeight: clamped })
        break
      case 'scrollbar':
        onPatchTokens({ scrollbarSize: clamped })
        break
      case 'active-border':
      case 'inactive-border':
        onPatchTokens({ borderSize: clamped })
        break
    }
  }

  const getItemColor = (): string => {
    switch (selectedItem) {
      case 'desktop':
        return tokens.desktop
      case '3d-objects':
      case 'active-border':
      case 'inactive-border':
        return tokens.face
      case 'active-title':
        return tokens.title
      case 'inactive-title':
        return tokens.titleInactive
      case 'window':
        return tokens.windowBg
      case 'menu':
        return tokens.menuBg
      case 'selected-items':
        return tokens.selectedBg
      default:
        return tokens.face
    }
  }

  const setItemColor = (hex: string) => {
    switch (selectedItem) {
      case 'desktop':
        onPatchTokens({ desktop: hex })
        break
      case '3d-objects':
      case 'active-border':
      case 'inactive-border': {
        const bevel = deriveBevelFromFace(hex)
        onPatchTokens({
          face: hex,
          light: bevel.light,
          highlight: bevel.highlight,
          shadow: bevel.shadow,
        })
        break
      }
      case 'active-title':
        onPatchTokens({ title: hex })
        break
      case 'inactive-title':
        onPatchTokens({ titleInactive: hex })
        break
      case 'window':
        onPatchTokens({ windowBg: hex })
        break
      case 'menu':
        onPatchTokens({ menuBg: hex })
        break
      case 'selected-items':
        onPatchTokens({ selectedBg: hex })
        break
    }
  }

  const getFontProps = () => {
    switch (selectedItem) {
      case 'active-title':
        return {
          font: tokens.titleFont,
          size: tokens.titleFontSize,
          color: tokens.titleText,
          bold: tokens.titleFontBold,
          italic: tokens.titleFontItalic,
        }
      case 'inactive-title':
        return {
          font: tokens.titleFont,
          size: tokens.titleFontSize,
          color: tokens.titleInactiveText,
          bold: tokens.titleFontBold,
          italic: tokens.titleFontItalic,
        }
      case 'menu':
        return {
          font: tokens.menuFont,
          size: tokens.menuFontSize,
          color: tokens.menuText,
          bold: tokens.menuFontBold,
          italic: tokens.menuFontItalic,
        }
      case 'selected-items':
        return {
          font: tokens.menuFont,
          size: tokens.menuFontSize,
          color: tokens.selectedText,
          bold: tokens.menuFontBold,
          italic: tokens.menuFontItalic,
        }
      case 'message-box':
        return {
          font: tokens.messageFont,
          size: tokens.messageFontSize,
          color: tokens.messageText,
          bold: tokens.messageFontBold,
          italic: tokens.messageFontItalic,
        }
      case 'window':
        return {
          font: '',
          size: 8,
          color: tokens.windowText,
          bold: false,
          italic: false,
        }
      case '3d-objects':
        return {
          font: '',
          size: 8,
          color: tokens.dark,
          bold: false,
          italic: false,
        }
      default:
        return {
          font: '',
          size: 8,
          color: tokens.dark,
          bold: false,
          italic: false,
        }
    }
  }

  const fontProps = getFontProps()

  const setFontFamily = (font: string) => {
    if (selectedItem === 'active-title' || selectedItem === 'inactive-title') {
      onPatchTokens({ titleFont: font })
    } else if (selectedItem === 'menu' || selectedItem === 'selected-items') {
      onPatchTokens({ menuFont: font })
    } else if (selectedItem === 'message-box') {
      onPatchTokens({ messageFont: font })
    }
  }

  const setFontSize = (size: number) => {
    if (selectedItem === 'active-title' || selectedItem === 'inactive-title') {
      onPatchTokens({ titleFontSize: size })
    } else if (selectedItem === 'menu' || selectedItem === 'selected-items') {
      onPatchTokens({ menuFontSize: size })
    } else if (selectedItem === 'message-box') {
      onPatchTokens({ messageFontSize: size })
    }
  }

  const setFontColor = (hex: string) => {
    switch (selectedItem) {
      case 'active-title':
        onPatchTokens({ titleText: hex })
        break
      case 'inactive-title':
        onPatchTokens({ titleInactiveText: hex })
        break
      case 'menu':
        onPatchTokens({ menuText: hex })
        break
      case 'selected-items':
        onPatchTokens({ selectedText: hex })
        break
      case 'message-box':
        onPatchTokens({ messageText: hex })
        break
      case 'window':
        onPatchTokens({ windowText: hex })
        break
      case '3d-objects':
        onPatchTokens({ dark: hex })
        break
    }
  }

  const toggleBold = () => {
    if (selectedItem === 'active-title' || selectedItem === 'inactive-title') {
      onPatchTokens({ titleFontBold: !tokens.titleFontBold })
    } else if (selectedItem === 'menu' || selectedItem === 'selected-items') {
      onPatchTokens({ menuFontBold: !tokens.menuFontBold })
    } else if (selectedItem === 'message-box') {
      onPatchTokens({ messageFontBold: !tokens.messageFontBold })
    }
  }

  const toggleItalic = () => {
    if (selectedItem === 'active-title' || selectedItem === 'inactive-title') {
      onPatchTokens({ titleFontItalic: !tokens.titleFontItalic })
    } else if (selectedItem === 'menu' || selectedItem === 'selected-items') {
      onPatchTokens({ menuFontItalic: !tokens.menuFontItalic })
    } else if (selectedItem === 'message-box') {
      onPatchTokens({ messageFontItalic: !tokens.messageFontItalic })
    }
  }

  const itemSize = getItemSize()
  const isCustomSelected = !isBuiltinColorSchemeId(draft.scheme)

  const openSaveDialog = () => {
    const currentLabel =
      schemeOptions.find((opt) => opt.value === draft.scheme)?.label ??
      getBaseTokensForScheme(draft.scheme, customSchemes).desktop
    setSaveName(isCustomSelected ? currentLabel : '')
    setSaveDialogOpen(true)
  }

  const submitSaveScheme = () => {
    const trimmed = saveName.trim()
    if (!trimmed) return
    onSaveCustomScheme(trimmed, tokens)
    setSaveDialogOpen(false)
  }

  return (
    <div className="w95-display-appearance-tab">
      <AppearancePreview tokens={tokens} onSelectItem={setSelectedItem} />

      <div className="w95-appr-controls">
        {/* Row 1: Scheme + Save As... + Delete */}
        <div className="w95-appr-row w95-appr-row--scheme">
          <div className="w95-appr-field w95-appr-field--grow">
            <label htmlFor="w95-appr-scheme" className="w95-appr-label">
              {t('display.appr.scheme')}
            </label>
            <Win95Select
              id="w95-appr-scheme"
              aria-label={t('display.appr.scheme')}
              width="100%"
              value={draft.scheme}
              options={schemeOptions}
              onChange={onSelectScheme}
            />
          </div>
          <Win95Button className="w95-appr-scheme-btn" onClick={openSaveDialog}>
            {t('display.appr.saveAs')}
          </Win95Button>
          <Win95Button
            className="w95-appr-scheme-btn"
            disabled={!isCustomSelected}
            onClick={() => {
              if (isCustomSelected) {
                onDeleteCustomScheme(draft.scheme as `custom:${string}`)
              }
            }}
          >
            {t('display.appr.delete')}
          </Win95Button>
        </div>

        {/* Row 2: Item + Size + Color */}
        <div className="w95-appr-row w95-appr-row--item">
          <div className="w95-appr-field w95-appr-field--grow">
            <label htmlFor="w95-appr-item" className="w95-appr-label">
              {t('display.appr.item')}
            </label>
            <Win95Select
              id="w95-appr-item"
              aria-label={t('display.appr.item')}
              width="100%"
              value={selectedItem}
              options={APPEARANCE_ITEMS.map((entry) => ({
                value: entry.id,
                label: t(entry.labelKey),
              }))}
              onChange={setSelectedItem}
            />
          </div>

          <div className="w95-appr-field w95-appr-field--size">
            <span className={`w95-appr-label${itemSize === null ? ' w95-appr-label--disabled' : ''}`}>
              {t('display.appr.size')}
            </span>
            <Win95UpDown
              className="w95-appr-updown"
              aria-label={t('display.appr.size')}
              value={itemSize === null ? '' : String(itemSize)}
              disabled={itemSize === null}
              canIncrement={itemSize !== null && Boolean(itemSpec.sizeRange && itemSize < itemSpec.sizeRange[1])}
              canDecrement={itemSize !== null && Boolean(itemSpec.sizeRange && itemSize > itemSpec.sizeRange[0])}
              onIncrement={() => {
                if (itemSize !== null) setItemSize(itemSize + 1)
              }}
              onDecrement={() => {
                if (itemSize !== null) setItemSize(itemSize - 1)
              }}
            />
          </div>

          <div className="w95-appr-field w95-appr-field--color">
            <span className={`w95-appr-label${!itemSpec.hasColor ? ' w95-appr-label--disabled' : ''}`}>
              {t('display.appr.color')}
            </span>
            <ColorPickerButton
              aria-label={t('display.appr.color')}
              value={getItemColor()}
              disabled={!itemSpec.hasColor}
              onChange={setItemColor}
            />
          </div>

          <div className="w95-appr-field w95-appr-field--spacer" aria-hidden="true" />
        </div>

        {/* Row 3: Font + Size + Color + B / I */}
        <div className="w95-appr-row w95-appr-row--font">
          <div className="w95-appr-field w95-appr-field--grow">
            <span className={`w95-appr-label${!itemSpec.hasFont ? ' w95-appr-label--disabled' : ''}`}>
              {t('display.appr.font')}
            </span>
            <Win95Select
              id="w95-appr-font"
              aria-label={t('display.appr.font')}
              width="100%"
              disabled={!itemSpec.hasFont}
              value={itemSpec.hasFont ? fontProps.font : ''}
              options={
                itemSpec.hasFont
                  ? WIN95_APPEARANCE_FONTS.map((f) => ({ value: f, label: f }))
                  : [{ value: '', label: '' }]
              }
              onChange={setFontFamily}
            />
          </div>

          <div className="w95-appr-field w95-appr-field--size">
            <span className={`w95-appr-label${!itemSpec.hasFont ? ' w95-appr-label--disabled' : ''}`}>
              {t('display.appr.fontSize')}
            </span>
            <Win95Select
              id="w95-appr-fontsize"
              aria-label={t('display.appr.fontSize')}
              width="100%"
              disabled={!itemSpec.hasFont}
              value={itemSpec.hasFont ? String(fontProps.size) : ''}
              options={
                itemSpec.hasFont
                  ? WIN95_APPEARANCE_FONT_SIZES.map((s) => ({ value: String(s), label: String(s) }))
                  : [{ value: '', label: '' }]
              }
              onChange={(val) => setFontSize(Number(val))}
            />
          </div>

          <div className="w95-appr-field w95-appr-field--color">
            <span
              className={`w95-appr-label${!itemSpec.hasFontColor ? ' w95-appr-label--disabled' : ''}`}
            >
              {t('display.appr.fontColor')}
            </span>
            <ColorPickerButton
              aria-label={t('display.appr.fontColor')}
              value={fontProps.color}
              disabled={!itemSpec.hasFontColor}
              onChange={setFontColor}
            />
          </div>

          <div className="w95-appr-field w95-appr-field--style-btns">
            <span className="w95-appr-label" aria-hidden="true">
              &nbsp;
            </span>
            <div className="w95-appr-style-group">
              <button
                type="button"
                className={`w95-appr-style-btn ${
                  itemSpec.hasFont && fontProps.bold ? 'w95-bevel-in w95-appr-style-btn--active' : 'w95-bevel-out'
                }`}
                disabled={!itemSpec.hasFont}
                aria-label={t('display.appr.bold')}
                aria-pressed={itemSpec.hasFont && fontProps.bold}
                onClick={toggleBold}
              >
                <strong>B</strong>
              </button>
              <button
                type="button"
                className={`w95-appr-style-btn ${
                  itemSpec.hasFont && fontProps.italic ? 'w95-bevel-in w95-appr-style-btn--active' : 'w95-bevel-out'
                }`}
                disabled={!itemSpec.hasFont}
                aria-label={t('display.appr.italic')}
                aria-pressed={itemSpec.hasFont && fontProps.italic}
                onClick={toggleItalic}
              >
                <em>I</em>
              </button>
            </div>
          </div>
        </div>
      </div>

      <Win95Dialog
        open={saveDialogOpen}
        title={t('display.appr.saveSchemeTitle')}
        dialogClassName="w95-appr-save-dialog"
        onClose={() => setSaveDialogOpen(false)}
      >
        <form
          className="w95-appr-save-form"
          onSubmit={(e) => {
            e.preventDefault()
            submitSaveScheme()
          }}
        >
          <label htmlFor="w95-appr-save-name" className="w95-appr-label">
            {t('display.appr.saveSchemePrompt')}
          </label>
          <input
            id="w95-appr-save-name"
            type="text"
            className="w95-input w95-bevel-in"
            value={saveName}
            maxLength={32}
            autoFocus
            onChange={(e) => setSaveName(e.target.value)}
          />
          <div className="w95-appr-save-actions">
            <Win95Button type="submit" disabled={!saveName.trim()}>
              {t('common.ok')}
            </Win95Button>
            <Win95Button type="button" onClick={() => setSaveDialogOpen(false)}>
              {t('common.cancel')}
            </Win95Button>
          </div>
        </form>
      </Win95Dialog>
    </div>
  )
}
