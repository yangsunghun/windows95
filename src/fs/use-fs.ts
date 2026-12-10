import { useContext } from 'react'
import { FsContext } from './fs-context'

export function useFs() {
  const ctx = useContext(FsContext)
  if (!ctx) {
    throw new Error('useFs must be used within FsProvider')
  }
  return ctx
}