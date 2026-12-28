---
paths:
  - "**/src/components/**"
  - "**/src/navigation/**"
  - "**/src/appConstants/**"
---

# NativeWind

## NativeWind v4 silently drops styles

None of these warns. Assume a style has no effect until you have seen it render, or asserted
the resolved style in a test. ESLint catches `space-x/y-*` and interpolation written inside a
`*className` attribute or a `classnames()`/`twMerge()` call, not a class string built in a
variable; these it cannot catch at all:

- **A `className` on an unregistered component is ignored.** Most core RN components are
  registered automatically, but not all (`Modal` isn't). Import third-party visual components
  from `components/styledComponents` instead of the raw package, and register a new one there
  with `cssInterop` before you rely on `className`.
- **Never emit two classes for one property.** The winner is whichever rule comes later in the
  generated stylesheet, not in your string, so a base `bg-white` beats a conditional
  `bg-inatGreen`. Use a ternary, or merge a caller's override with `twMerge`, override last.
  `twMerge` silently drops object arguments, so wrap instead of replacing:
  `twMerge( classnames( ... ) )`, never `twMerge( "a", { b: cond } )`.
- **An inline `style` always beats a `className`** for the same property, so a default a
  caller may override belongs in a class.
- **`h-full` does not fill a list's content container.** A percentage height has nothing to
  resolve against there, so an empty state stays at the top. Give the list
  `contentContainerStyle={{ flexGrow: 1 }}` and the empty view `flex-1`.
