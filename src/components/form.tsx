'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react'
import { Icon, type IconName } from './icon'
import { Msg } from './ui'
import type { useSubmit } from './use-submit'
import { useFailureHint } from './use-submit'

type Shared = { label: ReactNode; help?: ReactNode; error?: string | false | null; optional?: boolean }

function Frame({ id, label, help, error, optional, children }: Shared & { id: string; children: ReactNode }) {
  const t = useTranslations('common')
  return (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <> <span className="soft note" style={{ fontWeight: 400 }}>{t('optional')}</span></>}</label>
      {children}
      {help && <small id={`${id}-h`}>{help}</small>}
      {error && <p className="err" id={`${id}-e`}><Icon name="alert" />{error}</p>}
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
  return (
    <Frame {...{ id, label, help, error, optional }}>
      {/* The blank placeholder is what the right-to-left fix in nadi.css looks for. */}
      <input type="text" dir="auto" placeholder=" " {...input} {...described(id, { label, help, error })} onChange={(e) => onValue(e.target.value)} />
    </Frame>
  )
}

type AreaProps = Shared & Omit<ComponentProps<'textarea'>, 'onChange'> & { onValue: (value: string) => void }
export function TextArea({ label, help, error, optional, onValue, ...area }: AreaProps) {
  const id = useId()
  return (
    <Frame {...{ id, label, help, error, optional }}>
      <textarea dir="auto" rows={3} placeholder=" " {...area} {...described(id, { label, help, error })} onChange={(e) => onValue(e.target.value)} />
    </Frame>
  )
}

/** Moves the reader's focus to what just appeared, so it is read out and the keyboard continues from there. */
export function Arrived({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  return <div ref={ref} tabIndex={-1}>{children}</div>
}

export type Option = { value: string; label: string }
type SelectProps = Shared & Omit<ComponentProps<'select'>, 'onChange'> & { options: Option[]; onValue: (value: string) => void; placeholder?: string }
export function SelectField({ label, help, error, optional, options, onValue, placeholder, ...select }: SelectProps) {
  const id = useId()
  return (
    <Frame {...{ id, label, help, error, optional }}>
      <select {...select} {...described(id, { label, help, error })} onChange={(e) => onValue(e.target.value)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Frame>
  )
}

type ChoiceProps<T extends string> = { legend: string; options: { value: T; label: string }[]; value: T; onValue: (value: T) => void }
export function Radios<T extends string>({ legend, options, value, onValue, help }: ChoiceProps<T> & { help?: string }) {
  const name = useId()
  return (
    <fieldset>
      <legend>{legend}</legend>
      {help && <p className="help">{help}</p>}
      <div className="opts">
        {options.map((o) => (
          <label key={o.value} className="opt"><input type="radio" name={name} checked={o.value === value} onChange={() => onValue(o.value)} /><b>{o.label}</b></label>
        ))}
      </div>
    </fieldset>
  )
}

export function Segmented<T extends string>({ legend, options, value, onValue }: ChoiceProps<T>) {
  const name = useId()
  return (
    <fieldset>
      <legend className="vh">{legend}</legend>
      <div className="seg">
        {options.map((o) => (
          <label key={o.value}><input type="radio" name={name} checked={o.value === value} onChange={() => onValue(o.value)} />{o.label}</label>
        ))}
      </div>
    </fieldset>
  )
}

export function Check({ label, help, ...input }: { label: string; help?: string } & ComponentProps<'input'>) {
  const id = useId()
  return (
    <label className="opt">
      <input type="checkbox" {...input} aria-describedby={help && `${id}-h`} />
      <b>{label}</b>
      {help && <small className="help" id={`${id}-h`}>{help}</small>}
    </label>
  )
}

type ButtonProps = ComponentProps<'button'> & { look?: string; icon?: IconName; pending?: boolean; pendingLabel?: string }
/** Stays focusable while working: aria-disabled, not disabled, so keyboard users are not thrown out of place. */
export function Button({ look = '', icon, pending, pendingLabel, children, onClick, ...button }: ButtonProps) {
  return (
    <button type="button" className={`btn ${look}`} {...button} aria-disabled={pending || undefined}
      onClick={(e) => { if (pending) e.preventDefault(); else onClick?.(e) }}>
      {icon && <Icon name={icon} />}{pending ? pendingLabel ?? children : children}
    </button>
  )
}

export function LinkButton({ look = '', ...button }: ComponentProps<'button'> & { look?: string }) {
  return <button type="button" className={`link ${look}`} {...button} />
}

export function FailureMsg({ failure, title }: { failure: ReturnType<typeof useSubmit>['failure']; title: string }) {
  const hint = useFailureHint()(failure)
  // Nothing went wrong on our side, and trying again would not help.
  if (failure?.error === 'not_signed_in') return <Msg kind="bad" title={hint} />
  return failure && <Msg kind="bad" title={title}>{hint && <p>{hint}</p>}</Msg>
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
        <div className="stack">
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
      // Safari does not focus a clicked button and reports null here; closing then would swallow the click.
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close() }}
      onKeyDown={(e) => { if (e.key === 'Escape') { close(); ref.current?.querySelector('summary')?.focus() } }}>
      <summary aria-label={t('moreActions')}><Icon name="dots" /></summary>
      <div onClick={close}>{children}</div>
    </details>
  )
}
