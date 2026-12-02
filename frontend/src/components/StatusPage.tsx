import { Link } from '@tanstack/react-router'
import Navbar from '#/components/Navbar'
import { Button, buttonVariants } from '@/components/ui/button'

function StatusLayout({
  title,
  body,
  action,
}: {
  title: string
  body: string
  action: React.ReactNode
}) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="pt-(--shell-header-h)">
        <div className="container-page animate-page-in py-14 md:py-28">
          <div className="max-w-2xl">
            <h1 className="type-display text-ink">{title}</h1>
            <p className="type-lead mt-5 text-ink-soft">{body}</p>
            <div className="mt-9">{action}</div>
          </div>
        </div>
      </main>
    </>
  )
}

export function NotFoundPage() {
  return (
    <StatusLayout
      title="Page not found."
      body="The address may be mistyped, or the page no longer exists."
      action={
        <Link to="/" className={buttonVariants()}>
          Go to the home page
        </Link>
      }
    />
  )
}

export function ErrorPage() {
  return (
    <StatusLayout
      title="Something went wrong."
      body="This page couldn't be shown. Reload to try again."
      action={<Button onClick={() => window.location.reload()}>Reload</Button>}
    />
  )
}
