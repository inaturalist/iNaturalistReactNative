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
the resolved style in a test. ESLint catches interpolated class names and `space-x/y-*`;
these it cannot:

- **A `className` on an unregistered component is ignored.** Only core RN components are
  registered automatically. Import third-party visual components from
  `components/styledComponents` instead of the raw package, and register a new one there with
  `cssInterop` before you rely on `className`.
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
