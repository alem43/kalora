import { Link } from '@tanstack/react-router'
import { useAuth } from '#/hooks/useAuth'
import { ON_DARK } from '#/lib/light'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const primary = cn(buttonVariants(), ON_DARK.primary)
const secondary = cn(buttonVariants({ variant: 'outline' }), ON_DARK.secondary)

/** Sign up and log in, or the way back to the log. For photographs only. */
export function Actions() {
  const { data: user } = useAuth()
  return (
    <div className="flex flex-wrap gap-3 max-sm:[&>a]:min-w-fit max-sm:[&>a]:flex-1">
      {user ? (
        <Link to="/dashboard" className={primary}>
          Go to today
        </Link>
      ) : (
        <>
          <Link to="/register" className={primary}>
            Create an account
          </Link>
          <Link to="/login" className={secondary}>
            Log in
          </Link>
        </>
      )}
    </div>
  )
}
