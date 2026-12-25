import { useEffect, useRef, useState } from 'react'
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { Button } from '@/components/ui/button'

export function GoogleButton({
  onCredential,
  onError,
}: {
  onCredential: (credential: string) => void
  onError: () => void
}) {
  const [enabled, setEnabled] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!enabled || !el) return
    el.focus()
    const observer = new ResizeObserver(([entry]) =>
      setWidth(
        Math.round(Math.min(400, Math.max(200, entry.contentRect.width))),
      ),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [enabled])

  if (!enabled) {
    return (
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => setEnabled(true)}
        >
          Continue with Google
        </Button>
        <p className="text-[0.9375rem] text-ink-muted">
          Loads Google&apos;s sign-in button. Nothing is sent to Google before
          you click.
        </p>
      </div>
    )
  }

  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_CLIENT_ID}>
      <div
        ref={ref}
        tabIndex={-1}
        aria-label="Google sign-in"
        className="flex min-h-11 w-full justify-center focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring"
      >
        {width > 0 ? (
          <GoogleLogin
            onSuccess={(response) =>
              response.credential
                ? onCredential(response.credential)
                : onError()
            }
            onError={onError}
            theme="outline"
            size="large"
            text="continue_with"
            shape="rectangular"
            logo_alignment="center"
            width={width}
          />
        ) : null}
      </div>
    </GoogleOAuthProvider>
  )
}
