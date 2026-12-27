'use server'

import type { z } from 'zod'
import { check, unwrap, type Result } from '@/lib/result'
import { bookSectionsSchema, id, newBookSchema, titlesSchema } from '@/lib/schemas'
import { getSectionsToEdit, similarBooks } from '@/server/books'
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

export async function openBookSections(bookId: string): Promise<Result<Awaited<ReturnType<typeof getSectionsToEdit>>>> {
  return runAsUser(id, bookId, getSectionsToEdit)
}

/** Sets or replaces all of them, for the reader who added the book and only while nobody uses them. */
export async function setBookSections(input: z.input<typeof bookSectionsSchema>): Promise<Result> {
  return runAsUser(bookSectionsSchema, input, async (db, { bookId, sections }) => {
    check(await db.rpc('set_book_sections', { p_book: bookId, p_sections: toRows(sections) }))
    return null
  })
}
