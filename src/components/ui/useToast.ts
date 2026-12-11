import { useContext } from 'react';
import { ToastContext } from './toastContext';
import type { PushToast } from './toastContext';

/** Lets any component push a toast (mutation feedback: saved, deleted, failed). */
export function useToast(): PushToast {
  return useContext(ToastContext);
}
