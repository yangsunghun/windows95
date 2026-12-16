import { use } from 'react'
import { FsContext } from './fs-context'

export function useFs() {
  const ctx = use(FsContext)
  if (!ctx) {
    throw new Error('useFs must be used within FsProvider')
  }
  return ctx
}