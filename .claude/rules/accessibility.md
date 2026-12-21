---
paths:
  - "**/src/components/**"
---

# Accessibility

- Lint will not catch a missing label: the a11y rules only warn, the commit-time autofix
  satisfies `has-valid-accessibility-descriptors` by inserting `accessibilityRole="button"`,
  and custom components are never inspected. Label every control whose meaning is not in its
  visible text, and replace an inserted `"button"` role when the element is a link, tab or
  checkbox.
- A Reanimated sequence that ends hidden (a toast) never shows under Reduce Motion: it jumps
  to its end value. Automation simulators ship with Reduce Motion on, so check that before
  reporting an animation as missing.
