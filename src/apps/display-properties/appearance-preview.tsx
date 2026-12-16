import type { CSSProperties } from 'react'
import { CloseGlyph, MaximizeGlyph, MinimizeGlyph } from '../../components/win95-window'
import { useI18n } from '../../i18n/use-i18n'
import {
  ptToWin95Px,
  resolveFontFamilyCss,
  type ThemeTokens,
} from '../../theme/display-settings'

export type AppearanceItemId =
  | 'desktop'
  | '3d-objects'
  | 'active-title'
  | 'inactive-title'
  | 'window'
  | 'menu'
  | 'selected-items'
  | 'message-box'
  | 'scrollbar'
  | 'active-border'
  | 'inactive-border'

type Props = {
  tokens: ThemeTokens
  onSelectItem: (item: AppearanceItemId) => void
}

function ScrollUpArrow() {
  return (
    <svg width="7" height="4" viewBox="0 0 7 4" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" d="M3 0h1v1H3V0zM2 1h3v1H2V1zM1 2h5v1H1V2zM0 3h7v1H0V3z" />
    </svg>
  )
}

function ScrollDownArrow() {
  return (
    <svg width="7" height="4" viewBox="0 0 7 4" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" d="M0 0h7v1H0V0zM1 1h5v1H1V1zM2 2h3v1H2V2zM3 3h1v1H3V3z" />
    </svg>
  )
}

export function AppearancePreview({ tokens, onSelectItem }: Props) {
  const { t } = useI18n()

  const previewVars = {
    '--w95-face': tokens.face,
    '--w95-light': tokens.light,
    '--w95-highlight': tokens.highlight,
    '--w95-shadow': tokens.shadow,
    '--w95-dark': tokens.dark,
  } as CSSProperties

  const titleStyle: CSSProperties = {
    height: `${Math.max(16, Math.min(28, tokens.titlebarHeight))}px`,
    fontFamily: resolveFontFamilyCss(tokens.titleFont),
    fontSize: `${ptToWin95Px(tokens.titleFontSize)}px`,
    fontWeight: tokens.titleFontBold ? 'bold' : 'normal',
    fontStyle: tokens.titleFontItalic ? 'italic' : 'normal',
  }

  const menuStyle: CSSProperties = {
    height: `${Math.max(16, Math.min(26, tokens.menuHeight))}px`,
    background: tokens.menuBg,
    color: tokens.menuText,
    fontFamily: resolveFontFamilyCss(tokens.menuFont),
    fontSize: `${ptToWin95Px(tokens.menuFontSize)}px`,
    fontWeight: tokens.menuFontBold ? 'bold' : 'normal',
    fontStyle: tokens.menuFontItalic ? 'italic' : 'normal',
  }

  const messageTextStyle: CSSProperties = {
    color: tokens.messageText,
    fontFamily: resolveFontFamilyCss(tokens.messageFont),
    fontSize: `${ptToWin95Px(tokens.messageFontSize)}px`,
    fontWeight: tokens.messageFontBold ? 'bold' : 'normal',
    fontStyle: tokens.messageFontItalic ? 'italic' : 'normal',
  }

  const scrollWidth = Math.max(12, Math.min(24, tokens.scrollbarSize))
  const framePad = Math.max(2, Math.min(6, tokens.borderSize + 2))

  return (
    <div
      className="w95-appr-preview w95-bevel-in"
      style={{ ...previewVars, backgroundColor: tokens.desktop }}
      role="presentation"
      onClick={() => onSelectItem('desktop')}
    >
      {/* Inactive Window */}
      <div
        className="w95-appr-win w95-appr-win--inactive w95-window-frame"
        style={{ padding: framePad }}
        onClick={(e) => {
          e.stopPropagation()
          onSelectItem('inactive-border')
        }}
      >
        <div
          className="w95-appr-win__titlebar"
          style={{
            ...titleStyle,
            background: tokens.titleInactive,
            color: tokens.titleInactiveText,
          }}
          onClick={(e) => {
            e.stopPropagation()
            onSelectItem('inactive-title')
          }}
        >
          <span className="w95-appr-win__title">{t('display.appr.inactiveWindow')}</span>
          <span
            className="w95-appr-win__btns"
            onClick={(e) => {
              e.stopPropagation()
              onSelectItem('3d-objects')
            }}
          >
            <span className="w95-appr-win__btn w95-bevel-out">
              <MinimizeGlyph />
            </span>
            <span className="w95-appr-win__btn w95-bevel-out">
              <MaximizeGlyph />
            </span>
            <span className="w95-appr-win__btn w95-appr-win__btn--close w95-bevel-out">
              <CloseGlyph />
            </span>
          </span>
        </div>
        <div
          className="w95-appr-win__client w95-bevel-in"
          style={{ background: tokens.windowBg }}
          onClick={(e) => {
            e.stopPropagation()
            onSelectItem('window')
          }}
        />
      </div>

      {/* Active Window */}
      <div
        className="w95-appr-win w95-appr-win--active w95-window-frame"
        style={{ padding: framePad }}
        onClick={(e) => {
          e.stopPropagation()
          onSelectItem('active-border')
        }}
      >
        <div
          className="w95-appr-win__titlebar"
          style={{
            ...titleStyle,
            background: tokens.title,
            color: tokens.titleText,
          }}
          onClick={(e) => {
            e.stopPropagation()
            onSelectItem('active-title')
          }}
        >
          <span className="w95-appr-win__title">{t('display.appr.activeWindow')}</span>
          <span
            className="w95-appr-win__btns"
            onClick={(e) => {
              e.stopPropagation()
              onSelectItem('3d-objects')
            }}
          >
            <span className="w95-appr-win__btn w95-bevel-out">
              <MinimizeGlyph />
            </span>
            <span className="w95-appr-win__btn w95-bevel-out">
              <MaximizeGlyph />
            </span>
            <span className="w95-appr-win__btn w95-appr-win__btn--close w95-bevel-out">
              <CloseGlyph />
            </span>
          </span>
        </div>

        <div
          className="w95-appr-win__menubar"
          style={menuStyle}
          onClick={(e) => {
            e.stopPropagation()
            onSelectItem('menu')
          }}
        >
          <span className="w95-appr-win__menu-item">{t('display.appr.menuNormal')}</span>
          <span className="w95-appr-win__menu-item w95-appr-win__menu-item--disabled">
            {t('display.appr.menuDisabled')}
          </span>
          <span
            className="w95-appr-win__menu-item w95-appr-win__menu-item--selected"
            style={{ background: tokens.selectedBg, color: tokens.selectedText }}
            onClick={(e) => {
              e.stopPropagation()
              onSelectItem('selected-items')
            }}
          >
            {t('display.appr.menuSelected')}
          </span>
        </div>

        <div
          className="w95-appr-win__client w95-appr-win__client--active w95-bevel-in"
          style={{ background: tokens.windowBg, color: tokens.windowText }}
          onClick={(e) => {
            e.stopPropagation()
            onSelectItem('window')
          }}
        >
          <div className="w95-appr-win__doc-text">{t('display.appr.windowText')}</div>
          <div
            className="w95-appr-win__scrollbar"
            style={{ width: scrollWidth }}
            onClick={(e) => {
              e.stopPropagation()
              onSelectItem('scrollbar')
            }}
          >
            <span
              className="w95-appr-win__scroll-btn w95-bevel-out"
              style={{ width: scrollWidth, height: scrollWidth }}
            >
              <ScrollUpArrow />
            </span>
            <span className="w95-appr-win__scroll-track" />
            <span
              className="w95-appr-win__scroll-btn w95-bevel-out"
              style={{ width: scrollWidth, height: scrollWidth }}
            >
              <ScrollDownArrow />
            </span>
          </div>
        </div>
      </div>

      {/* Message Box */}
      <div
        className="w95-appr-msgbox w95-window-frame"
        style={{ background: tokens.face }}
        onClick={(e) => {
          e.stopPropagation()
          onSelectItem('3d-objects')
        }}
      >
        <div
          className="w95-appr-win__titlebar"
          style={{
            ...titleStyle,
            background: tokens.title,
            color: tokens.titleText,
          }}
          onClick={(e) => {
            e.stopPropagation()
            onSelectItem('active-title')
          }}
        >
          <span className="w95-appr-win__title">{t('display.appr.messageBox')}</span>
          <span
            className="w95-appr-win__btns"
            onClick={(e) => {
              e.stopPropagation()
              onSelectItem('3d-objects')
            }}
          >
            <span className="w95-appr-win__btn w95-bevel-out">
              <CloseGlyph />
            </span>
          </span>
        </div>
        <div className="w95-appr-msgbox__body">
          <div
            className="w95-appr-msgbox__text"
            style={messageTextStyle}
            onClick={(e) => {
              e.stopPropagation()
              onSelectItem('message-box')
            }}
          >
            {t('display.appr.messageText')}
          </div>
          <span className="w95-appr-msgbox__ok w95-bevel-out">{t('common.ok')}</span>
        </div>
      </div>
    </div>
  )
}
