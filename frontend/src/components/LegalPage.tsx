import type { ReactNode } from 'react'
import Navbar from '#/components/Navbar'

type LegalSection = { id: string; title: string }

export function LegalPage({
  title,
  updated,
  sections,
  children,
}: {
  title: string
  updated: string
  sections: ReadonlyArray<LegalSection>
  children: ReactNode
}) {
  const contents = (
    <ol className="flex flex-col gap-1.5">
      {sections.map((section, index) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className="grid grid-cols-[1.75rem_minmax(0,1fr)] py-0.5 text-[0.9375rem] text-ink-soft transition-colors duration-150 ease-soft hover:text-ink"
          >
            <span className="tabular-nums">{index + 1}</span>
            {section.title}
          </a>
        </li>
      ))}
    </ol>
  )

  return (
    <>
      <Navbar />
      <main id="main-content" className="pt-(--shell-header-h)">
        <div className="container-page animate-page-in">
          <header className="pt-8 pb-7 md:pt-14 md:pb-12">
            <h1 className="type-title text-ink">{title}</h1>
            <p className="mt-4 text-base text-ink-soft">
              Last updated {updated}
            </p>
          </header>

          <details className="group mb-8 border-y border-t-ink border-b-hairline md:hidden">
            <summary className="flex h-13 cursor-pointer list-none items-center justify-between text-base font-medium text-ink [&::-webkit-details-marker]:hidden">
              Contents
              <span
                aria-hidden="true"
                className="text-2xl leading-none font-light transition-transform duration-200 ease-soft group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <nav aria-label="Contents" className="pb-5">
              {contents}
            </nav>
          </details>

          <div className="md:grid md:grid-cols-12 md:gap-x-10 md:border-t md:border-ink md:pt-10">
            <nav
              aria-label="Contents"
              className="hidden md:sticky md:top-[calc(var(--shell-header-h)+1.5rem)] md:col-span-4 md:block md:self-start lg:col-span-3"
            >
              <p className="mb-3 text-[0.9375rem] font-medium text-ink">
                Contents
              </p>
              {contents}
            </nav>
            <article className="max-w-[68ch] pb-20 md:col-span-8 lg:col-span-7 lg:col-start-5">
              {children}
            </article>
          </div>
        </div>
      </main>
    </>
  )
}

export function LegalSectionBlock({
  id,
  number,
  title,
  children,
}: {
  id: string
  number: number
  title: string
  children: ReactNode
}) {
  return (
    <section id={id} className="not-first:mt-11">
      <h2 className="grid grid-cols-[1.875rem_minmax(0,1fr)] text-xl font-semibold tracking-[-0.012em] text-ink md:grid-cols-[2.25rem_minmax(0,1fr)]">
        <span className="font-medium text-ink-muted tabular-nums">
          {number}
        </span>
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-[1.0625rem] leading-[1.65] text-ink-soft md:pl-9 [&_a]:font-medium [&_a]:text-ink [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-4 [&_a:hover]:decoration-2 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  )
}
