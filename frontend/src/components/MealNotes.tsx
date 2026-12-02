import { Link } from '@tanstack/react-router'
import type { Insight, Verdict } from '#/lib/verdicts'
import { cn } from '@/lib/utils'

const GROUPS = [
  { key: 'concerns', label: 'Worth noting' },
  { key: 'positives', label: 'Going well' },
  { key: 'suggestions', label: 'Try' },
  { key: 'info', label: 'For reference' },
] as const

type Note = Insight & { label: string }

function allNotes(verdict: Verdict): Array<Note> {
  return GROUPS.flatMap((group) =>
    verdict[group.key].map((insight) => ({ ...insight, label: group.label })),
  )
}

/** The note with the highest severity. Ties go to the earlier group, concerns first. */
function leadNote(notes: Array<Note>): Note | null {
  return notes.reduce<Note | null>(
    (best, note) => (!best || note.severity > best.severity ? note : best),
    null,
  )
}

function NoteGroups({ verdict }: { verdict: Verdict }) {
  return (
    <div className="space-y-4">
      {GROUPS.filter((group) => verdict[group.key].length > 0).map((group) => (
        <div key={group.key}>
          <h4 className="text-base font-semibold text-ink">{group.label}</h4>
          <ul className="mt-1 space-y-1">
            {verdict[group.key].map((insight) => (
              <li key={insight.text} className="type-body text-ink">
                {insight.text}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

type MealNotesProps = {
  verdict: Verdict
  /** "summary" shows the leading note and keeps the rest one click away. */
  mode?: 'summary' | 'full'
  className?: string
}

/** Displays the notes produced by lib/verdicts without rewording them. */
export function MealNotes({
  verdict,
  mode = 'summary',
  className,
}: MealNotesProps) {
  const notes = allNotes(verdict)
  if (notes.length === 0) return null

  if (mode === 'full') {
    return (
      <div className={cn('border-l-[3px] border-leaf pl-4', className)}>
        <NoteGroups verdict={verdict} />
      </div>
    )
  }

  const lead = leadNote(notes)!
  return (
    <div className={cn('border-l-[3px] border-leaf pl-4', className)}>
      <p className="type-body text-ink-soft">
        <span className="font-semibold text-ink">{lead.label}.</span>{' '}
        {lead.text}
      </p>
      {notes.length > 1 ? (
        <details className="group mt-1">
          <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-2 text-[0.9375rem] font-medium text-ink underline decoration-1 underline-offset-4 hover:decoration-2 pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">All {notes.length} notes</span>
            <span className="hidden group-open:inline">Hide notes</span>
          </summary>
          <div className="mt-2 animate-page-in pb-1">
            <NoteGroups verdict={verdict} />
          </div>
        </details>
      ) : null}
    </div>
  )
}

export function NotesDisclaimer({ className }: { className?: string }) {
  return (
    <p className={cn('type-caption text-ink-soft', className)}>
      Notes come from simple rules, not medical advice.{' '}
      <Link
        to="/how-it-works"
        hash="meal-notes"
        className="font-medium text-ink underline decoration-1 underline-offset-4 hover:decoration-2"
      >
        How notes work
      </Link>
    </p>
  )
}

export default MealNotes
