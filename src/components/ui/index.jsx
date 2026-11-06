import { cloneElement, useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { scaleIn, sheet as sheetMotion } from '../../lib/motion'
import './ui.css'

export function Spinner({ size = 'md', label = 'Memuat' }) {
  return <span className={`ui-spinner ui-spinner--${size}`} role="status" aria-label={label} />
}

export function Button({ variant = 'primary', size = 'md', icon, iconRight, loading = false, loadingText = 'Memproses…', className = '', children, disabled, type = 'button', ...props }) {
  return (
    <button className={`ui-button ui-button--${variant} ui-button--${size}${className ? ` ${className}` : ''}`} type={type} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading ? <><Spinner size="sm" label={loadingText} /><span>{loadingText}</span></> : <>{icon && <span className="ui-button__icon" aria-hidden="true">{icon}</span>}<span>{children}</span>{iconRight && <span className="ui-button__icon" aria-hidden="true">{iconRight}</span>}</>}
    </button>
  )
}

export function IconButton({ icon, label, className = '', variant = 'ghost', ...props }) {
  return <Button className={`ui-icon-button${className ? ` ${className}` : ''}`} variant={variant} aria-label={label} title={label} {...props}>{icon}</Button>
}

export function Input({ className = '', error, ...props }) {
  return <input className={`ui-control ui-input${error ? ' is-error' : ''}${className ? ` ${className}` : ''}`} aria-invalid={error ? 'true' : undefined} {...props} />
}

export function Textarea({ className = '', error, ...props }) {
  return <textarea className={`ui-control ui-textarea${error ? ' is-error' : ''}${className ? ` ${className}` : ''}`} aria-invalid={error ? 'true' : undefined} {...props} />
}

export function Select({ className = '', error, children, ...props }) {
  return <select className={`ui-control ui-select${error ? ' is-error' : ''}${className ? ` ${className}` : ''}`} aria-invalid={error ? 'true' : undefined} {...props}>{children}</select>
}

export function Field({ label, id, hint, error, required = false, children, className = '' }) {
  const generatedId = useId()
  const controlId = id || generatedId
  const helpId = `${controlId}-help`
  const errorId = `${controlId}-error`
  const describedBy = [hint && helpId, error && errorId].filter(Boolean).join(' ') || undefined
  const control = children?.type
    ? cloneElement(children, { id: children.props.id || controlId, 'aria-describedby': [children.props['aria-describedby'], describedBy].filter(Boolean).join(' ') || undefined, 'aria-invalid': error ? 'true' : children.props['aria-invalid'] })
    : children

  return (
    <div className={`ui-field${error ? ' has-error' : ''}${className ? ` ${className}` : ''}`}>
      {label && <label className="ui-field__label" htmlFor={controlId}>{label}{required && <span className="ui-field__required" aria-hidden="true"> *</span>}{required && <span className="ui-visually-hidden"> (wajib diisi)</span>}</label>}
      {control}
      {hint && !error && <p className="ui-field__hint" id={helpId}>{hint}</p>}
      {error && <p className="ui-field__error" id={errorId} role="alert">{error}</p>}
    </div>
  )
}

export function Card({ as, interactive = false, href, onClick, className = '', children, ...props }) {
  const classes = `ui-card${interactive ? ' ui-card--interactive' : ''}${className ? ` ${className}` : ''}`
  if (href) return <a className={classes} href={href} {...props}>{children}</a>
  if (interactive && onClick) return <button className={classes} type="button" onClick={onClick} {...props}>{children}</button>
  const Component = as || 'article'
  return <Component className={classes} {...props}>{children}</Component>
}

export function Badge({ variant = 'neutral', className = '', children, ...props }) {
  return <span className={`ui-badge ui-badge--${variant}${className ? ` ${className}` : ''}`} {...props}>{children}</span>
}

export function Chip({ selected = false, interactive = false, className = '', children, ...props }) {
  const classes = `ui-chip${selected ? ' is-selected' : ''}${interactive ? ' ui-chip--interactive' : ''}${className ? ` ${className}` : ''}`
  if (interactive) return <button type="button" className={classes} aria-pressed={selected} {...props}>{children}</button>
  return <span className={classes} {...props}>{children}</span>
}

export function Avatar({ src, alt = '', name = '', size = 'md', className = '' }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  return <span className={`ui-avatar ui-avatar--${size}${className ? ` ${className}` : ''}`} role={alt ? undefined : 'img'} aria-label={alt || name || 'Avatar'}>{src ? <img src={src} alt={alt || name} /> : <span aria-hidden="true">{initials || '?'}</span>}</span>
}

export function Feedback({ variant = 'info', title, children, className = '', ...props }) {
  const role = variant === 'error' ? 'alert' : 'status'
  return <div className={`ui-feedback ui-feedback--${variant}${className ? ` ${className}` : ''}`} role={role} aria-live={role === 'status' ? 'polite' : 'assertive'} aria-atomic="true" {...props}>{title && <strong>{title}</strong>}{children && <span>{children}</span>}</div>
}

export function Toast({ message, type = 'info', onClose, closeLabel = 'Tutup notifikasi' }) {
  return (
    <div className={`ui-toast ui-toast--${type}`} role="status" aria-live="polite" aria-atomic="true">
      <span>{message}</span>
      {onClose && <IconButton icon="×" label={closeLabel} onClick={onClose} />}
    </div>
  )
}

export function Skeleton({ width, height = 16, radius = 'md', className = '' }) {
  return <span className={`ui-skeleton ui-skeleton--${radius}${className ? ` ${className}` : ''}`} aria-hidden="true" style={{ width, height }} />
}

export function EmptyState({ icon = '✦', title, description, action, className = '' }) {
  return <section className={`ui-empty-state${className ? ` ${className}` : ''}`} aria-label={title}><span className="ui-empty-state__icon" aria-hidden="true">{icon}</span><h3>{title}</h3>{description && <p>{description}</p>}{action}</section>
}

export function SegmentedControl({ value, onChange, items, label, className = '' }) {
  return <div className={`ui-segmented${className ? ` ${className}` : ''}`} role="group" aria-label={label}>{items.map(item => <button key={item.value} type="button" className={`ui-segmented__item${item.value === value ? ' is-selected' : ''}`} aria-pressed={item.value === value} onClick={() => onChange(item.value)}>{item.label}</button>)}</div>
}

export function Tabs({ value, onChange, items, label, className = '' }) {
  const onKeyDown = (event, index) => {
    let next
    if (event.key === 'ArrowRight') next = (index + 1) % items.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = items.length - 1
    else return
    event.preventDefault()
    onChange(items[next].value)
    event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[next]?.focus()
  }
  return <div className={`ui-tabs${className ? ` ${className}` : ''}`} role="tablist" aria-label={label}>{items.map((item, index) => <button key={item.value} type="button" role="tab" id={`tab-${item.value}`} aria-controls={`panel-${item.value}`} aria-selected={item.value === value} tabIndex={item.value === value ? 0 : -1} className={`ui-tabs__tab${item.value === value ? ' is-selected' : ''}`} onClick={() => onChange(item.value)} onKeyDown={event => onKeyDown(event, index)}>{item.label}</button>)}</div>
}

export function Dialog({ open, onClose, title, children, className = '', closeLabel = 'Tutup dialog' }) {
  const titleId = useId()
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const frame = requestAnimationFrame(() => panelRef.current?.querySelector('[data-autofocus]')?.focus() || panelRef.current?.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')?.focus())
    const handleKeyDown = event => {
      if (event.key === 'Escape') { event.preventDefault(); onClose?.(); return }
      if (event.key !== 'Tab' || !panelRef.current) return
      const focusable = [...panelRef.current.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      if (!focusable.length) { event.preventDefault(); panelRef.current.focus(); return }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && (document.activeElement === first || !panelRef.current.contains(document.activeElement))) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && (document.activeElement === last || !panelRef.current.contains(document.activeElement))) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (previousFocus instanceof HTMLElement) requestAnimationFrame(() => previousFocus.focus())
    }
  }, [open, onClose])

  if (typeof document === 'undefined') return null
  return createPortal(
    <AnimatePresence>
      {open && <motion.div className="ui-dialog-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose?.() }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
        <motion.section ref={panelRef} className={`ui-dialog${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} variants={className.includes('ui-sheet') ? sheetMotion : scaleIn} initial="initial" animate="animate" exit="exit">
          <header className="ui-dialog__header"><h2 id={titleId}>{title}</h2><IconButton icon="×" label={closeLabel} onClick={onClose} data-autofocus /></header>
          <div className="ui-dialog__body">{children}</div>
        </motion.section>
      </motion.div>}
    </AnimatePresence>, document.body,
  )
}

export function Sheet({ open, onClose, title, children, className = '', closeLabel = 'Tutup panel' }) {
  return <Dialog open={open} onClose={onClose} title={title} closeLabel={closeLabel} className={`ui-sheet${className ? ` ${className}` : ''}`}>{children}</Dialog>
}
