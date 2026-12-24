import { useCallback, useState } from 'react'
import type { ComponentType } from 'react'

const RELOAD_KEY = 'kalora:chunk-reload'

export function useLazyComponent<TProps>(
  importer: () => Promise<{ default: ComponentType<TProps> }>,
) {
  const [Component, setComponent] = useState<ComponentType<TProps> | null>(null)

  const load = useCallback(
    ({ reloadOnFailure = false }: { reloadOnFailure?: boolean } = {}) =>
      importer().then(
        (module) => {
          setComponent(() => module.default)
          try {
            sessionStorage.removeItem(RELOAD_KEY)
          } catch {}
          return module.default
        },
        (error: unknown) => {
          if (!reloadOnFailure) throw error
          let reloaded = true
          try {
            reloaded = sessionStorage.getItem(RELOAD_KEY) !== null
            sessionStorage.setItem(RELOAD_KEY, '1')
          } catch {}
          if (!reloaded) window.location.reload()
          throw error
        },
      ),
    [importer],
  )

  return [Component, load] as const
}

export function whenIdle(task: () => void, timeout = 2000) {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(task, { timeout })
    return () => window.cancelIdleCallback(id)
  }
  const id = window.setTimeout(task, timeout / 2)
  return () => window.clearTimeout(id)
}
