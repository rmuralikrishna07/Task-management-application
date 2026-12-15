import { X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'info' | 'success' | 'error';
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.tone || 'info'}`} role="status" aria-live="polite">
      <span>{toast.text}</span>
      {toast.onUndo && (
        <button
          type="button"
          className="toast-undo-btn"
          onClick={() => {
            toast.onUndo?.();
            onDismiss();
          }}
        >
          {toast.undoLabel || 'Undo'}
        </button>
      )}
      <button
        type="button"
        className="toast-close-btn"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <X size={14} />
      </button>
    </div>
  );
}
