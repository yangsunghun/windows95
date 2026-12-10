export type Operator = '+' | '-' | '*' | '/'
export type CalcError = 'divZero' | 'invalidInput' | null

export type CalcState = {
  display: string
  accumulator: number | null
  operator: Operator | null
  waitingForOperand: boolean
  lastOperand: number | null
  lastOperator: Operator | null
  memory: number
  hasMemory: boolean
  error: CalcError
}

const MAX_DIGITS = 14

export function createInitialCalcState(): CalcState {
  return {
    display: '0',
    accumulator: null,
    operator: null,
    waitingForOperand: false,
    lastOperand: null,
    lastOperator: null,
    memory: 0,
    hasMemory: false,
    error: null,
  }
}

export function formatCalcNumber(value: number): string {
  if (!Number.isFinite(value)) return '0'
  if (Object.is(value, -0) || value === 0) return '0'
  const rounded = Number(value.toPrecision(12))
  const text = String(rounded)
  if (text.length <= MAX_DIGITS) return text
  return value.toExponential(7).replace(/\.?0+e/, 'e')
}

export function formatDisplayText(state: CalcState): string {
  if (state.display.includes('.') || state.display.includes('e')) {
    return state.display
  }
  return `${state.display}.`
}

function applyOperator(left: number, right: number, op: Operator): { value: number; error: CalcError } {
  switch (op) {
    case '+':
      return { value: left + right, error: null }
    case '-':
      return { value: left - right, error: null }
    case '*':
      return { value: left * right, error: null }
    case '/':
      if (right === 0) return { value: 0, error: 'divZero' }
      return { value: left / right, error: null }
  }
}

function recoverIfError(state: CalcState): CalcState {
  if (!state.error) return state
  return {
    ...createInitialCalcState(),
    memory: state.memory,
    hasMemory: state.hasMemory,
  }
}

export function inputDigit(raw: CalcState, digit: string): CalcState {
  const state = recoverIfError(raw)
  if (state.waitingForOperand) {
    return {
      ...state,
      display: digit,
      waitingForOperand: false,
    }
  }
  const digitCount = state.display.replace(/[^0-9]/g, '').length
  if (digitCount >= MAX_DIGITS) return state

  const nextDisplay = state.display === '0' ? digit : `${state.display}${digit}`
  return {
    ...state,
    display: nextDisplay,
  }
}

export function inputDecimal(raw: CalcState): CalcState {
  const state = recoverIfError(raw)
  if (state.waitingForOperand) {
    return {
      ...state,
      display: '0.',
      waitingForOperand: false,
    }
  }
  if (state.display.includes('.')) return state
  return {
    ...state,
    display: `${state.display}.`,
  }
}

export function inputBackspace(raw: CalcState): CalcState {
  const state = recoverIfError(raw)
  if (state.waitingForOperand) return state
  if (state.display.length <= 1 || (state.display.length === 2 && state.display.startsWith('-'))) {
    return { ...state, display: '0' }
  }
  const sliced = state.display.slice(0, -1)
  return {
    ...state,
    display: sliced === '-' ? '0' : sliced,
  }
}

export function clearEntry(raw: CalcState): CalcState {
  const state = recoverIfError(raw)
  return {
    ...state,
    display: '0',
    waitingForOperand: false,
  }
}

export function clearAll(state: CalcState): CalcState {
  return {
    ...createInitialCalcState(),
    memory: state.memory,
    hasMemory: state.hasMemory,
  }
}

export function toggleSign(raw: CalcState): CalcState {
  const state = recoverIfError(raw)
  if (state.display === '0' || state.display === '0.') return state
  const nextDisplay = state.display.startsWith('-')
    ? state.display.slice(1)
    : `-${state.display}`
  return {
    ...state,
    display: nextDisplay,
    waitingForOperand: false,
  }
}

export function inputOperator(raw: CalcState, nextOp: Operator): CalcState {
  const state = recoverIfError(raw)
  const currentValue = Number(state.display)

  if (state.operator && state.waitingForOperand) {
    return {
      ...state,
      operator: nextOp,
    }
  }

  if (state.accumulator === null || state.operator === null) {
    return {
      ...state,
      accumulator: currentValue,
      operator: nextOp,
      waitingForOperand: true,
    }
  }

  const result = applyOperator(state.accumulator, currentValue, state.operator)
  if (result.error) {
    return {
      ...state,
      error: result.error,
      accumulator: null,
      operator: null,
      waitingForOperand: true,
    }
  }

  return {
    ...state,
    display: formatCalcNumber(result.value),
    accumulator: result.value,
    operator: nextOp,
    waitingForOperand: true,
    lastOperand: currentValue,
    lastOperator: state.operator,
  }
}

export function evaluateEquals(raw: CalcState): CalcState {
  const state = recoverIfError(raw)
  const currentValue = Number(state.display)

  if (state.operator !== null && state.accumulator !== null) {
    const right = state.waitingForOperand ? state.accumulator : currentValue
    const result = applyOperator(state.accumulator, right, state.operator)
    if (result.error) {
      return {
        ...state,
        error: result.error,
        accumulator: null,
        operator: null,
        waitingForOperand: true,
      }
    }
    return {
      ...state,
      display: formatCalcNumber(result.value),
      accumulator: null,
      operator: null,
      waitingForOperand: true,
      lastOperand: right,
      lastOperator: state.operator,
    }
  }

  if (state.lastOperator !== null && state.lastOperand !== null) {
    const result = applyOperator(currentValue, state.lastOperand, state.lastOperator)
    if (result.error) {
      return {
        ...state,
        error: result.error,
        accumulator: null,
        operator: null,
        waitingForOperand: true,
      }
    }
    return {
      ...state,
      display: formatCalcNumber(result.value),
      waitingForOperand: true,
    }
  }

  return {
    ...state,
    display: formatCalcNumber(currentValue),
    waitingForOperand: true,
  }
}

export function applySqrt(raw: CalcState): CalcState {
  const state = recoverIfError(raw)
  const currentValue = Number(state.display)
  if (currentValue < 0) {
    return {
      ...state,
      error: 'invalidInput',
      accumulator: null,
      operator: null,
      waitingForOperand: true,
    }
  }
  return {
    ...state,
    display: formatCalcNumber(Math.sqrt(currentValue)),
    waitingForOperand: true,
  }
}

export function applyReciprocal(raw: CalcState): CalcState {
  const state = recoverIfError(raw)
  const currentValue = Number(state.display)
  if (currentValue === 0) {
    return {
      ...state,
      error: 'divZero',
      accumulator: null,
      operator: null,
      waitingForOperand: true,
    }
  }
  return {
    ...state,
    display: formatCalcNumber(1 / currentValue),
    waitingForOperand: true,
  }
}

export function applyPercent(raw: CalcState): CalcState {
  const state = recoverIfError(raw)
  const currentValue = Number(state.display)
  if (state.accumulator === null) {
    return {
      ...state,
      display: '0',
      waitingForOperand: true,
    }
  }
  const pct = (state.accumulator * currentValue) / 100
  return {
    ...state,
    display: formatCalcNumber(pct),
    waitingForOperand: true,
  }
}

export function memoryClear(state: CalcState): CalcState {
  return { ...state, memory: 0, hasMemory: false }
}

export function memoryRecall(raw: CalcState): CalcState {
  const state = recoverIfError(raw)
  return {
    ...state,
    display: formatCalcNumber(state.memory),
    waitingForOperand: true,
  }
}

export function memoryStore(raw: CalcState): CalcState {
  if (raw.error) return raw
  const value = Number(raw.display)
  return {
    ...raw,
    memory: value,
    hasMemory: value !== 0,
    waitingForOperand: true,
  }
}

export function memoryAdd(raw: CalcState): CalcState {
  if (raw.error) return raw
  const next = raw.memory + Number(raw.display)
  return {
    ...raw,
    memory: next,
    hasMemory: next !== 0,
    waitingForOperand: true,
  }
}

export function pasteNumber(raw: CalcState, text: string): CalcState {
  const parsed = Number(text.trim().replace(/,/g, ''))
  if (!Number.isFinite(parsed)) return raw
  const state = recoverIfError(raw)
  return {
    ...state,
    display: formatCalcNumber(parsed),
    waitingForOperand: false,
  }
}
