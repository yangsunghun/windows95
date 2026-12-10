import { defineApp } from '../types'
import { CalculatorApp } from './calculator-app'

export const calculatorApp = defineApp({
  id: 'calculator',
  titleKey: 'app.calculator.title',
  iconSrc: '/icons/calculator.svg',
  smallIconSrc: '/icons/calculator.svg',
  defaultWidth: 266,
  defaultHeight: 256,
  defaultX: 240,
  defaultY: 90,
  startMenuGroup: 'accessories',
  noBodyPadding: true,
  Window: CalculatorApp,
})
