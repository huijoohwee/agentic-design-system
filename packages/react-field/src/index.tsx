import React from 'react'
import { FIELD } from '../../../site/field.js'
import '../../../site/vendor/shared-ui-profile.css'
import '../../../site/field.css'

/** Spread these on the control, so its label, hint and error stay joined to it. */
export type FieldControlProps = {
  id: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-invalid'?: true
}
export type FieldProps = {
  label: string
  /** Render one control, or one group when `group` is set. */
  children: (control: FieldControlProps) => React.ReactNode
  hint?: React.ReactNode
  error?: React.ReactNode
  /** A short word after the label, such as “Optional”. */
  note?: React.ReactNode
  /** The value of a slider or progress bar, in words. */
  value?: React.ReactNode
  group?: boolean
  id?: string
}

/** One labelled value with its hint and its error. The host owns the value and the message. */
export function Field({ label, children, hint, error, note, value, group = false, id }: FieldProps) {
  const generated = React.useId()
  const control = id ?? generated
  const name = <>{label}{note != null && <> <small className={FIELD.note}>{note}</small></>}</>
  const described = [error ? `${control}-error` : '', hint ? `${control}-hint` : ''].filter(Boolean).join(' ')
  return <div className={`${FIELD.field} agentic-form-controls`}>
    {group ? <span id={`${control}-label`} className={FIELD.label}>{name}</span>
      : <label htmlFor={control} className={FIELD.label}>{name}</label>}
    {value != null && <output htmlFor={control} aria-live="off" className={FIELD.value}>{value}</output>}
    {children({
      id: control,
      'aria-labelledby': group ? `${control}-label` : undefined,
      'aria-describedby': described || undefined,
      'aria-invalid': error ? true : undefined,
    })}
    {hint && <p id={`${control}-hint`} className={FIELD.hint}>{hint}</p>}
    <p id={`${control}-error`} role="alert" className={FIELD.error} hidden={!error}>{error}</p>
  </div>
}

export type SwitchProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'role' | 'className' | 'style' | 'onChange'> & {
  onCheckedChange?: (checked: boolean) => void
}

/** A native checkbox with the switch role, for a setting that applies at once. */
export const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(function Switch({ onCheckedChange, ...props }, ref) {
  return <input {...props} ref={ref} type="checkbox" role="switch" className={FIELD.switch}
    onChange={event => onCheckedChange?.(event.target.checked)} />
})
