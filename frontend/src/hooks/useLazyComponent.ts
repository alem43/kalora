import { useCallback, useState } from 'react'
import type { ComponentType } from 'react'

const RELOAD_KEY = 'kalora:chunk-reload'

/**
 * Loads a component's code on demand. `load` resolves with the component once
 * it is ready, so callers can wait for it before opening it.
 *
 * When a load the user asked for fails, the usual cause is a page older than
 * the current deploy whose chunk no longer exists, so the page reloads once to
 * pick up the new build. The session flag stops a reload loop when the network
 * is the cause. Background preloads never reload.
 */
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

/** Runs `task` once the browser is idle, or after `timeout` ms at the latest. */
export function whenIdle(task: () => void, timeout = 2000) {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(task, { timeout })
    return () => window.cancelIdleCallback(id)
  }
  const id = window.setTimeout(task, timeout / 2)
  return () => window.clearTimeout(id)
}
