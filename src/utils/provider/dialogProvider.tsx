import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import ConfirmDialog, { ConfirmOptions } from '../../components/ConfirmDialog';

interface DialogContextProps {
  /** Resolves true when the user taps the action button, false on cancel / backdrop / back. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

// Without a provider (isolated screens, smoke tests) confirm() answers "no" instead of crashing.
const DialogContext = createContext<DialogContextProps>({ confirm: async () => false });

/** One app-wide confirm dialog: `const ok = await useDialog().confirm({...})`. */
export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback((o: ConfirmOptions) => {
    resolver.current?.(false); // a newer dialog cancels an unanswered one
    return new Promise<boolean>(resolve => {
      resolver.current = resolve;
      setOptions(o);
    });
  }, []);

  const settle = useCallback((ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOptions(null);
  }, []);

  const value = useMemo(() => ({ confirm }), [confirm]);
  const last = useRef<ConfirmOptions>({ title: '' });
  if (options) {
    last.current = options;
  }

  return (
    <DialogContext.Provider value={value}>
      {children}
      <ConfirmDialog visible={!!options} {...last.current} onConfirm={() => settle(true)} onCancel={() => settle(false)} />
    </DialogContext.Provider>
  );
};

export const useDialog = () => useContext(DialogContext);
