# Navigation Architecture

React Navigation 7. `src/navigation/RootStackNavigator.tsx` is the tree; this
doc covers what the tree does not explain.

## Where a new screen goes

| Scenario | Navigator | Tabs visible? |
|----------|-----------|---------------|
| Reachable from a tab *and* from the camera/ObsEdit flow | `SharedStackScreens` | Yes |
| Full-screen flow (camera, media capture) | `NoBottomTabStackNavigator` | No |
| Screen belonging to the tabs only | `TabStackNavigator` | Yes |
| Auth screen | `LoginStackNavigator` | No |
| Onboarding step replayed from Settings | `OnboardingReplayStackNavigator` | No |

`SharedStackScreens` is registered in both `TabStackNavigator` and
`NoBottomTabStackNavigator`, which is what lets one flow cross contexts — Camera
(no tabs) → Match → ObsEdit → ObsList (tab) — without losing its back stack.
Each navigator has a matching param list in `src/navigation/types.ts`.

## Tab history does not last

`backBehavior: "history"` and `freezeOnBlur` make tabs look persistent. They are
not:

- `<Mortal>` wraps the whole tab navigator, so any trip to
  `NoBottomTabStackNavigator` unmounts all four tab stacks.
- `CustomTabBarContainer` resets the Menu and Notifications stacks when you leave
  them, and resets any tab whose icon is tapped while it is active.

## A screen may have no history

A screen entered by a deep link or a reset has nothing to go back to. A custom
back button must check `navigation.canGoBack()` and fall back, as
`ContextHeader` does (to ObsList in the Observations tab).

## Root resets during onboarding

`TabNavigator` stays registered while `OnboardingStackNavigator` is shown,
because React Navigation drops a reset that names an unregistered route and the
carousel exits by resetting to `TabNavigator`. The consequence: any root-level
reset to `TabNavigator` during onboarding — `navigateToObsDetails` from a deep
link included — removes the carousel without setting `onboardingShown`, and it
returns on next launch.

## Deep links are hand-rolled

There is no React Navigation `linking` config. Two separate parsers:

- `src/components/hooks/useLinking.ts` handles URLs the OS opens the app with:
  only `www.inaturalist.org`, only `/observations/{id}` and the
  email-confirmation URLs.
- `src/sharedHelpers/inatUrlNavigation.ts` handles iNat links tapped inside the
  app (`UserText`): more hosts, and observations, taxa, projects, users and posts.

ObsDetails takes only a `uuid`, so both resolve an observation id through the
API before navigating.
