import type { ToastData } from "./useToast";

export function Toast({ toast, onHide }: { toast: ToastData | null; onHide: () => void }) {
  if (!toast) return null;
  return (
    <div className="toast" role="status">
      <span>{toast.msg}</span>
      {toast.undo && <button className="link" onClick={() => { toast.undo?.(); onHide(); }}>desfazer</button>}
    </div>
  );
}
