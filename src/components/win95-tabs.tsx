import {
  Children,
  cloneElement,
  isValidElement,
  useMemo,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react'

export type Win95TabProps<T> = {
  value: T
  children?: ReactNode
  selected?: boolean
  onClick?: (value: T, event: MouseEvent<HTMLButtonElement>) => void
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'value'>

/** React95 `Tab` — use inside `Win95Tabs`. */
export function Win95Tab<T>({
  children,
  selected = false,
  onClick,
  value,
  className,
  ...rest
}: Win95TabProps<T>) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      className={['w95-tab', selected ? 'w95-tab--selected' : '', className ?? ''].filter(Boolean).join(' ')}
      onClick={(event) => onClick?.(value, event)}
      {...rest}
    >
      {children}
    </button>
  )
}

type Win95TabsProps<T> = {
  value: T
  onChange?: (value: T, event?: MouseEvent<HTMLButtonElement>) => void
  children: ReactNode
  className?: string
  /** Split tabs across rows (React95 `rows`; selected row moves to the bottom). */
  rows?: number
}

function splitToChunks<T>(array: T[], parts: number): T[][] {
  const copy = [...array]
  const result: T[][] = []
  for (let i = parts; i > 0; i -= 1) {
    result.push(copy.splice(0, Math.ceil(copy.length / i)))
  }
  return result
}

/** React95 `Tabs` — property sheet / dialog tab strip. */
export function Win95Tabs<T>({
  value,
  onChange,
  children,
  className,
  rows = 1,
}: Win95TabsProps<T>) {
  const tabRowsToRender = useMemo(() => {
    const childrenWithProps =
      Children.map(children, (child) => {
        if (!isValidElement<Win95TabProps<T>>(child)) {
          return null
        }
        const tabValue = child.props.value
        return cloneElement(child as ReactElement<Win95TabProps<T>>, {
          selected: tabValue === value,
          onClick: (next: T, event: MouseEvent<HTMLButtonElement>) => onChange?.(next, event),
        })
      })?.filter(Boolean) ?? []

    const tabRows = splitToChunks(childrenWithProps, Math.max(1, rows)).map((tabs, i) => ({
      key: i,
      tabs,
    }))

    const selectedRowIndex = tabRows.findIndex((row) =>
      row.tabs.some((tab) => isValidElement(tab) && tab.props.selected),
    )
    if (selectedRowIndex >= 0) {
      const [selectedRow] = tabRows.splice(selectedRowIndex, 1)
      tabRows.push(selectedRow)
    }

    return tabRows
  }, [children, onChange, rows, value])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const tabs = tabRowsToRender.flatMap((row) => row.tabs)
    const enabled = tabs.filter(
      (tab): tab is ReactElement<Win95TabProps<T>> =>
        isValidElement(tab) && !tab.props.disabled,
    )
    if (enabled.length === 0) return

    const currentIndex = enabled.findIndex((tab) => tab.props.selected)
    let nextIndex = currentIndex

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown': {
        event.preventDefault()
        nextIndex = (currentIndex + 1) % enabled.length
        break
      }
      case 'ArrowLeft':
      case 'ArrowUp': {
        event.preventDefault()
        nextIndex = (currentIndex - 1 + enabled.length) % enabled.length
        break
      }
      case 'Home': {
        event.preventDefault()
        nextIndex = 0
        break
      }
      case 'End': {
        event.preventDefault()
        nextIndex = enabled.length - 1
        break
      }
      default:
        return
    }

    const nextTab = enabled[nextIndex]
    if (!nextTab) return
    if (nextTab.props.value !== value) {
      onChange?.(nextTab.props.value)
    }
    requestAnimationFrame(() => {
      const list = event.currentTarget
      const buttons = list.querySelectorAll<HTMLButtonElement>('.w95-tab:not(:disabled)')
      buttons[nextIndex]?.focus()
    })
  }

  const rootClass = [
    'w95-tabs',
    rows > 1 ? 'w95-tabs--multi-row' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={rootClass} role="tablist" onKeyDown={handleKeyDown}>
      {tabRowsToRender.map((row) => (
        <div key={row.key} className="w95-tabs__row" data-testid="tab-row">
          {row.tabs}
        </div>
      ))}
    </div>
  )
}

type Win95TabBodyProps = {
  children: ReactNode
  className?: string
}

/** React95 `TabBody` — bordered client area under tabs. */
export function Win95TabBody({ children, className }: Win95TabBodyProps) {
  return (
    <div className={['w95-tab-body', className ?? ''].filter(Boolean).join(' ')} role="tabpanel">
      {children}
    </div>
  )
}