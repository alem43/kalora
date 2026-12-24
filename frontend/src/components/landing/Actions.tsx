import { Link } from '@tanstack/react-router'
import { useAuth } from '#/hooks/useAuth'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const primary = cn(
  buttonVariants(),
  'border-paper bg-paper text-ink hover:border-leaf hover:bg-leaf hover:text-ink focus-visible:outline-leaf',
)
const secondary = cn(
  buttonVariants({ variant: 'outline' }),
  'border-paper/60 text-paper hover:border-paper hover:bg-paper hover:text-ink focus-visible:outline-leaf',
)

/** Sign up and log in, or the way back to the log. For photographs only. */
export function Actions() {
  const { data: user } = useAuth()
  return (
    <div className="flex flex-wrap gap-3 max-sm:[&>a]:flex-1">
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
