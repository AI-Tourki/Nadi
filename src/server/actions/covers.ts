'use server'

import type { z } from 'zod'
import type { Result } from '@/lib/result'
import { bookCoverSchema, chooseCoverSchema } from '@/lib/schemas'
import * as covers from '@/server/book-covers'
import type { CoverCandidate } from '@/server/open-library'
import { runAsUser } from './run'

/** Show each one with `/api/covers/<bookId>/<language>?candidate=<coverId>`. */
export async function findCoverCandidates(input: z.input<typeof bookCoverSchema>): Promise<Result<CoverCandidate[]>> {
  return runAsUser(bookCoverSchema, input, covers.findCoverCandidates)
}

/** Replaces an earlier choice. The reader has confirmed that the cover belongs to this book. */
export async function chooseCover(input: z.input<typeof chooseCoverSchema>): Promise<Result<void>> {
  return runAsUser(chooseCoverSchema, input, covers.chooseCover)
}

/** Takes the reader's choice for this language back. */
export async function undoCover(input: z.input<typeof bookCoverSchema>): Promise<Result<void>> {
  return runAsUser(bookCoverSchema, input, covers.undoCover)
}
