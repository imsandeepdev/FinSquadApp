import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { Keyboard, Platform } from 'react-native';

interface FieldState {
  /** false = locked / disabled: the order skips it. */
  enabled: boolean;
  filled: boolean;
  /** Opens a sheet (dropdown, date) instead of the keyboard. */
  picker?: boolean;
  /** Focus the input, or open the picker (a picker is opened only by the agent's tap). */
  focus: () => void;
}
interface Entry extends FieldState {
  node: React.RefObject<any>;
}
interface FormOrder {
  entries: Entry[];
  changed: () => void;
}

const FormFocusContext = createContext<FormOrder | null>(null);

/**
 * Keyboard "Next" for a whole screen or sheet. Every AppTextInput, AppDropdown and AppDatePicker inside
 * registers itself, so a screen wires nothing: the order is the order on screen, also when fields come and go.
 * Only text inputs get focus by themselves; dropdowns and calendars wait for a tap.
 */
export const FormFocusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const entries = useRef<Entry[]>([]).current;
  const [version, changed] = useReducer((n: number) => n + 1, 0);
  // A new value on every change, so each field works out again whether a field follows it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(() => ({ entries, changed }), [entries, version]);
  return <FormFocusContext.Provider value={value}>{children}</FormFocusContext.Provider>;
};

const FOLLOWING = 4; // Node.DOCUMENT_POSITION_FOLLOWING

/** Is b after a on screen? The test renderer has no document positions: there, mount order. */
const isAfter = (entries: Entry[], a: Entry, b: Entry): boolean =>
  a.node.current?.compareDocumentPosition && b.node.current
    ? // eslint-disable-next-line no-bitwise
      (a.node.current.compareDocumentPosition(b.node.current) & FOLLOWING) !== 0
    : entries.indexOf(b) > entries.indexOf(a);

const following = (entries: Entry[], from: Entry, wanted: (e: Entry) => boolean): Entry | undefined =>
  entries
    .filter(e => e !== from && e.enabled && wanted(e) && isAfter(entries, from, e))
    .reduce<Entry | undefined>((first, e) => (!first || isAfter(entries, e, first) ? e : first), undefined);

/**
 * Where "Next" goes: only ever a text input. A picker that has a value is passed over; an empty one ends the run
 * (the keyboard closes), because a sheet that opens by itself is in the agent's way.
 */
const nextOf = (entries: Entry[], from: Entry) => {
  const next = following(entries, from, e => !(e.picker && e.filled));
  return next?.picker ? undefined : next;
};

export const useFormField = (state: FieldState) => {
  const form = useContext(FormFocusContext);
  const node = useRef<any>(null);
  const entry = useRef<Entry>({ ...state, node }).current;
  const picked = useRef(false);

  useEffect(() => {
    Object.assign(entry, state);
  });

  const entries = form?.entries;
  const changed = form?.changed;
  useEffect(() => {
    if (!entries || !changed) return;
    entries.push(entry);
    return () => {
      entries.splice(entries.indexOf(entry), 1);
      changed();
    };
  }, [entries, changed, entry]);

  const skipped = !state.enabled || (!!state.picker && state.filled);
  useEffect(() => changed?.(), [changed, skipped]);

  const registered = () => !!form && form.entries.includes(entry);
  // undefined until registered: iOS draws the number pad's Next / Done bar once and keeps its first label.
  const returnKeyType = useMemo(
    () => (!registered() ? undefined : nextOf(form!.entries, entry) ? ('next' as const) : ('done' as const)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form, entry],
  );

  const goNext = () => {
    const next = registered() ? nextOf(form!.entries, entry) : undefined;
    if (next) next.focus();
    else Keyboard.dismiss();
  };

  /** Modal onDismiss (iOS only): iOS drops a sheet or keyboard opened while the old sheet is still closing. */
  const onDismiss = () => {
    if (!picked.current) return;
    picked.current = false;
    const next = registered() ? following(form!.entries, entry, () => true) : undefined;
    // Correcting one value in a filled form must not pull the agent to another field; another picker never opens by itself.
    if (next && !next.filled && !next.picker) next.focus();
  };
  /** A picker got its value: go on once its sheet is gone. */
  const onPicked = () => {
    picked.current = true;
    if (Platform.OS !== 'ios') setTimeout(onDismiss, 300); // Android has no onDismiss; the keyboard needs the window back
  };

  return { node, returnKeyType, goNext, onPicked, onDismiss };
};
