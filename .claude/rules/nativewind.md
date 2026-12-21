---
paths:
  - "**/src/components/**"
  - "**/src/navigation/**"
  - "**/src/appConstants/**"
---

# NativeWind

Why each of these fails: `agent-docs/conventions/nativewind-v4.md`.

## NativeWind v4 silently drops styles

None of these warns. Assume a style has no effect until you have seen it render, or asserted
the resolved style in a test.

- **A `className` on an unregistered component is ignored.** Only core RN components are
  registered automatically. Import third-party visual components from
  `components/styledComponents` instead of the raw package, and register a new one there with
  `cssInterop` before you rely on `className`.
- **Never interpolate inside a class name** — `` `h-[${DIM}px]` `` produces zero CSS, because
  Tailwind scans raw source text and never evaluates JS. Write the literal (`"h-10"` or
  `"h-[40px]"`), or use `style` when the value is genuinely dynamic.
- **Never emit two classes for one property.** The winner is whichever rule comes later in the
  generated stylesheet, not in your string, so a base `bg-white` beats a conditional
  `bg-inatGreen`. Use a ternary, or merge a caller's override with `twMerge`, override last.
- **`twMerge` silently drops object arguments.** Wrap instead of replacing:
  `twMerge( classnames( ... ) )`, never `twMerge( "a", { b: cond } )`.
- **An inline `style` always beats a `className`** for the same property, so a default a
  caller may override belongs in a class. Omit a style key rather than setting it to
  `undefined`.
- **`space-x-*` / `space-y-*` compile to nothing.** Use `gap-x-*` / `gap-y-*`.

## New code

Use NativeWind, not `StyleSheet.create()`, even in a file that already has legacy styles.

Tablets are not a target: lay out for phones, and don't add tablet-specific layouts or new
`isTablet` branches. Leave the existing ones as they are.
