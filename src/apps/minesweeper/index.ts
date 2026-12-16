import { defineApp, lazyApp } from '../types'
import { getWindowSizeForDifficulty } from './engine'

const MinesweeperApp = lazyApp(() => import('./minesweeper-app').then((m) => m.MinesweeperApp))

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
