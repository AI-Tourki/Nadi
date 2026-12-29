'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react'
import { Icon, type IconName } from './icon'
import { Msg } from './ui'
import type { useSubmit } from './use-submit'
import { useEarlyInput } from './use-early-input'
import { useFailureHint } from './use-submit'

type Shared = { label: ReactNode; help?: ReactNode; error?: string | false | null; optional?: boolean }

function Frame({ id, label, help, error, optional, loud, children }: Shared & { id: string; loud?: boolean; children: ReactNode }) {
  const t = useTranslations('common')
  return (
    <div className={loud ? 'field loud' : 'field'}>
      <label htmlFor={id}>{label}{optional && <> <span className="note">{t('optional')}</span></>}</label>
      {children}
      {help && <p className="note" id={`${id}-h`}>{help}</p>}
      {error && <p className="err" id={`${id}-e`}><Icon name="alert" /><span>{error}</span></p>}
    </div>
  )
}

function described(id: string, { help, error }: Shared) {
  const ids = [help && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ')
  return { id, 'aria-describedby': ids || undefined, 'aria-invalid': error ? true : undefined }
}

type InputProps = Shared & Omit<ComponentProps<'input'>, 'onChange'> & { onValue: (value: string) => void }
export function TextField({ label, help, error, optional, onValue, ...input }: InputProps) {
  const id = useId()
  const ref = useEarlyInput<HTMLInputElement>((e) => { if (e.value !== input.value) onValue(e.value) })
  return (
    <Frame {...{ id, label, help, error, optional }}>
      {/* The blank placeholder is what the right-to-left fix in nadi.css looks for. */}
      <input type="text" dir="auto" placeholder=" " {...input} ref={ref} {...described(id, { label, help, error })} onChange={(e) => onValue(e.target.value)} />
    </Frame>
  )
}

type AreaProps = Shared & Omit<ComponentProps<'textarea'>, 'onChange'> & { loud?: boolean; onValue: (value: string) => void }
export function TextArea({ label, help, error, optional, loud, onValue, ...area }: AreaProps) {
  const id = useId()
  const ref = useEarlyInput<HTMLTextAreaElement>((e) => { if (e.value !== area.value) onValue(e.value) })
  return (
    <Frame {...{ id, label, help, error, optional, loud }}>
      <textarea dir="auto" rows={3} placeholder=" " {...area} ref={ref} {...described(id, { label, help, error })} onChange={(e) => onValue(e.target.value)} />
    </Frame>
  )
}

/** Moves the reader's focus to what just appeared, so it is read out and the keyboard continues from there. */
export function Arrived({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  return <div ref={ref} className={className} tabIndex={-1}>{children}</div>
}

export type Option = { value: string; label: string }
type Instant = { /** Choosing acts at once. A choice the browser brought back by itself, as after "back", must not act again. */ instant?: boolean }
/** A native select with NADI's own arrow. */
export function Select({ children, instant, ...select }: ComponentProps<'select'> & Instant) {
  const ref = useEarlyInput<HTMLSelectElement>((e) => {
    if (e.value === select.value) return
    if (instant) e.value = String(select.value)
    else e.dispatchEvent(new Event('change', { bubbles: true }))
  })
  return <span className="select"><select {...select} ref={ref}>{children}</select><Icon name="open" /></span>
}

type SelectProps = Shared & Instant & Omit<ComponentProps<'select'>, 'onChange'> & { options: Option[]; onValue: (value: string) => void; placeholder?: string }
export function SelectField({ label, help, error, optional, options, onValue, placeholder, ...select }: SelectProps) {
  const id = useId()
  return (
    <Frame {...{ id, label, help, error, optional }}>
      <Select {...select} {...described(id, { label, help, error })} onChange={(e) => onValue(e.target.value)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </Select>
    </Frame>
  )
}

/** Ticks and dots go back to what is recorded, so an early tap is seen to be lost, never shown as if it counted. */
const useRecorded = <E extends HTMLElement>(recorded: (index: number) => boolean) => useEarlyInput<E>((e) => {
  e.querySelectorAll('input').forEach((input, i) => { input.checked = recorded(i) })
})

type ChoiceProps<T extends string> = { legend: string; options: { value: T; label: string }[]; value: T; onValue: (value: T) => void }
export function Radios<T extends string>({ legend, options, value, onValue, help }: ChoiceProps<T> & { help?: string }) {
  const name = useId()
  const ref = useRecorded<HTMLFieldSetElement>((i) => options[i]?.value === value)
  return (
    <fieldset ref={ref} className="choices">
      <legend>{legend}</legend>
      {help && <p className="note">{help}</p>}
      {options.map((o) => (
        <label key={o.value}><input type="radio" name={name} checked={o.value === value} onChange={() => onValue(o.value)} /><span>{o.label}</span></label>
      ))}
    </fieldset>
  )
}

export function Segmented<T extends string>({ legend, options, value, onValue }: ChoiceProps<T>) {
  const name = useId()
  const ref = useRecorded<HTMLFieldSetElement>((i) => options[i]?.value === value)
  return (
    <fieldset ref={ref} className="seg">
      <legend className="vh">{legend}</legend>
      {options.map((o) => (
        <label key={o.value}><input type="radio" name={name} checked={o.value === value} onChange={() => onValue(o.value)} />{o.label}</label>
      ))}
    </fieldset>
  )
}

export function Check({ label, help, className = '', ...input }: { label: ReactNode; help?: string } & ComponentProps<'input'>) {
  const id = useId()
  const ref = useRecorded<HTMLLabelElement>(() => Boolean(input.checked))
  return (
    <label ref={ref} className={`check ${className}`}>
      <input type="checkbox" {...input} aria-describedby={help && `${id}-h`} />
      {/* With a name of its own, what is written beside the box would only repeat part of it. */}
      <span aria-hidden={input['aria-label'] ? true : undefined}><b>{label}</b>{help && <small className="note" id={`${id}-h`}>{help}</small>}</span>
    </label>
  )
}

type ButtonProps = ComponentProps<'button'> & { look?: string; icon?: IconName; pending?: boolean; pendingLabel?: string; /** Not now, because of something else on the page. */ off?: boolean }
/** Stays focusable while working: aria-disabled, not disabled, so keyboard users are not thrown out of place. */
export function Button({ look = '', icon, pending, pendingLabel, off, children, onClick, ...button }: ButtonProps) {
  return (
    <button type="button" className={`btn ${look}`} {...button} aria-disabled={pending || off || undefined}
      onClick={(e) => { if (pending || off) e.preventDefault(); else onClick?.(e) }}>
      {pending ? <i className="turn" aria-hidden="true" /> : icon && <Icon name={icon} />}<span>{pending ? pendingLabel ?? children : children}</span>
    </button>
  )
}

export function LinkButton({ look = '', ...button }: ComponentProps<'button'> & { look?: string }) {
  return <button type="button" className={`link ${look}`} {...button} />
}

export function FailureMsg({ failure, title }: { failure: ReturnType<typeof useSubmit>['failure']; title: string }) {
  const t = useTranslations('errors')
  const hint = useFailureHint()(failure)
  if (!failure) return null
  // We know what happened, so "something went wrong on our side" would be untrue. Someone who was signed out gains nothing by trying again either.
  if (hint && (failure.error === 'not_signed_in' || title === t('generic'))) return <Msg kind="bad" title={hint} />
  return <Msg kind="bad" title={title}>{hint && <p className="plain">{hint}</p>}</Msg>
}

export function Dialog({ open, onClose, title, children, actions }: { open: boolean; onClose: () => void; title: string; children?: ReactNode; actions?: ReactNode }) {
  const t = useTranslations('common')
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal()
    if (!open) ref.current?.close()
  }, [open])
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose}>
      {open && (
        <div>
          <h2 id={id}>{title}</h2>
          {children}
          <div className="row">{actions}<Button look="sec" onClick={onClose}>{t(actions ? 'cancel' : 'close')}</Button></div>
        </div>
      )}
    </dialog>
  )
}

export function MoreMenu({ children }: { children: ReactNode }) {
  const t = useTranslations('common')
  const ref = useRef<HTMLDetailsElement>(null)
  const close = () => ref.current?.removeAttribute('open')
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) ref.current?.removeAttribute('open') }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [])
  return (
    <details ref={ref} className="menu"
      // Safari does not focus a clicked button. It reports null here, or focuses what surrounds the menu; closing then would swallow the click.
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && !e.relatedTarget.contains(e.currentTarget)) close() }}
      onKeyDown={(e) => { if (e.key === 'Escape') { close(); ref.current?.querySelector('summary')?.focus() } }}>
      <summary aria-label={t('moreActions')}><Icon name="dots" /></summary>
      <div onClick={close}>{children}</div>
    </details>
  )
}
