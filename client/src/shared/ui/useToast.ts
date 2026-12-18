import { useCallback, useEffect, useState } from "react";

export interface ToastData { msg: string; undo?: () => void }

export function useToast(ms = 4000) {
  const [toast, setToast] = useState<ToastData | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), ms);
    return () => clearTimeout(t);
  }, [toast, ms]);
  const show = useCallback((msg: string, undo?: () => void) => setToast({ msg, undo }), []);
  const hide = useCallback(() => setToast(null), []);
  return { toast, show, hide };
}
