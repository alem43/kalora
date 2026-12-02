import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { api } from '#/lib/api'
import { Button } from '@/components/ui/button'

const linkAction =
  'h-auto min-h-6 px-0 text-[0.9375rem] font-medium pointer-coarse:min-h-11'

export default function AccountData() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const promptId = useId()
  const deleteRef = useRef<HTMLButtonElement>(null)
  const wasConfirming = useRef(false)

  // Return focus to "Delete account" when the confirmation is cancelled.
  useEffect(() => {
    if (!confirming && wasConfirming.current) deleteRef.current?.focus()
    wasConfirming.current = confirming
  }, [confirming])

  const handleExport = async () => {
    setError('')
    try {
      const data = await api.auth.exportData()
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'kalora-data.json'
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('Export failed. Try again.')
    }
  }

  const handleDelete = async () => {
    setBusy(true)
    setError('')
    try {
      await api.auth.deleteAccount()
      queryClient.removeQueries()
      navigate({ to: '/' })
    } catch {
      setError('Deletion failed. Try again or email support.')
      setBusy(false)
    }
  }

  return (
    <section
      aria-labelledby="account-data-heading"
      className="flex flex-wrap items-baseline gap-x-3 gap-y-2 text-[0.9375rem] text-ink-soft"
    >
      <h2
        id="account-data-heading"
        className="text-[0.9375rem] font-normal text-ink-soft"
      >
        Your data
      </h2>
      {!confirming ? (
        <>
          <Button
            variant="link"
            size="xs"
            className={linkAction}
            onClick={handleExport}
            aria-label="Export my data"
          >
            Export
          </Button>
          <span aria-hidden="true">·</span>
          <Button
            ref={deleteRef}
            variant="link"
            size="xs"
            className={`${linkAction} text-danger`}
            onClick={() => setConfirming(true)}
            aria-label="Delete account and all food logs"
          >
            Delete account
          </Button>
        </>
      ) : (
        <div
          role="group"
          aria-labelledby={promptId}
          className="flex basis-full flex-wrap items-center gap-x-4 gap-y-3 border border-danger px-4 py-3"
        >
          <p id={promptId} className="type-body grow text-ink">
            Permanently delete your account and all food logs?
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="destructive"
              size="sm"
              className="bg-danger text-paper hover:bg-danger/90"
              onClick={handleDelete}
              loading={busy}
              autoFocus
            >
              Confirm: delete permanently
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirming(false)}
              disabled={busy}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p
          role="alert"
          className="type-body basis-full font-medium text-danger"
        >
          {error}
        </p>
      )}
    </section>
  )
}
