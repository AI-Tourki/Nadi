'use client'

import { useTranslations } from 'next-intl'
import { unstable_rethrow } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import type { ErrorCode, Result } from '@/lib/result'

type Failure = { error: ErrorCode | 'offline'; fields: string[] }

/** Runs a Server Action once at a time and keeps its failure. The caller keeps what was typed. */
export function useSubmit() {
  const [pending, startTransition] = useTransition()
  const [failure, setFailure] = useState<Failure | null>(null)
  const busy = useRef(false)

  function submit<T>(action: () => Promise<Result<T>>, onSuccess?: (data: T) => void) {
    if (busy.current) return
    busy.current = true
    setFailure(null)
    startTransition(async () => {
      let result: Result<T>
      try {
        result = await action()
      } catch (error) {
        busy.current = false
        unstable_rethrow(error) // redirect() travels as an exception
        startTransition(() => setFailure({ error: navigator.onLine ? 'unexpected' : 'offline', fields: [] }))
        return
      }
      // Before onSuccess, which may submit a next step. That step then holds the guard, so nothing may release it after this.
      busy.current = false
      // Follows an await, so React needs a new transition to group it with the refreshed page.
      startTransition(() => {
        if (result.ok) onSuccess?.(result.data)
        else setFailure({ error: result.error, fields: result.fields ?? [] })
      })
    })
  }
  return { submit, pending, failure, setFailure }
}

/** Extra words for failures every form can meet. Null when the form's own message says enough. */
export function useFailureHint() {
  const t = useTranslations('errors')
  return (failure: Failure | null) => {
    switch (failure?.error) {
      case 'offline': return t('offline')
      case 'rate_limited': return t('rateLimited')
      case 'not_signed_in': return t('sessionExpired')
      default: return null
    }
  }
}

/** Identifies one submission, so a retry after a lost answer does not create a second copy. */
export function useClientId() {
  const [id, setId] = useState(() => crypto.randomUUID())
  return [id, () => setId(crypto.randomUUID())] as const
}
