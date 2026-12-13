import { defineApp } from '../types'
import { getWindowSizeForDifficulty } from './engine'
import { MinesweeperApp } from './minesweeper-app'

const INITIAL_SIZE = getWindowSizeForDifficulty('beginner')

export const minesweeperApp = defineApp({
  id: 'minesweeper',
  titleKey: 'app.minesweeper.title',
  iconSrc: '/icons/minesweeper.png',
  smallIconSrc: '/icons/minesweeper-small.png',
  defaultWidth: INITIAL_SIZE.width,
  defaultHeight: INITIAL_SIZE.height,
  defaultX: 220,
  defaultY: 90,
  startMenuGroup: 'games',
  noBodyPadding: true,
  Window: MinesweeperApp,
})
