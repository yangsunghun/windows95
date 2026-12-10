import { useContext } from 'react'
import { DisplayContext } from './display-context'

export function useDisplay() {
  const ctx = useContext(DisplayContext)
  if (!ctx) {
    throw new Error('useDisplay must be used within DisplayProvider')
  }
  return ctx
}