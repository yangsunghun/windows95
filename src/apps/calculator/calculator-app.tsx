import { useCallback, useMemo, useState, type KeyboardEvent } from 'react'
import { Win95Alert } from '../../components/win95-alert'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'
import {
  applyPercent,
  applyReciprocal,
  applySqrt,
  clearAll,
  clearEntry,
  createInitialCalcState,
  evaluateEquals,
  formatDisplayText,
  inputBackspace,
  inputDecimal,
  inputDigit,
  inputOperator,
  memoryAdd,
  memoryClear,
  memoryRecall,
  memoryStore,
  pasteNumber,
  toggleSign,
  type CalcState,
} from './engine'

export function CalculatorApp({ openApp }: AppWindowProps) {
  const { t } = useI18n()
  const [state, setState] = useState<CalcState>(createInitialCalcState)
  const [showAbout, setShowAbout] = useState(false)

  const handleCopy = useCallback(() => {
    if (state.error) return
    void navigator.clipboard?.writeText(state.display).catch(() => {})
  }, [state.display, state.error])

  const handlePaste = useCallback(() => {
    if (!navigator.clipboard?.readText) return
    void navigator.clipboard
      .readText()
      .then((text) => setState((prev) => pasteNumber(prev, text)))
      .catch(() => {})
  }, [])

  const menus = useMemo<MenubarMenu[]>(
    () => [
      {
        id: 'edit',
        label: t('menu.edit'),
        items: [
          { label: t('menu.copy'), shortcut: 'Ctrl+C', onSelect: handleCopy },
          { label: t('menu.paste'), shortcut: 'Ctrl+V', onSelect: handlePaste },
        ],
      },
      {
        id: 'view',
        label: t('menu.view'),
        items: [
          { label: t('calc.standard'), checked: true },
          { label: t('calc.scientific'), disabled: true },
        ],
      },
      {
        id: 'help',
        label: t('menu.help'),
        items: [
          { label: t('menu.helpTopics'), onSelect: () => openApp('help') },
          { type: 'divider' },
          { label: t('calc.about'), onSelect: () => setShowAbout(true) },
        ],
      },
    ],
    [handleCopy, handlePaste, openApp, t],
  )

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey) {
      if (event.key.toLowerCase() === 'c') {
        event.preventDefault()
        handleCopy()
      } else if (event.key.toLowerCase() === 'v') {
        event.preventDefault()
        handlePaste()
      }
      return
    }

    const { key } = event
    if (key >= '0' && key <= '9') {
      event.preventDefault()
      setState((prev) => inputDigit(prev, key))
    } else if (key === '.') {
      event.preventDefault()
      setState((prev) => inputDecimal(prev))
    } else if (key === '+' || key === '-' || key === '*' || key === '/') {
      event.preventDefault()
      setState((prev) => inputOperator(prev, key))
    } else if (key === 'Enter' || key === '=') {
      event.preventDefault()
      setState((prev) => evaluateEquals(prev))
    } else if (key === 'Backspace') {
      event.preventDefault()
      setState((prev) => inputBackspace(prev))
    } else if (key === 'Escape') {
      event.preventDefault()
      setState((prev) => clearAll(prev))
    } else if (key === 'Delete') {
      event.preventDefault()
      setState((prev) => clearEntry(prev))
    } else if (key === '%') {
      event.preventDefault()
      setState((prev) => applyPercent(prev))
    }
  }

  const displayText =
    state.error === 'divZero'
      ? t('calc.errDivZero')
      : state.error === 'invalidInput'
        ? t('calc.errInvalid')
        : formatDisplayText(state)

  return (
    <div
      className="w95-shell-app w95-calc-app"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <Win95Menubar menus={menus} />

      <div className="w95-calc-body">
        <div className="w95-calc-display w95-bevel-in" aria-live="polite">
          {displayText}
        </div>

        <div className="w95-calc-top-row">
          <div className="w95-calc-mem-indicator w95-tray" aria-label="Memory indicator">
            {state.hasMemory ? 'M' : ''}
          </div>
          <div className="w95-calc-clear-group">
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--wide w95-calc-btn--red w95-bevel-out"
              onClick={() => setState((prev) => inputBackspace(prev))}
            >
              Back
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--wide w95-calc-btn--red w95-bevel-out"
              onClick={() => setState((prev) => clearEntry(prev))}
            >
              CE
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--wide w95-calc-btn--red w95-bevel-out"
              onClick={() => setState((prev) => clearAll(prev))}
            >
              C
            </button>
          </div>
        </div>

        <div className="w95-calc-keypad">
          <div className="w95-calc-mem-col">
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--red w95-bevel-out"
              onClick={() => setState((prev) => memoryClear(prev))}
            >
              MC
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--red w95-bevel-out"
              onClick={() => setState((prev) => memoryRecall(prev))}
            >
              MR
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--red w95-bevel-out"
              onClick={() => setState((prev) => memoryStore(prev))}
            >
              MS
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--red w95-bevel-out"
              onClick={() => setState((prev) => memoryAdd(prev))}
            >
              M+
            </button>
          </div>

          <div className="w95-calc-main-grid">
            {/* Row 1 */}
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => inputDigit(prev, '7'))}
            >
              7
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => inputDigit(prev, '8'))}
            >
              8
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => inputDigit(prev, '9'))}
            >
              9
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--op w95-bevel-out"
              onClick={() => setState((prev) => inputOperator(prev, '/'))}
            >
              /
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--func w95-bevel-out"
              onClick={() => setState((prev) => applySqrt(prev))}
            >
              sqrt
            </button>

            {/* Row 2 */}
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => inputDigit(prev, '4'))}
            >
              4
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => inputDigit(prev, '5'))}
            >
              5
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => inputDigit(prev, '6'))}
            >
              6
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--op w95-bevel-out"
              onClick={() => setState((prev) => inputOperator(prev, '*'))}
            >
              *
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--func w95-bevel-out"
              onClick={() => setState((prev) => applyPercent(prev))}
            >
              %
            </button>

            {/* Row 3 */}
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => inputDigit(prev, '1'))}
            >
              1
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => inputDigit(prev, '2'))}
            >
              2
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => inputDigit(prev, '3'))}
            >
              3
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--op w95-bevel-out"
              onClick={() => setState((prev) => inputOperator(prev, '-'))}
            >
              -
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--func w95-bevel-out"
              onClick={() => setState((prev) => applyReciprocal(prev))}
            >
              1/x
            </button>

            {/* Row 4 */}
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => inputDigit(prev, '0'))}
            >
              0
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => toggleSign(prev))}
            >
              +/-
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--blue w95-bevel-out"
              onClick={() => setState((prev) => inputDecimal(prev))}
            >
              .
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--op w95-bevel-out"
              onClick={() => setState((prev) => inputOperator(prev, '+'))}
            >
              +
            </button>
            <button
              type="button"
              className="w95-calc-btn w95-calc-btn--op w95-bevel-out"
              onClick={() => setState((prev) => evaluateEquals(prev))}
            >
              =
            </button>
          </div>
        </div>
      </div>

      {showAbout ? (
        <Win95Alert
          title={t('app.calculator.title')}
          message={t('calc.aboutMessage')}
          type="info"
          okLabel={t('common.ok')}
          onClose={() => setShowAbout(false)}
        />
      ) : null}
    </div>
  )
}
