import { useEffect, useRef, useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'

/** Google's sign-in button, sized to its container (Google accepts 200–400px). */
export function GoogleButton({
  onCredential,
  onError,
}: {
  onCredential: (credential: string) => void
  onError: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(
        Math.round(Math.min(400, Math.max(200, entry.contentRect.width))),
      ),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className="flex min-h-11 w-full justify-center">
      {width > 0 ? (
        <GoogleLogin
          onSuccess={(response) =>
            response.credential ? onCredential(response.credential) : onError()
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
  )
}
