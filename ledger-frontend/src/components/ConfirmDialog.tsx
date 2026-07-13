import ModalShell from './ModalShell'

interface Props {
  title: string
  body: string
  confirmLabel: string
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({ title, body, confirmLabel, busy, onConfirm, onCancel }: Props) {
  return (
    <ModalShell label={title} role="alertdialog" narrow onClose={onCancel}>
      <h2 className="modal-title">{title}</h2>
      <p className="modal-body">{body}</p>
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </ModalShell>
  )
}
