---
paths:
  - "**/src/components/**"
---

# Accessibility

- **ESLint does not guarantee a label.** `.eslintrc.js` sets every `react-native-a11y` rule to
  warn, so none fails lint or CI. `has-valid-accessibility-descriptors` only inspects
  `Pressable`, `Touchable*` and `TextInput` by element name and is satisfied by a role alone;
  its autofix, run by lint-staged at commit, inserts `accessibilityRole="button"` on any that
  has neither. Wrapped controls (any custom component) are not inspected at all. Give every
  control whose meaning is not in its visible text, such as an icon-only button, an
  `accessibilityLabel` — `INatIconButton` already makes it a required prop.
- `accessibilityRole` matches behavior, not appearance; replace an auto-inserted `"button"`
  when the element is a link, tab, or checkbox.
- Layouts that must change at a large font scale switch on `useFontScale`;
  `maxFontSizeMultiplier` only where a layout genuinely cannot flex.
- Reanimated animations already follow the system Reduce Motion setting by jumping to their
  end value, so a sequence that ends hidden (a toast) never shows. RN's `Animated` does not
  follow it; check `AccessibilityInfo.isReduceMotionEnabled` yourself.
