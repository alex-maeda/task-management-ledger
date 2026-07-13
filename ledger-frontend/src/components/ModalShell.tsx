import { useEffect } from 'react'
import type { MouseEvent, ReactNode } from 'react'

interface Props {
  label: string
  role?: 'dialog' | 'alertdialog'
  narrow?: boolean
  onClose: () => void
  children: ReactNode
}

/** Overlay that owns dismissal for every dialog: Escape and backdrop click both close. */
export default function ModalShell({ label, role = 'dialog', narrow = false, onClose, children }: Props) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function handleBackdrop(event: MouseEvent) {
    if (event.target === event.currentTarget) onClose()
  }

  return (
    <div className="overlay" onMouseDown={handleBackdrop}>
      <div className={`modal${narrow ? ' modal-narrow' : ''}`} role={role} aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>
  )
}
