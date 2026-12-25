'use server'

import type { z } from 'zod'
import { check, unwrap, type Result } from '@/lib/result'
import {
  editReplySchema, editThreadSchema, id, newReplySchema, newThreadSchema, ownPostSchema, pinSchema, reportSchema,
  resolveReportSchema, shareSchema,
} from '@/lib/schemas'
import { getReportedPost } from '@/server/clubs'
import { runAsUser } from './run'

export async function createThread(input: z.input<typeof newThreadSchema>): Promise<Result<{ threadId: string }>> {
  return runAsUser(newThreadSchema, input, async (db, t) => ({
    threadId: unwrap(await db.rpc('create_thread', {
      p_client_id: t.clientId, p_club: t.clubId, p_section: t.sectionId,
      p_title: t.title, p_body: t.body, p_visibility: t.visibility,
    })),
  }))
}

/** Publishes the previewed text as a new, separate post. The private entry is not touched, now or later. */
export async function shareEntry(input: z.input<typeof shareSchema>): Promise<Result<{ threadId: string }>> {
  return runAsUser(shareSchema, input, async (db, t) => ({
    threadId: unwrap(await db.rpc('share_entry', {
      p_client_id: t.clientId, p_entry: t.entryId, p_club: t.clubId, p_section: t.sectionId,
      p_title: t.title, p_body: t.body, p_visibility: t.visibility,
    })),
  }))
}

export async function editThread(input: z.input<typeof editThreadSchema>): Promise<Result> {
  return runAsUser(editThreadSchema, input, async (db, t) => {
    unwrap(await db.from('threads').update({ title: t.title || null, body: t.body, visibility: t.visibility })
      .eq('id', t.threadId).select('id').maybeSingle())
    return null
  })
}

export async function createReply(input: z.input<typeof newReplySchema>): Promise<Result<{ replyId: string }>> {
  return runAsUser(newReplySchema, input, async (db, r) => ({
    replyId: unwrap(await db.rpc('create_reply', { p_client_id: r.clientId, p_thread: r.threadId, p_body: r.body })),
  }))
}

export async function editReply(input: z.input<typeof editReplySchema>): Promise<Result> {
  return runAsUser(editReplySchema, input, async (db, r) => {
    unwrap(await db.from('replies').update({ body: r.body }).eq('id', r.replyId).select('id').maybeSingle())
    return null
  })
}

/** For the author, including a copy shared from the journal: the private entry stays. */
export async function removeOwnPost(input: z.input<typeof ownPostSchema>): Promise<Result> {
  return runAsUser(ownPostSchema, input, async (db, post) => {
    check(await db.rpc('remove_own_post', 'threadId' in post ? { p_thread: post.threadId } : { p_reply: post.replyId }))
    return null
  })
}

export async function pinThread(input: z.input<typeof pinSchema>): Promise<Result> {
  return runAsUser(pinSchema, input, async (db, { threadId, pinned }) => {
    check(await db.rpc('pin_thread', { p_thread: threadId, p_pinned: pinned }))
    return null
  })
}

export async function reportPost(input: z.input<typeof reportSchema>): Promise<Result> {
  return runAsUser(reportSchema, input, async (db, r) => {
    check(await db.rpc('report_post', {
      p_thread: r.threadId, p_reason: r.reason, p_details: r.details, ...(r.replyId && { p_reply: r.replyId }),
    }))
    return null
  })
}

/** For a host who asks to see a reported post from beyond their own place. */
export async function revealReportedPost(reportId: string): Promise<Result<Awaited<ReturnType<typeof getReportedPost>>>> {
  return runAsUser(id, reportId, (db, report, userId) => getReportedPost(db, { userId, guestPlaces: {} }, report, true))
}

export async function resolveReport(input: z.input<typeof resolveReportSchema>): Promise<Result> {
  return runAsUser(resolveReportSchema, input, async (db, r) => {
    check(await db.rpc('resolve_report', {
      p_report: r.reportId, p_resolution: r.resolution, ...(r.resolution === 'moved' && { p_section: r.sectionId }),
    }))
    return null
  })
}
