import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import logoImage from '../images/logo_image.png'
import { DayDial } from '#/components/DayDial'

function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5">
      <img src={logoImage} alt="" className="h-8 w-auto" />
      <span
        className={`font-display text-2xl font-semibold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}
      >
        Kalora
      </span>
    </Link>
  )
}

export function AuthShell({
  title,
  subtitle,
  footer,
  width = 'max-w-sm',
  children,
}: {
  title: string
  subtitle?: string
  footer?: ReactNode
  width?: string
  children: ReactNode
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[5fr_7fr]">
      <aside className="hidden flex-col justify-between bg-skin p-12 text-white lg:flex">
        <Logo dark />
        <DayDial className="mx-auto w-full max-w-md" />
        <p className="font-display text-3xl font-medium leading-tight tracking-tight">
          At noon, it's fuel.
          <br />
          <span className="text-white/60">At midnight, it's metabolic debt.</span>
        </p>
      </aside>

      <main className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className={`mx-auto w-full ${width}`}>
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight">
            {title}
          </h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <p className="mt-8 text-sm text-muted">{footer}</p>}
        </div>
      </main>
    </div>
  )
}
