import { defineApp, lazyApp } from '../types'

const CalculatorApp = lazyApp(() => import('./calculator-app').then((m) => m.CalculatorApp))

export const calculatorApp = defineApp({
  id: 'calculator',
  titleKey: 'app.calculator.title',
  iconSrc: '/icons/calculator.png',
  smallIconSrc: '/icons/calculator-small.png',
  defaultWidth: 266,
  defaultHeight: 256,
  defaultX: 240,
  defaultY: 90,
  startMenuGroup: 'accessories',
  noBodyPadding: true,
  Window: CalculatorApp,
})
