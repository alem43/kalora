import { useEffect, useId, useState } from 'react'
import { api } from '#/lib/api'
import type { UsdaFood } from '#/lib/api'
import { formatNumber, getCalories } from '#/lib/nutrients'
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'

type FoodSearchProps = {
  /** USDA data types to search. Omitted: the API client's default. */
  types?: string
  /** Drop branded products from the results. */
  excludeBranded?: boolean
  onSelect: (food: UsdaFood) => void
  placeholder: string
  autoFocus?: boolean
}

type Status = 'idle' | 'short' | 'loading' | 'done' | 'error'

/** USDA food search through the API, debounced. Each caller sets its own scope. */
export function FoodSearch({
  types,
  excludeBranded = false,
  onSelect,
  placeholder,
  autoFocus,
}: FoodSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Array<UsdaFood>>([])
  const [status, setStatus] = useState<Status>('idle')
  const statusId = useId()

  useEffect(() => {
    const q = query.trim()
    if (!q) {
      setResults([])
      setStatus('idle')
      return
    }
    if (q.length < 2) {
      setResults([])
      setStatus('short')
      return
    }
    let stale = false
    const timer = setTimeout(async () => {
      setStatus('loading')
      try {
        const data = types
          ? await api.food.search(q, types)
          : await api.food.search(q)
        if (stale) return
        const foods = Array.isArray(data.foods) ? data.foods : []
        setResults(
          excludeBranded
            ? foods.filter((f) => f.dataType !== 'Branded')
            : foods,
        )
        setStatus('done')
      } catch {
        if (stale) return
        setResults([])
        setStatus('error')
      }
    }, 500)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [query, types, excludeBranded])

  const message =
    status === 'short'
      ? 'Type at least 2 letters.'
      : status === 'loading'
        ? 'Searching…'
        : status === 'error'
          ? "Search isn't working right now. Try again in a moment."
          : status === 'done' && results.length === 0
            ? `No foods match "${query.trim()}". Try a simpler word.`
            : status === 'done'
              ? `${results.length} ${results.length === 1 ? 'food' : 'foods'} found.`
              : ''

  return (
    <Command shouldFilter={false} className="p-0">
      <CommandInput
        placeholder={placeholder}
        value={query}
        onValueChange={setQuery}
        autoFocus={autoFocus}
        aria-label="Search foods"
        aria-describedby={statusId}
      />
      <p
        id={statusId}
        role="status"
        className={
          status === 'done' && results.length > 0
            ? 'sr-only'
            : 'type-body px-1 pt-4 text-ink-soft empty:hidden'
        }
      >
        {message}
      </p>
      {results.length > 0 ? (
        <CommandList className="mt-2 max-h-[min(22rem,45dvh)]">
          <CommandGroup className="p-0">
            {results.map((food) => (
              <CommandItem
                key={food.fdcId}
                value={String(food.fdcId)}
                onSelect={() => onSelect(food)}
                className="flex cursor-pointer flex-col items-start gap-0.5 border-b border-hairline px-3 py-3 last:border-b-0"
              >
                <span className="text-base leading-snug">
                  {food.description}
                </span>
                <span className="type-caption text-ink-soft group-data-selected/command-item:text-ink">
                  {formatNumber(getCalories(food))} kcal per 100 g
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      ) : null}
    </Command>
  )
}

export default FoodSearch
