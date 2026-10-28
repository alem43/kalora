import { Children, isValidElement, type ReactNode } from 'react'
import Navbar from '#/components/Navbar'

type SectionProps = { id: string; title: string; children: ReactNode }

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string
  updated: string
  children: ReactNode
}) {
  const toc = Children.toArray(children)
    .filter(isValidElement<SectionProps>)
    .map((c) => ({ id: c.props.id, title: c.props.title }))

  return (
    <div className="min-h-screen pb-24">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 pt-32 lg:px-8">
        <header className="max-w-2xl">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            {title}
          </h1>
          <p className="mt-3 text-sm text-muted">Last updated {updated}</p>
        </header>
        <div className="mt-12 grid gap-12 lg:grid-cols-[13rem_1fr]">
          <nav aria-label="Sections" className="hidden lg:block">
            <ul className="sticky top-28 space-y-2 border-l border-line pl-4 text-sm">
              {toc.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-muted hover:text-ink">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="max-w-2xl space-y-10">{children}</div>
        </div>
      </main>
    </div>
  )
}

export function Section({ id, title, children }: SectionProps) {
  return (
    <section id={id} className="scroll-mt-28">
      <h2 className="mb-3 text-xl font-semibold tracking-tight">{title}</h2>
      <div className="space-y-3 leading-7 text-ink/85 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  )
}
