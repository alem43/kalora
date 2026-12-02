import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import logoImage from '../images/logo_image.webp'
import logoText from '../images/logo_text.webp'
import { api } from '#/lib/api'
import { useAuth } from '#/hooks/useAuth'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const voice = 'text-[0.9375rem] font-medium sm:text-base'

// The active page changes fill as well as colour, so it never relies on colour alone.
const navItem = cn(
  voice,
  'inline-flex h-11 items-center px-4 text-ink transition-colors duration-150 ease-soft hover:bg-tint data-[status=active]:bg-ink data-[status=active]:text-paper',
)

const tabItem =
  'flex h-(--shell-tabbar-h) items-center justify-center text-base font-medium text-ink transition-colors duration-150 ease-soft focus-visible:-outline-offset-8 data-[status=active]:bg-ink data-[status=active]:text-paper data-[status=active]:focus-visible:outline-leaf'

const Navbar = ({
  hideSessionLinks = false,
}: {
  hideSessionLinks?: boolean
}) => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutFailed, setLogoutFailed] = useState(false)

  const { data: user, isPending } = useAuth()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const onLogin = pathname === '/login'
  const onRegister = pathname === '/register'

  const handleLogout = async () => {
    setLoggingOut(true)
    setLogoutFailed(false)
    try {
      await api.auth.logout()
      queryClient.removeQueries()
      navigate({ to: '/login' })
    } catch {
      setLoggingOut(false)
      setLogoutFailed(true)
    }
  }

  const logIn = (className?: string) => (
    <Link
      to="/login"
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'sm' }),
        voice,
        'max-sm:px-3',
        className,
      )}
    >
      Log in
    </Link>
  )

  return (
    <>
      <a
        href="#main-content"
        onClick={(event) => {
          const main =
            document.getElementById('main-content') ??
            document.querySelector('main')
          if (!main) return
          event.preventDefault()
          if (!main.hasAttribute('tabindex'))
            main.setAttribute('tabindex', '-1')
          main.focus()
        }}
        className="fixed top-3 left-4 z-60 -translate-y-24 border border-ink bg-ink px-5 py-3 text-base font-medium text-paper transition-transform duration-150 ease-soft focus-visible:translate-y-0"
      >
        Skip to main content
      </a>

      <header className="fixed inset-x-0 top-0 z-40 border-b border-ink bg-background">
        <div className="container-page flex h-(--shell-header-h) items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]">
          <div className="hidden md:flex md:items-center">
            {user ? (
              <nav aria-label="Main" className="flex items-center gap-1">
                <Link to="/dashboard" className={navItem}>
                  Today
                </Link>
                <Link to="/insights" className={navItem}>
                  Insights
                </Link>
              </nav>
            ) : isPending ||
              hideSessionLinks ||
              onLogin ||
              onRegister ? null : (
              logIn('-ml-3')
            )}
          </div>

          <Link
            to="/"
            aria-label="Kalora home"
            className="-ml-1 flex shrink-0 items-center gap-2.5 p-1 pointer-coarse:min-h-11 md:ml-0 md:justify-self-center md:gap-3.5"
          >
            <img
              src={logoImage}
              alt=""
              aria-hidden="true"
              width={120}
              height={155}
              className="h-8 w-auto md:h-10"
            />
            <img
              src={logoText}
              alt="Kalora"
              width={330}
              height={129}
              className="h-5 w-auto md:h-6"
            />
          </Link>

          <div
            key={isPending ? 'pending' : user ? 'in' : 'out'}
            className="flex items-center justify-end gap-1 duration-200 animate-in fade-in-0 sm:gap-2 md:justify-self-end"
          >
            {isPending || (hideSessionLinks && !user) ? null : user ? (
              <Button
                variant={logoutFailed ? 'destructive' : 'outline'}
                size="sm"
                loading={loggingOut}
                onClick={handleLogout}
                className={cn(voice, 'max-sm:px-3')}
              >
                {logoutFailed ? 'Retry log out' : 'Log out'}
              </Button>
            ) : onRegister ? (
              <Link
                to="/login"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  voice,
                  'max-sm:px-3',
                )}
              >
                Log in
              </Link>
            ) : (
              <>
                {onLogin ? null : logIn('md:hidden')}
                <Link
                  to="/register"
                  className={cn(
                    buttonVariants({
                      variant: onLogin ? 'outline' : 'default',
                      size: 'sm',
                    }),
                    voice,
                    'max-sm:px-3',
                  )}
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {user
        ? createPortal(
            <nav
              aria-label="Main"
              data-shell-tabbar=""
              className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 border-t border-ink bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
            >
              <Link to="/dashboard" className={tabItem}>
                Today
              </Link>
              <Link to="/insights" className={tabItem}>
                Insights
              </Link>
            </nav>,
            document.body,
          )
        : null}

      <p role="status" className="sr-only">
        {logoutFailed ? "Couldn't log out. Try again." : ''}
      </p>
    </>
  )
}

export default Navbar
