/** Field levels set on the admin panel (`fields` of 3, 17, 19 and the customer file): what to draw, star, and send. */
import { FieldLevels } from '../../TypeRequest/master/masterTypes';

/** A key the server does not list is always required (the doc's rule). */
const levelOf = (fields: FieldLevels | null | undefined, key: string) => fields?.[key] ?? 'required';

export interface FieldRules {
  /** false: do not draw it. */
  shown: (key: string) => boolean;
  /** Star on the label, and Save waits for it. */
  needed: (key: string) => boolean;
  /** Spread on an input: <AppTextInput {...rules.label('mother')} />. */
  label: (key: string) => { required: boolean; optional: boolean };
}

export const fieldRules = (fields: FieldLevels | null | undefined): FieldRules => {
  const needed = (key: string) => levelOf(fields, key) === 'required';
  return {
    shown: key => levelOf(fields, key) !== 'hidden',
    needed,
    label: key => ({ required: needed(key), optional: !needed(key) }),
  };
};

const isBlank = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (typeof v === 'number' && Number.isNaN(v));

/**
 * The body without blank values and hidden fields: the doc asks to leave them out, never to send '' or 0 instead.
 * `prefix` is for grouped levels ("utilisation.").
 */
export const visibleBody = <T extends object>(values: T, rules: FieldRules, prefix = ''): Partial<T> =>
  Object.fromEntries(Object.entries(values).filter(([key, v]) => rules.shown(prefix + key) && !isBlank(v))) as Partial<T>;
