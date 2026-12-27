'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { AVATAR_MAX_BYTES, AVATAR_TYPES } from '@/lib/image-type'
import { PASSWORD_MIN } from '@/lib/schemas'
import { removeAvatar, updateProfile, uploadAvatar } from '@/server/actions/account'
import { changePassword, signOut } from '@/server/actions/auth'
import type { OwnProfile } from '@/server/people'
import { Button, Check, FailureMsg, LinkButton, Segmented, TextArea, TextField } from '../form'
import { Icon } from '../icon'
import { Avatar, Msg } from '../ui'
import { useSubmit } from '../use-submit'

const BIO_MAX = 500
const SIZE_MB = AVATAR_MAX_BYTES / 1024 / 1024

const toInput = (p: OwnProfile) => ({
  displayName: p.name, bio: p.bio, preferredLanguages: p.preferredLanguages as Locale[],
  showShelves: p.showShelves, showProgress: p.showProgress, showClubs: p.showClubs,
})

export function ProfileForm({ profile }: { profile: OwnProfile }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const [name, setName] = useState(profile.name)
  const [bio, setBio] = useState(profile.bio)
  const [languages, setLanguages] = useState(profile.preferredLanguages as Locale[])
  const [checked, setChecked] = useState(false)
  const [saved, setSaved] = useState(false)
  function save() {
    setChecked(true)
    setSaved(false)
    if (name.trim()) submit(() => updateProfile({ ...toInput(profile), displayName: name, bio, preferredLanguages: languages }), () => setSaved(true))
  }
  return (
    <>
      {saved && <Msg title={t('settings.saved')} />}
      <FailureMsg failure={failure} title={t('settings.saveError')} />
      <p>{t('settings.alwaysPublic')}</p>
      <PhotoField profile={profile} />
      <form className="stack g2" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
        <TextField label={t('settings.displayName')} help={t('settings.displayNameHelp')} value={name} onValue={setName} maxLength={60} autoComplete="nickname"
          error={checked && !name.trim() && t('validation.required')} />
        <TextArea label={t('settings.bio')} optional value={bio} onValue={setBio} maxLength={BIO_MAX}
          help={bio.length > BIO_MAX - 100 ? t('settings.charactersLeft', { count: BIO_MAX - bio.length }) : t('settings.bioHelp')} />
        <fieldset>
          <legend>{t('settings.readingLanguages')}</legend>
          <div className="opts">
            {(['ar', 'en'] as const).map((l) => (
              <Check key={l} label={t(l === 'ar' ? 'language.arName' : 'language.enName')} checked={languages.includes(l)}
                onChange={(e) => setLanguages(e.target.checked ? [...languages, l] : languages.filter((x) => x !== l))} />
            ))}
          </div>
        </fieldset>
        <Button type="submit" pending={pending} pendingLabel={t('common.saving')}>{t('settings.save')}</Button>
      </form>
    </>
  )
}

/** Saved on its own as soon as a file is chosen, so a rejected photo cannot hold up the rest of the form. */
function PhotoField({ profile }: { profile: OwnProfile }) {
  const t = useTranslations('settings')
  const tErrors = useTranslations('errors')
  const { submit, pending, failure, setFailure } = useSubmit()
  const [saved, setSaved] = useState(false)
  function choose(file: File | undefined) {
    if (!file) return
    setSaved(false)
    if (file.size > AVATAR_MAX_BYTES) return setFailure({ error: 'photo_too_large', fields: [] })
    const form = new FormData()
    form.set('photo', file)
    submit(() => uploadAvatar(form), () => setSaved(true))
  }
  const problem = failure?.error === 'photo_too_large' ? t('photoTooLarge', { size: SIZE_MB }) : failure?.error === 'photo_wrong_type' ? t('photoWrongType') : null
  return (
    <div className="row" style={{ alignItems: 'start' }}>
      <Avatar name={profile.name} url={profile.avatarUrl} large />
      <div className="grow stack g05">
        <p className="label">{t('photo')}</p>
        <p className="help" id="photo-help">{t('photoHelp', { size: SIZE_MB })}</p>
        {saved && <Msg title={t('photoSaved')} />}
        {problem ? <p className="err" role="alert"><Icon name="alert" />{problem}</p> : <FailureMsg failure={failure} title={tErrors('generic')} />}
        <div className="row">
          <label className="btn sec small" style={{ position: 'relative' }} aria-disabled={pending || undefined}>
            {t('photoChange')}
            <input type="file" accept={AVATAR_TYPES.join(',')} aria-describedby="photo-help" disabled={pending}
              style={{ position: 'absolute', inset: 0, opacity: 0, inlineSize: '100%' }}
              onChange={(e) => { choose(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          {profile.avatarUrl && <LinkButton aria-disabled={pending} onClick={() => { setSaved(false); submit(() => removeAvatar()) }}>{t('photoRemove')}</LinkButton>}
        </div>
      </div>
    </div>
  )
}

export function VisibilityForm({ profile, userId }: { profile: OwnProfile; userId: string }) {
  const t = useTranslations('settings')
  const tCommon = useTranslations('common')
  const { submit, pending, failure } = useSubmit()
  const [flags, setFlags] = useState({ showShelves: profile.showShelves, showProgress: profile.showProgress, showClubs: profile.showClubs })
  const [saved, setSaved] = useState(false)
  const set = (change: Partial<typeof flags>) => { setSaved(false); setFlags({ ...flags, ...change }) }
  return (
    <form className="stack g2" onSubmit={(e) => { e.preventDefault(); submit(() => updateProfile({ ...toInput(profile), ...flags }), () => setSaved(true)) }}>
      {saved && <Msg title={t('saved')} />}
      <FailureMsg failure={failure} title={t('saveError')} />
      <div className="opts">
        <Check label={t('showShelves')} help={t('showShelvesHelp')} checked={flags.showShelves}
          onChange={(e) => set({ showShelves: e.target.checked, showProgress: e.target.checked && flags.showProgress })} />
        <Check label={t('showProgress')} help={t('showProgressHelp')} checked={flags.showProgress} disabled={!flags.showShelves} onChange={(e) => set({ showProgress: e.target.checked })} />
        <Check label={t('showClubs')} help={t('showClubsHelp')} checked={flags.showClubs} onChange={(e) => set({ showClubs: e.target.checked })} />
      </div>
      <p className="who" style={{ alignItems: 'start' }}><Icon name="lock" />{t('alwaysPrivate')}</p>
      <div className="row">
        <Button type="submit" pending={pending} pendingLabel={tCommon('saving')}>{t('save')}</Button>
        <Link className="link" href={`/people/${userId}`}>{t('viewProfile')}</Link>
      </div>
    </form>
  )
}

export function LanguageChoice() {
  const t = useTranslations('language')
  const router = useRouter()
  return (
    <Segmented legend={t('label')} value={useLocale()} onValue={(locale) => router.replace('/settings/language', { locale })}
      options={[{ value: 'ar', label: t('ar') }, { value: 'en', label: t('en') }]} />
  )
}

export function SignOutButton() {
  const t = useTranslations('nav')
  return <form action={signOut}><button className="btn sec" type="submit">{t('signOut')}</button></form>
}

export function ChangePasswordForm() {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [checked, setChecked] = useState(false)
  const [saved, setSaved] = useState(false)
  const short = password.length < PASSWORD_MIN
  function save() {
    setChecked(true)
    setSaved(false)
    if (!current || short) return
    submit(() => changePassword({ currentPassword: current, password }), () => { setCurrent(''); setPassword(''); setChecked(false); setSaved(true) })
  }
  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      <h2>{t('settings.changePassword')}</h2>
      {saved && <Msg title={t('auth.passwordChanged')} />}
      <FailureMsg failure={failure} title={t(failure?.error === 'wrong_credentials' ? 'auth.wrongCurrentPassword' : failure?.error === 'same_password' ? 'auth.samePassword' : 'settings.saveError')} />
      <TextField label={t('auth.currentPassword')} type="password" dir="ltr" autoComplete="current-password" value={current} onValue={setCurrent} error={checked && !current && t('validation.required')} />
      <TextField label={t('auth.newPassword')} help={t('auth.passwordHelp', { min: PASSWORD_MIN })} type="password" dir="ltr" autoComplete="new-password"
        value={password} onValue={setPassword} error={checked && short && t('validation.passwordShort')} />
      <Button type="submit" pending={pending} pendingLabel={t('common.saving')}>{t('auth.newPasswordSave')}</Button>
    </form>
  )
}
