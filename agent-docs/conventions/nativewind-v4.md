# NativeWind v4: the silent failure modes

Rules version of this: `.claude/rules/nativewind.md`. This doc is the *why*.

## Why v4 fails quietly

A `className` goes through two halves that never see your runtime values: a **build-time CSS
pipeline**, where Tailwind statically scans the *raw text* of source files and Metro injects
the compiled rules, and a **runtime interop layer** (`react-native-css-interop`) that looks a
rule up when a *registered* component renders. Anything the scan cannot see, or any component
the interop does not know, produces no style and no warning. NativeWind v2 interpreted class
strings at render time, so v2-era patterns — runtime-built strings, `space-*`, last class
wins — look right and do nothing.

## 1. Only registered components respond to `className`

The interop registers a fixed set of core RN components (the list is
`react-native-css-interop/dist/runtime/components.js`; `Modal` is not on it). Every
third-party component's `className` is dropped, and it renders at default size, invisible, or
with a broken layout. Register it once with `cssInterop()` in
`src/components/styledComponents.ts` and import it from there.

## 2. Conflicting classes resolve by stylesheet order, not string order

The winner is whichever rule Tailwind emitted *later in the generated stylesheet*. For colors
that is the key order of `colors` in `src/styles/tailwindTheme.json`, so a base `bg-white` or
`text-white` beats nearly any override — and reordering that file can break a component
nobody touched. Arbitrary values sort too: `Button`'s own `border-[3px]` beats a caller's
`border-[2px]`.

**A component's default versus a caller's override:** merge with `tailwind-merge`'s
`twMerge()`, caller last. It resolves same-property conflicts last-argument-wins.

**A base class plus a conditional override of the same property:**

```js
// BROKEN — bg-inatGreen never wins, because .bg-white is emitted later
className={classnames( "bg-white items-center", {
  "bg-inatGreen": isWhiteOnGreenStyling,
} )}
```

This shipped once as white text on a white banner — invisible, still laid out, still
tappable. Use a ternary so only one class per property is ever emitted, or wrap the build-up
in `twMerge( classnames( ... ) )`.

**Do not blanket-replace `classnames()` with `twMerge()`** — `twMerge` ignores object
arguments, so a find-and-replace deletes every conditional class:

```js
twMerge( "bg-white", { "bg-inatGreen": true } )                // => "bg-white"     dropped
twMerge( classnames( "bg-white", { "bg-inatGreen": true } ) )  // => "bg-inatGreen" correct
```

## 3. An inline `style` always beats a `className` for the same property

So a hardcoded default style silently overrides every caller's class. Express a default a
caller might override as a class merged with `twMerge` (`INatIconButton`'s
`DEFAULT_DIM_CLASSES`), or skip the style when the caller's class covers it (`InatText`'s
`textAlign`).

Setting a style key to `undefined` is not the same as omitting it — an explicit `undefined`
overwrites a value merged in from elsewhere, and only a snapshot shows it:

```tsx
{ width: someCondition ? undefined : width }        // WRONG — key present
{ ...( someCondition ? {} : { width } ) }           // CORRECT — key absent
```

## 4. A class name built from a template literal never compiles

`` `h-[${BUTTON_DIM}px]` `` reaches the scanner as that literal text, so no `h-[40px]` rule
exists. The element falls back to whatever its flex classes produce. Write the literal class;
prefer the scale utility when the px value maps cleanly (`40px` = `h-10`, `44px` = `h-11` at
this app's 16px rem). A genuinely runtime-dynamic value has to go through `style`.

Interpolating a *whole* class (`` `${sectionClass} flex-1` ``) is fine. A class that happens
to work because the same literal appears elsewhere in `src/` is not: `OfflineNotice` built
`` `text-${color}` `` and rendered only because `text-white` was used somewhere else.

ESLint (`no-restricted-syntax` in `.eslintrc.js`) flags an expression glued to class text
inside a `*className` attribute or a `classnames()`/`twMerge()` call. A class string built in
a plain variable escapes it.

## 5. `space-x-*` / `space-y-*` compile to nothing

v2 polyfilled them; v4 emits no rule. Use `gap-x-*` / `gap-y-*`. ESLint flags them.

## 6. `h-full` does not fill a list's content container

A percentage height resolves against the parent's height, and FlashList's content container
is only as tall as its content, so an empty state centered with `h-full justify-center` sits
at the top of the screen. Give the list `contentContainerStyle={{ flexGrow: 1 }}` and the
empty view `flex-1 items-center justify-center` (`NotificationsList`, `ObservationsFlashList`).
`w-full` plus a horizontal margin overflows the same way; use `self-stretch`.

## Testing

Jest runs both halves itself (`tests/jest.globalSetup.js`, `tests/nativewind.setup.js`), so a
test can assert the resolved style — the only automated catch for the failures above. That
setup reaches into undocumented `react-native-css-interop/dist/...` paths; if classes stop
resolving in tests after an upgrade, look there first.

**In a `jest.mock()` factory, do not call `createElement` on a `React` binding from
`require( "react" )`.** The interop's Babel plugin rewrites `React.createElement` to a hoisted
import, which a mock factory may not reference ("module factory is not allowed to reference
out-of-scope variables"). Use `jest.requireActual( "react" )`, as `tests/jest.setup.js` does.
