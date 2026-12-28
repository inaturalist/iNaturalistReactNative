---
paths:
  - "**/src/navigation/**"
---

# Navigation

- **Place a screen by where it is opened from.** A screen reached from a tab *and* from the
  camera/ObsEdit flow goes in `SharedStackScreens`, which both `TabStackNavigator` and
  `NoBottomTabStackNavigator` register; a screen in only one of them cannot be reached from
  the other's flow. Tab-only screens go in `TabStackNavigator`, full-screen flows without the
  tab bar in `NoBottomTabStackNavigator`, and sub-screens of Explore or My Observations in
  `ExploreStackNavigator` / `MyObservationsStackNavigator`.
- **Covering `TabNavigator` forgets every tab.** `<Mortal>` unmounts the tab navigator whenever
  another root-stack screen covers it (`NoBottomTabStackNavigator`, `LoginStackNavigator`,
  `OnboardingReplayStackNavigator`), despite `freezeOnBlur` and `backBehavior: "history"`.
  Coming back lands on the initial tab, not where the user was. Putting a screen in a
  root-level navigator costs the user their place; if they must return somewhere specific,
  name it, as `OnboardingReplayStackNavigator`'s `close` does.
