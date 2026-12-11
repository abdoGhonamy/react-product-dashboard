import { createContext } from 'react';

export type PushToast = (message: string, kind?: 'success' | 'error') => void;

/** Separate file on purpose: exporting a context from a component file breaks fast refresh. */
export const ToastContext = createContext<PushToast>(() => undefined);
