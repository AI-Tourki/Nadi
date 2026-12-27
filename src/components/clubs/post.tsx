'use client'

import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { setPlaceInClub } from '@/server/actions/clubs'
import { createReply, editReply, editThread, pinThread, removeOwnPost, reportPost } from '@/server/actions/threads'
import type { Person } from '@/server/people'
import { Button, Dialog, FailureMsg, LinkButton, MoreMenu, Radios, TextArea, TextField } from '../form'
import { Avatar, Msg, Name, PersonLink, Prose } from '../ui'
import { useClientId, useSubmit } from '../use-submit'
import { AudienceField, type Audience } from './thread-form'

type Post = {
  threadId: string; replyId: string | null; clubId: string; clubName: string
  title: string | null; body: string; author: Person | null; createdAt: string; edited: boolean; visibility: string
}
type Rights = { own: boolean; mayEdit: boolean; mayReport: boolean; mayPin: boolean; pinned: boolean; isCopy: boolean }

function Written({ at, edited }: { at: string; edited: boolean }) {
  const t = useTranslations('common')
  // Safari punctuates Arabic dates differently from the server. The server's version stays.
  return <time className="note" dateTime={at} suppressHydrationWarning>{useFormatter().dateTime(new Date(at), { dateStyle: 'long' })}{edited && ` · ${t('edited')}`}</time>
}

/** The words of a discussion or a reply, with what this person may do about them. */
export function PostBody({ post, rights, heading, children }: { post: Post; rights: Rights; heading?: React.ReactNode; children?: React.ReactNode }) {
  const t = useTranslations()
  const [mode, setMode] = useState<'read' | 'edit' | 'delete' | 'report'>('read')
  const [notice, setNotice] = useState<string | null>(null)
  const { submit, pending, failure, setFailure } = useSubmit()
  const router = useRouter()
  const isReply = post.replyId !== null
  const target = isReply ? { replyId: post.replyId as string } : { threadId: post.threadId }
  const open = (next: typeof mode) => { setFailure(null); setNotice(null); setMode(next) }
  const close = () => setMode('read')

  function remove() {
    submit(() => removeOwnPost(target), () => {
      close()
      // The discussion may be gone altogether; the club page is certain to exist.
      if (!isReply) router.replace(`/clubs/${post.clubId}`)
    })
  }
  const menu = (rights.own || rights.mayReport || rights.mayPin) && (
    <MoreMenu>
      {rights.mayEdit && <LinkButton onClick={() => open('edit')}>{t('common.edit')}</LinkButton>}
      {rights.mayPin && (
        <LinkButton onClick={() => submit(() => pinThread({ threadId: post.threadId, pinned: !rights.pinned }), () => setNotice(t(rights.pinned ? 'thread.unpinnedDone' : 'thread.pinnedDone')))}>
          {t(rights.pinned ? 'thread.unpin' : 'thread.pin')}
        </LinkButton>
      )}
      {rights.mayReport && <LinkButton onClick={() => open('report')}>{t('report.action')}</LinkButton>}
      {rights.own && <LinkButton look="bad" onClick={() => open('delete')}>{t(rights.isCopy ? 'share.removeCopy' : 'common.delete')}</LinkButton>}
    </MoreMenu>
  )
  const written = <Written at={post.createdAt} edited={post.edited} />
  const avatar = post.author && <Avatar name={post.author.name} url={post.author.avatarUrl} />
  const news = <>{notice && <Msg title={notice} />}{mode === 'read' && <FailureMsg failure={failure} title={t('errors.generic')} />}</>
  const dialogs = (
    <>
      <Dialog open={mode === 'delete'} onClose={close}
        title={rights.isCopy ? t('share.removeTitle', { club: post.clubName }) : t(isReply ? 'thread.deleteReplyTitle' : 'thread.deleteThreadTitle')}
        actions={<Button look="bad" pending={pending} onClick={remove}>{t(rights.isCopy ? 'share.removeCopy' : 'common.delete')}</Button>}>
        <FailureMsg failure={failure} title={t('errors.generic')} />
        <p>{t(rights.isCopy ? 'share.removeBody' : isReply ? 'thread.deleteReplyBody' : 'thread.deleteThreadBody')}</p>
      </Dialog>
      <ReportDialog open={mode === 'report'} onClose={close} threadId={post.threadId} replyId={post.replyId} onSent={() => { close(); setNotice(t('report.sent')) }} />
    </>
  )
  if (isReply) {
    return (
      <>
        {avatar ?? <span />}
        <div className="said">
          <p className="by">{post.author && <b><PersonLink person={post.author} /></b>}{written}</p>
          {news}
          {mode === 'edit' ? <EditPost post={post} onDone={close} /> : <Prose>{post.body}</Prose>}
          {dialogs}
        </div>
        {menu}
      </>
    )
  }
  return (
    <>
      {news}
      {mode === 'edit' ? <EditPost post={post} onDone={close} /> : (
        <article className="post">
          <div className="bubble">
            <div className="tag-row">{heading}{menu}</div>
            {post.title && <h1><Name>{post.title}</Name></h1>}
            <Prose className="lead">{post.body}</Prose>
          </div>
          <p className="by">{avatar}{post.author && <PersonLink person={post.author} />}{written}</p>
          {children}
        </article>
      )}
      {dialogs}
    </>
  )
}

function EditPost({ post, onDone }: { post: Post; onDone: () => void }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const [title, setTitle] = useState(post.title ?? '')
  const [body, setBody] = useState(post.body)
  const [visibility, setVisibility] = useState(post.visibility as Audience)
  const [checked, setChecked] = useState(false)
  function save() {
    setChecked(true)
    if (!body.trim()) return
    const { replyId, threadId } = post
    submit(() => (replyId ? editReply({ replyId, body }) : editThread({ threadId, title, body, visibility })), onDone)
  }
  return (
    <form className={post.replyId ? 'reply' : 'card'} noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      <FailureMsg failure={failure} title={t(post.replyId ? 'thread.replyError' : 'thread.publishError')} />
      {!post.replyId && <TextField label={t('thread.titleLabel')} optional value={title} onValue={setTitle} maxLength={120} />}
      <TextArea label={t(post.replyId ? 'thread.replyLabel' : 'thread.bodyLabel')} rows={4} value={body} onValue={setBody} maxLength={post.replyId ? 5000 : 10000}
        error={checked && !body.trim() && t('validation.textRequired')} />
      {!post.replyId && <AudienceField value={visibility} onValue={setVisibility} />}
      <div className="row">
        <Button type="submit" pending={pending} pendingLabel={t('common.saving')}>{t('common.save')}</Button>
        <Button look="sec" onClick={onDone}>{t('common.cancel')}</Button>
      </div>
    </form>
  )
}

function ReportDialog({ open, onClose, onSent, threadId, replyId }: { open: boolean; onClose: () => void; onSent: () => void; threadId: string; replyId: string | null }) {
  const t = useTranslations('report')
  const { submit, pending, failure } = useSubmit()
  const [reason, setReason] = useState<'spoiler' | 'inappropriate' | 'other'>('spoiler')
  const [details, setDetails] = useState('')
  return (
    <Dialog open={open} onClose={onClose} title={t('title')} actions={
      <Button pending={pending} onClick={() => submit(() => reportPost({ threadId, replyId, reason, details }), () => { setDetails(''); onSent() })}>{t('submit')}</Button>
    }>
      <FailureMsg failure={failure} title={t('error')} />
      <p>{t('body')}</p>
      <Radios legend={t('legend')} value={reason} onValue={setReason}
        options={[{ value: 'spoiler', label: t('spoiler') }, { value: 'inappropriate', label: t('inappropriate') }, { value: 'other', label: t('other') }]} />
      <TextArea label={t('details')} optional rows={2} value={details} onValue={setDetails} maxLength={500} />
    </Dialog>
  )
}

export function ReplyForm({ threadId, sectionName }: { threadId: string; sectionName: string }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const [clientId, renewClientId] = useClientId()
  const [body, setBody] = useState('')
  const [missing, setMissing] = useState(false)
  const [sent, setSent] = useState(false)
  function reply() {
    setMissing(!body.trim())
    setSent(false)
    if (body.trim()) submit(() => createReply({ clientId, threadId, body }), () => { setBody(''); renewClientId(); setSent(true) })
  }
  return (
    <form className="reply" noValidate onSubmit={(e) => { e.preventDefault(); reply() }}>
      {sent && <Msg title={t('thread.replied')} />}
      <FailureMsg failure={failure} title={t(failure?.error === 'not_allowed' ? 'club.readOnly' : 'thread.replyError')} />
      <TextArea label={t('thread.replyLabel')} value={body} onValue={setBody} maxLength={5000} error={missing && !body.trim() && t('validation.textRequired')} />
      <p className="note">{t('thread.replySpoilerNote', { section: sectionName })}</p>
      <Button type="submit" pending={pending} pendingLabel={t('thread.publishing')}>{t('thread.reply')}</Button>
    </form>
  )
}

/** Moves the reader's saved place to a section they say they have reached. */
export function ReachedButton({ clubId, sectionId, label }: { clubId: string; sectionId: string; label: string }) {
  const t = useTranslations('errors')
  const { submit, pending, failure } = useSubmit()
  return (
    <>
      <Button look="paper" pending={pending} onClick={() => submit(() => setPlaceInClub({ clubId, sectionId }))}>{label}</Button>
      <FailureMsg failure={failure} title={t('generic')} />
    </>
  )
}
