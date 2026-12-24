import { Link } from '@tanstack/react-router'
import { useAuth } from '#/hooks/useAuth'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const primary = cn(
  buttonVariants(),
  'border-paper bg-paper text-ink before:bg-leaf hover:border-leaf focus-visible:outline-leaf active:border-leaf',
)
const secondary = cn(
  buttonVariants({ variant: 'outline' }),
  'border-paper/60 text-paper before:bg-paper hover:border-paper hover:text-ink active:text-ink focus-visible:outline-leaf active:border-paper',
)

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
