// React Native resolves "padding" vs "paddingHorizontal" vs "paddingLeft" by SPECIFICITY, whatever the order:
// the most specific key wins. On the web the plain-object styles become inline CSS, which beats the classes of
// StyleSheet.create styles, so [{ padding: 0 }, { paddingHorizontal: 14 }] lost its 14. Called for every element's
// style; only when two keys of one family conflict does it return a new, already-resolved style.
const edges = name => ({
  all: name,
  h: `${name}Horizontal`,
  v: `${name}Vertical`,
  top: `${name}Top`,
  right: `${name}Right`,
  bottom: `${name}Bottom`,
  left: `${name}Left`,
});
const sides = (all, top, right, bottom, left) => ({ all, top, right, bottom, left });

const FAMILIES = [
  edges('padding'),
  edges('margin'),
  sides('borderWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'),
  sides('borderColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'),
  sides('borderRadius', 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'),
];

const flatten = (style, out) => {
  if (!style) { return out; }
  if (Array.isArray(style)) {
    style.forEach(s => flatten(s, out));
  } else if (typeof style === 'object') {
    Object.assign(out, style);
  }
  return out;
};

const has = (flat, key) => key !== undefined && flat[key] !== undefined;

const conflicts = (flat, f) =>
  (has(flat, f.all) && [f.h, f.v, f.top, f.right, f.bottom, f.left].some(k => has(flat, k))) ||
  (has(flat, f.h) && (has(flat, f.left) || has(flat, f.right))) ||
  (has(flat, f.v) && (has(flat, f.top) || has(flat, f.bottom)));

const pick = (flat, ...keys) => {
  for (const k of keys) {
    if (has(flat, k)) { return flat[k]; }
  }
  return undefined;
};

export function rnPrecedence(style) {
  if (!style || typeof style !== 'object') { return style; }
  let flat = null;
  let out = null;
  for (const f of FAMILIES) {
    flat = flat || flatten(style, {});
    if (!conflicts(flat, f)) { continue; }
    out = out || { ...flat };
    const v = {
      top: pick(flat, f.top, f.v, f.all),
      right: pick(flat, f.right, f.h, f.all),
      bottom: pick(flat, f.bottom, f.v, f.all),
      left: pick(flat, f.left, f.h, f.all),
    };
    [f.all, f.h, f.v].forEach(k => k && delete out[k]);
    ['top', 'right', 'bottom', 'left'].forEach(side => {
      if (v[side] !== undefined) { out[f[side]] = v[side]; }
    });
  }
  return out || style;
}
