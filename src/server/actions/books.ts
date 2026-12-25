'use server'

import type { z } from 'zod'
import { unwrap, type Result } from '@/lib/result'
import { newBookSchema, titlesSchema } from '@/lib/schemas'
import { similarBooks } from '@/server/books'
import { runAsUser } from './run'

function toRows(sections: z.output<typeof newBookSchema>['sections']) {
  return sections.map((s) => ({ label_ar: s.labelAr, label_en: s.labelEn, label_reveals_plot: s.revealsPlot }))
}

export async function findSimilarBooks(
  input: z.input<typeof titlesSchema>,
): Promise<Result<Awaited<ReturnType<typeof similarBooks>>>> {
  return runAsUser(titlesSchema, input, similarBooks)
}

export async function createBook(input: z.input<typeof newBookSchema>): Promise<Result<{ bookId: string }>> {
  return runAsUser(newBookSchema, input, async (db, b) => ({
    bookId: unwrap(await db.rpc('create_book', {
      p_client_id: b.clientId, p_title_ar: b.titleAr, p_title_en: b.titleEn,
      p_author_ar: b.authorAr, p_author_en: b.authorEn, p_sections: toRows(b.sections),
    })),
  }))
}
