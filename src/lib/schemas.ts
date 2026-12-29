import { z } from 'zod'

// Limits repeat the database's check constraints so a person hears about a problem before saving.
const text = (max: number) => z.string().trim().min(1).max(max)
const optionalText = (max: number) => z.string().trim().max(max).default('')

export const id = z.uuid()
const clientId = z.uuid()
const place = z.union([z.object({ sectionId: id }).strict(), z.object({ label: text(120) }).strict()])
const status = z.enum(['want', 'reading', 'finished'])
const language = z.enum(['ar', 'en'])
const visibility = z.enum(['members', 'public'])
const labels = { labelAr: optionalText(120), labelEn: optionalText(120), revealsPlot: z.boolean().default(false) }
const hasLabel = (s: { labelAr: string; labelEn: string }) => Boolean(s.labelAr || s.labelEn)
const section = z.object(labels).refine(hasLabel, { path: ['label'] })

export const titlesSchema = z.object({ titleAr: optionalText(200), titleEn: optionalText(200) })
export const newBookSchema = z.object({
  clientId, titleAr: optionalText(200), titleEn: optionalText(200), authorAr: optionalText(200), authorEn: optionalText(200),
  sections: z.array(section).max(200).default([]),
}).refine((b) => b.titleAr || b.titleEn, { path: ['title'] })

export const bookCoverSchema = z.object({ bookId: id, language })
export const uploadCoverSchema = bookCoverSchema.extend({ picture: z.instanceof(Blob) })
export const chooseCoverSchema = bookCoverSchema.extend({ coverId: z.int().positive().max(2 ** 31 - 1) })

export const bookSectionsSchema = z.object({ bookId: id, sections: z.array(section).min(1).max(200) })

export const addToShelfSchema = z.object({ bookId: id, status: status.default('want') })
export const setStatusSchema = z.object({ shelfEntryId: id, status })
export const setPlaceSchema = z.object({ shelfEntryId: id, place })

export const newThoughtSchema = z.object({ clientId, shelfEntryId: id, body: text(10000), place })
export const editThoughtSchema = z.object({ entryId: id, body: text(10000), place: place.optional() })
export const reflectionSchema = z.object({ clientId, shelfEntryId: id, body: text(10000), reflectsOnId: id.nullable() })

const clubText = { name: text(80), description: optionalText(500), rules: text(1000), language }
const clubPolicies = {
  joinPolicy: z.enum(['open', 'approval']),
  startPolicy: z.enum(['members', 'selected']),
  replyPolicy: z.enum(['members', 'selected']),
}
export const newClubSchema = z.object({
  clientId, bookId: id, ...clubText, ...clubPolicies,
  /** Null copies the book's sections. */
  sections: z.array(z.object({ ...labels, bookSectionId: id.nullable().default(null) })
    // Without a label it keeps the book section's own name, which the host may not have been shown.
    .refine((s) => hasLabel(s) || s.bookSectionId, { path: ['label'] }))
    .min(1).max(200).nullable().default(null),
})
export const editClubSchema = z.object({ clubId: id, ...clubText, ...clubPolicies })
export const manageMemberSchema = z.object({
  clubId: id, userId: id, action: z.enum(['approve', 'decline', 'remove', 'select', 'deselect']),
})
export const clubPlaceSchema = z.object({ clubId: id, sectionId: id })

export const newThreadSchema = z.object({
  clientId, clubId: id, sectionId: id, title: optionalText(120), body: text(10000), visibility: visibility.default('members'),
})
export const shareSchema = newThreadSchema.extend({ entryId: id })
export const editThreadSchema = z.object({ threadId: id, title: optionalText(120), body: text(10000), visibility })
export const newReplySchema = z.object({ clientId, threadId: id, body: text(5000) })
export const editReplySchema = z.object({ replyId: id, body: text(5000) })
export const pinSchema = z.object({ threadId: id, pinned: z.boolean() })
export const ownPostSchema = z.union([z.object({ threadId: id }).strict(), z.object({ replyId: id }).strict()])

export const reportSchema = z.object({
  threadId: id, replyId: id.nullable().default(null),
  reason: z.enum(['spoiler', 'inappropriate', 'other']), details: optionalText(500),
})
export const resolveReportSchema = z.discriminatedUnion('resolution', [
  z.object({ reportId: id, resolution: z.literal('kept') }),
  z.object({ reportId: id, resolution: z.literal('removed') }),
  z.object({ reportId: id, resolution: z.literal('moved'), sectionId: id }),
])

export const profileSchema = z.object({
  displayName: text(60), bio: optionalText(500), preferredLanguages: z.array(language).max(2),
  showShelves: z.boolean(), showProgress: z.boolean(), showClubs: z.boolean(),
})

export const PASSWORD_MIN = 8
const email = z.email().max(254)
// 72 bytes is where bcrypt stops reading; refusing is better than silently ignoring the rest.
const password = z.string().min(PASSWORD_MIN).refine((p) => new TextEncoder().encode(p).length <= 72)
const next = z.string().optional()
/** `agreed`: at least 16, and accepts the terms. */
export const signUpSchema = z.object({ email, password, displayName: text(60), agreed: z.literal(true), next })
export const signInSchema = z.object({ email, password: z.string().min(1), next })
export const emailSchema = z.object({ email, next })
export const newPasswordSchema = z.object({ password, next })
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), password })
